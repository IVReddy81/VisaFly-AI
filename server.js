/**
 * server.js
 * VisaFly AI - Intelligent Airfare Search & Visa Clearance Platform.
 * Express backend integrating local Ollama LLM for transit immigration reasoning.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { WORLD_AIRPORTS, AIRLINES, CURRENCIES, searchFlights, getFareCalendar, getAirport, getCurrency } = require('./flightService');
const { SUPPORTED_VISAS } = require('./visaRules');
const { getOllamaStatus, auditFlightWithOllama, chatWithVisaCopilot, DEFAULT_MODEL } = require('./ollamaService');
const { scrapeAllAirlines, getCachedFare, buildCacheKey } = require('./scraperService');

const app = express();
const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 3850;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Popular demo routes to help user test immediately
const POPULAR_ROUTES = [
  { origin: 'DEL', destination: 'JFK', label: 'Delhi ➔ New York (Transit: DXB / LHR / FRA / DOH)' },
  { origin: 'BOM', destination: 'YYZ', label: 'Mumbai ➔ Toronto (Transit: LHR / FRA / DXB / EWR)' },
  { origin: 'MEX', destination: 'CDG', label: 'Mexico City ➔ Paris (Direct & Transit via JFK / MAD)' },
  { origin: 'SIN', destination: 'SFO', label: 'Singapore ➔ San Francisco (Transit: NRT / ICN / Nonstop)' },
  { origin: 'LHR', destination: 'SYD', label: 'London ➔ Sydney (Transit: SIN / DXB / DOH)' },
  { origin: 'DXB', destination: 'MEX', label: 'Dubai ➔ Mexico City (Transit: FRA / CDG / JFK)' }
];

// System Status & Ollama Connectivity
app.get('/api/status', async (req, res) => {
  const ollamaStatus = await getOllamaStatus();
  res.json({
    status: 'online',
    appName: 'VisaFly AI',
    version: '1.0.0',
    ollama: ollamaStatus,
    supportedVisas: SUPPORTED_VISAS,
    currencies: CURRENCIES,
    popularRoutes: POPULAR_ROUTES,
    airportsCount: WORLD_AIRPORTS.length
  });
});

// Currencies Directory
app.get('/api/currencies', (req, res) => {
  res.json(CURRENCIES);
});

// Airports Directory
app.get('/api/airports', (req, res) => {
  const { query } = req.query;
  if (!query) return res.json(WORLD_AIRPORTS);

  const q = query.toLowerCase().trim();
  const filtered = WORLD_AIRPORTS.filter(a =>
    a.code.toLowerCase().includes(q) ||
    a.name.toLowerCase().includes(q) ||
    a.city.toLowerCase().includes(q) ||
    a.country.toLowerCase().includes(q) ||
    (a.region && a.region.toLowerCase().includes(q))
  );
  res.json(filtered);
});

// Supported Visas
app.get('/api/visas', (req, res) => {
  res.json(SUPPORTED_VISAS);
});

// Search Flights & Evaluate Visas
app.post('/api/search', (req, res) => {
  try {
    const {
      origin = 'DEL',
      destination = 'JFK',
      departureDate = '2026-11-20',
      returnDate = null,
      tripType = 'one_way',
      cabinClass = 'economy',
      currency = 'USD',
      passengerProfile = { passportCountry: 'IND', heldVisas: ['US_B1B2'] }
    } = req.body;

    if (!origin || !destination) {
      return res.status(400).json({ error: 'Origin and Destination are required.' });
    }

    if (origin === destination) {
      return res.status(400).json({ error: 'Origin and Destination must be different.' });
    }

    const isRoundTrip = tripType === 'round_trip';
    const flights = searchFlights({
      origin, destination, departureDate, returnDate, tripType, cabinClass, currency, passengerProfile
    });

    // Kick off background scrape (non-blocking) so live fares are ready for /api/live-fares
    const cacheKey = buildCacheKey(origin, destination, departureDate, returnDate);
    scrapeAllAirlines({ origin, destination, departureDate, returnDate, isRoundTrip, cabinClass, currency })
      .then(result => {
        const liveCount = Object.values(result).filter(r => r && r.success).length;
        if (liveCount > 0) console.log(`[Server] Live fares cached for ${cacheKey}: ${liveCount} airlines`);
      })
      .catch(err => console.warn('[Server] Background scrape error:', err.message));

    res.json({
      success: true,
      meta: {
        origin: getAirport(origin),
        destination: getAirport(destination),
        departureDate, returnDate, tripType, cabinClass,
        currency: getCurrency(currency),
        passengerProfile,
        totalFound: flights.length,
        clearedCount: flights.filter(f => f.visaClearance.isFlyable).length,
        fareSource: 'estimated' // upgraded to "live" once /api/live-fares resolves
      },
      flights
    });
  } catch (err) {
    console.error('Search Error:', err);
    res.status(500).json({ error: 'Failed to search flights.', details: err.message });
  }
});

// Live Fare Overlay — called by frontend after initial results render
// Returns real scraped prices to overlay on flight cards
app.post('/api/live-fares', async (req, res) => {
  try {
    const {
      origin, destination, departureDate, returnDate = null,
      tripType = 'one_way', cabinClass = 'economy', currency = 'USD'
    } = req.body;

    if (!origin || !destination || !departureDate) {
      return res.status(400).json({ error: 'origin, destination, departureDate required.' });
    }

    const isRoundTrip = tripType === 'round_trip';
    const result = await scrapeAllAirlines({ origin, destination, departureDate, returnDate, isRoundTrip, cabinClass, currency });

    // Build a clean response: airlineCode -> live fare info
    const liveFares = {};
    for (const [code, data] of Object.entries(result)) {
      if (code === 'fromCache') continue;
      liveFares[code] = {
        success: data.success || false,
        source: data.source || null,
        lowestFareUSD: data.lowestFareUSD || null,
        allFares: data.allFares || [],
        scrapedAt: data.scrapedAt || null,
        fromCache: result.fromCache || false,
        reason: data.reason || null
      };
    }

    const successCount = Object.values(liveFares).filter(f => f.success).length;
    res.json({
      success: true,
      liveFares,
      successCount,
      fromCache: result.fromCache || false,
      message: successCount > 0
        ? `Live fares fetched from ${successCount} airline(s)`
        : 'All airline sites blocked scraping — estimated fares shown'
    });
  } catch (err) {
    console.error('Live Fare Error:', err);
    res.status(500).json({ success: false, error: err.message, liveFares: {} });
  }
});

// Fare Calendar: Lowest fare across all airlines for each day
app.post('/api/fare-calendar', (req, res) => {
  try {
    const {
      origin = 'MEX',
      destination = 'HYD',
      startDate = '2026-11-19',
      returnDate = null,
      tripType = 'one_way',
      daysCount = 45,
      cabinClass = 'economy',
      currency = 'USD',
      passengerProfile = { passportCountry: 'IND', heldVisas: ['MEX_FM3', 'US_B1B2'] }
    } = req.body;

    const calendarResult = getFareCalendar({
      origin,
      destination,
      startDate,
      returnDate,
      tripType,
      daysCount,
      cabinClass,
      currency,
      passengerProfile
    });

    res.json(calendarResult);
  } catch (err) {
    console.error('Fare Calendar Error:', err);
    res.status(500).json({ error: 'Failed to generate fare calendar.', details: err.message });
  }
});

// In-depth Legal Visa Audit using Ollama LLM
app.post('/api/ollama/audit', async (req, res) => {
  try {
    const { flight, passengerProfile } = req.body;
    if (!flight || !passengerProfile) {
      return res.status(400).json({ error: 'Flight and passenger profile are required.' });
    }

    const auditResult = await auditFlightWithOllama(flight, passengerProfile);
    res.json(auditResult);
  } catch (err) {
    console.error('Audit Error:', err);
    res.status(500).json({ error: 'Failed to perform Ollama audit.', details: err.message });
  }
});

// Interactive AI Copilot Chat with Ollama
app.post('/api/ollama/chat', async (req, res) => {
  try {
    const { messages = [], context = {} } = req.body;
    if (!messages.length) {
      return res.status(400).json({ error: 'Messages are required.' });
    }

    const response = await chatWithVisaCopilot(messages, context);
    res.json(response);
  } catch (err) {
    console.error('Chat Error:', err);
    res.status(500).json({ error: 'Chat failed.', details: err.message });
  }
});

// Serve frontend fallback for any unmatched route
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`====================================================`);
    console.log(`🚀 VisaFly AI Application is running at http://localhost:${port}`);
    console.log(`🤖 Connected to local Ollama (Model: ${DEFAULT_MODEL})`);
    console.log(`🔒 Dedicated non-overlapping port: ${port}`);
    console.log(`====================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} in use, attempting next port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(DEFAULT_PORT);
