/**
 * scraperService.js
 * VisaFly AI - Headless Browser Fare Scraper
 *
 * Uses Puppeteer + Microsoft Edge to fetch REAL live fares from official airline portals.
 * Results are cached for 45 minutes to avoid hammering airline sites.
 *
 * Supported airlines for live scraping:
 *   - KLM (klm.com)
 *   - Emirates (emirates.com)
 *   - Qatar Airways (qatarairways.com)
 *   - Lufthansa (lufthansa.com)
 *   - Air France (airfrance.com)
 *
 * Falls back gracefully to estimated fares if site blocks or times out.
 */

const puppeteer = require('puppeteer-core');
const NodeCache = require('node-cache');

// Cache fares for 45 minutes (2700 seconds)
const fareCache = new NodeCache({ stdTTL: 2700, checkperiod: 300 });

const BROWSER_PATH = 'C:\\Users\\ivrwm\\AppData\\Local\\BraveSoftware\\Brave-Browser\\Application\\brave.exe';

const BROWSER_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-blink-features=AutomationControlled',
  '--disable-infobars',
  '--disable-http2',                 // avoids H2 protocol errors on some airline CDNs
  '--disable-brave-extension',       // suppress Brave Shields popup on first launch
  '--window-size=1366,768',
  '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
];

// Max time to wait for fare element to appear on airline page (ms)
const PAGE_TIMEOUT = 28000;
const ELEMENT_TIMEOUT = 22000;

/**
 * Launch a stealth puppeteer browser session using Edge.
 */
async function launchBrowser() {
  const browser = await puppeteer.launch({
    executablePath: BROWSER_PATH,
    headless: true,
    args: BROWSER_ARGS,
    ignoreHTTPSErrors: true
  });
  return browser;
}

/**
 * Remove automation fingerprints from a page so airline sites don't detect bot.
 */
async function stealthPage(page) {
  await page.evaluateOnNewDocument(() => {
    // Hide webdriver flag
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    // Fake plugins
    Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
    // Fake language
    Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
    // Spoof chrome object
    window.chrome = { runtime: {} };
  });
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
  });
}

/**
 * Build the search URL for each airline's official booking engine.
 */
function buildSearchUrl(airlineCode, origin, destination, departureDate, returnDate, isRoundTrip, cabinClass) {
  const cabin = cabinClass === 'business' ? 'BUSINESS' : 'ECONOMY';
  switch (airlineCode) {
    case 'KL':
      // KLM deep search URL
      return isRoundTrip && returnDate
        ? `https://www.klm.com/search/api/search?bookingFlow=LEISURE&country=us&cabin=${cabin}&adults=1&connections=${origin}:${departureDate}:${destination}:${returnDate}`
        : `https://www.klm.com/en-us/flight-search?origin=${origin}&destination=${destination}&outboundDate=${departureDate}&adt=1&cabin=${cabin}`;
    case 'EK':
      return `https://www.emirates.com/english/book/`;
    case 'QR':
      return `https://www.qatarairways.com/en/booking/search-results.html?origin=${origin}&destination=${destination}&outboundDate=${departureDate}${isRoundTrip && returnDate ? `&inboundDate=${returnDate}` : ''}&adult=1`;
    case 'LH':
      return `https://www.lufthansa.com/us/en/flights-from-${origin.toLowerCase()}-to-${destination.toLowerCase()}?date=${departureDate}`;
    case 'AF':
      return `https://www.airfrance.us/search/offers?pax=1:0:0:0:0:0:0:0&cabin=${cabin}&fareFamily=LIGHT&tripType=${isRoundTrip ? 'ROUND_TRIP' : 'ONE_WAY'}&segments[0][origin]=${origin}&segments[0][destination]=${destination}&segments[0][travelDate]=${departureDate}`;
    default:
      return null;
  }
}

/**
 * Scrape KLM fares - uses KLM's JSON search endpoint when possible
 */
async function scrapeKLM(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass, currency) {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await stealthPage(page);
    page.setDefaultNavigationTimeout(PAGE_TIMEOUT);
    page.setDefaultTimeout(ELEMENT_TIMEOUT);

    // KLM exposes a JSON fare search we can intercept
    let capturedFares = null;

    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('api/flight-search') || url.includes('api/search') || url.includes('fare') || url.includes('price')) {
        try {
          const json = await response.json();
          if (json && (json.fares || json.flights || json.offers || json.data)) {
            capturedFares = json;
          }
        } catch {}
      }
    });

    const tripType = isRoundTrip ? 'RT' : 'OW';
    const cabinParam = cabinClass === 'business' ? 'B' : 'Y';

    // KLM's actual booking search page
    const url = `https://www.klm.com/en-us/flight-search?origin=${origin}&destination=${destination}&outboundDate=${departureDate}${isRoundTrip && returnDate ? `&inboundDate=${returnDate}` : ''}&adt=1&cabin=${cabinParam}&tripType=${tripType}`;
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_TIMEOUT });

    // Wait for price elements
    await page.waitForFunction(() => {
      // Look for price/fare elements on the page
      const priceEls = document.querySelectorAll('[class*="price"], [class*="fare"], [class*="amount"], [data-testid*="price"]');
      return priceEls.length > 0;
    }, { timeout: ELEMENT_TIMEOUT }).catch(() => null);

    // Try to extract prices from DOM
    const priceData = await page.evaluate(() => {
      const results = [];
      // Various selectors KLM uses
      const selectors = [
        '[class*="price-amount"]',
        '[class*="fare-price"]',
        '[class*="flight-price"]',
        '[data-testid*="price"]',
        '.price',
        '[class*="Price"]'
      ];
      for (const sel of selectors) {
        const els = document.querySelectorAll(sel);
        els.forEach(el => {
          const text = el.innerText.trim();
          if (text && /[\d,]+/.test(text)) {
            results.push(text);
          }
        });
        if (results.length > 0) break;
      }
      return results;
    });

    // Extract numeric fares from text
    const fares = priceData
      .map(t => {
        const match = t.replace(/[,\s]/g, '').match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
      })
      .filter(n => n && n > 50); // Filter out garbage numbers

    if (fares.length > 0) {
      fares.sort((a, b) => a - b);
      return {
        success: true,
        source: 'KLM Official (Live)',
        airlineCode: 'KL',
        lowestFareUSD: fares[0],
        allFares: fares.slice(0, 5),
        scrapedAt: new Date().toISOString()
      };
    }

    // Check captured JSON response
    if (capturedFares) {
      return {
        success: true,
        source: 'KLM API (Live)',
        airlineCode: 'KL',
        rawData: capturedFares,
        scrapedAt: new Date().toISOString()
      };
    }

    return { success: false, reason: 'No fare elements found on KLM page' };
  } catch (err) {
    return { success: false, reason: err.message };
  } finally {
    await browser.close();
  }
}

/**
 * Scrape Emirates fares
 */
async function scrapeEmirates(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass) {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await stealthPage(page);
    page.setDefaultNavigationTimeout(PAGE_TIMEOUT);

    let capturedFares = null;

    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('api') && (url.includes('fare') || url.includes('flight') || url.includes('price') || url.includes('search'))) {
        try {
          const ct = response.headers()['content-type'] || '';
          if (ct.includes('json')) {
            const json = await response.json();
            if (json && typeof json === 'object') {
              const str = JSON.stringify(json);
              if (str.includes('fare') || str.includes('price') || str.includes('amount')) {
                capturedFares = json;
              }
            }
          }
        } catch {}
      }
    });

    const tripType = isRoundTrip ? 'R' : 'O';
    const cabin = cabinClass === 'business' ? 'B' : 'Y';
    const retPart = isRoundTrip && returnDate ? `&returnDate=${returnDate}` : '';
    const url = `https://www.emirates.com/english/book/flight-search/?departureAirport=${origin}&arrivalAirport=${destination}&departureDate=${departureDate}&returnDate=${returnDate || ''}&tripType=${tripType}&cabinClass=${cabin}&adults=1`;

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_TIMEOUT });

    // Wait for fare elements
    await page.waitForFunction(() => {
      const els = document.querySelectorAll('[class*="price"], [class*="fare"], [class*="amount"]');
      return els.length > 2;
    }, { timeout: ELEMENT_TIMEOUT }).catch(() => null);

    const priceData = await page.evaluate(() => {
      const results = [];
      const selectors = ['[class*="price"]', '[class*="fare"]', '[class*="amount"]', '.c-flight-card__price'];
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach(el => {
          const t = el.innerText.trim();
          if (t && /\d{3,}/.test(t)) results.push(t);
        });
      }
      return [...new Set(results)];
    });

    const fares = priceData
      .map(t => { const m = t.replace(/[,\s]/g, '').match(/(\d{3,})/); return m ? parseInt(m[1]) : null; })
      .filter(n => n && n > 100);

    if (fares.length > 0) {
      fares.sort((a, b) => a - b);
      return { success: true, source: 'Emirates Official (Live)', airlineCode: 'EK', lowestFareUSD: fares[0], allFares: fares.slice(0, 5), scrapedAt: new Date().toISOString() };
    }

    if (capturedFares) {
      return { success: true, source: 'Emirates API (Live)', airlineCode: 'EK', rawData: capturedFares, scrapedAt: new Date().toISOString() };
    }

    return { success: false, reason: 'No fare data captured from Emirates' };
  } catch (err) {
    return { success: false, reason: err.message };
  } finally {
    await browser.close();
  }
}

/**
 * Scrape Qatar Airways fares
 */
async function scrapeQatar(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass) {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await stealthPage(page);
    page.setDefaultNavigationTimeout(PAGE_TIMEOUT);

    let capturedJson = null;
    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('api') && (url.includes('search') || url.includes('offer') || url.includes('fare'))) {
        try {
          const ct = response.headers()['content-type'] || '';
          if (ct.includes('json')) {
            const json = await response.json();
            const str = JSON.stringify(json);
            if (str.includes('price') || str.includes('fare') || str.includes('amount')) {
              capturedJson = json;
            }
          }
        } catch {}
      }
    });

    const retPart = isRoundTrip && returnDate ? `&inboundDate=${returnDate}` : '';
    const cabin = cabinClass === 'business' ? 'business' : 'economy';
    const url = `https://www.qatarairways.com/en/booking/search-results.html?origin=${origin}&destination=${destination}&outboundDate=${departureDate}${retPart}&adult=1&cabinClass=${cabin}`;

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_TIMEOUT });
    await page.waitForFunction(() => document.querySelectorAll('[class*="price"], [class*="fare"]').length > 0, { timeout: ELEMENT_TIMEOUT }).catch(() => null);

    const priceData = await page.evaluate(() => {
      const results = [];
      ['[class*="price"]', '[class*="fare"]', '[class*="amount"]'].forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
          const t = el.innerText.trim();
          if (t && /\d{3,}/.test(t)) results.push(t);
        });
      });
      return [...new Set(results)];
    });

    const fares = priceData
      .map(t => { const m = t.replace(/[,\s]/g, '').match(/(\d{3,})/); return m ? parseInt(m[1]) : null; })
      .filter(n => n && n > 100);

    if (fares.length > 0) {
      fares.sort((a, b) => a - b);
      return { success: true, source: 'Qatar Airways (Live)', airlineCode: 'QR', lowestFareUSD: fares[0], allFares: fares.slice(0, 5), scrapedAt: new Date().toISOString() };
    }

    return { success: false, reason: 'Qatar: No fares extracted' };
  } catch (err) {
    return { success: false, reason: err.message };
  } finally {
    await browser.close();
  }
}

/**
 * Main entry point: scrape all supported airlines in parallel, return results map.
 * Uses cache to avoid re-scraping within TTL window.
 *
 * @returns {Object} map of airlineCode -> { lowestFareUSD, source, scrapedAt, success }
 */
async function scrapeAllAirlines({ origin, destination, departureDate, returnDate, isRoundTrip, cabinClass = 'economy', currency = 'USD' }) {
  const cacheKey = `${origin}-${destination}-${departureDate}-${returnDate || 'OW'}-${cabinClass}`;
  const cached = fareCache.get(cacheKey);
  if (cached) {
    console.log(`[Scraper] Cache HIT for ${cacheKey}`);
    return { ...cached, fromCache: true };
  }

  console.log(`[Scraper] Starting live scrape: ${origin} → ${destination} on ${departureDate}`);
  const startTime = Date.now();

  // Run all scrapers in parallel
  const [klmResult, ekResult, qrResult] = await Promise.allSettled([
    scrapeKLM(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass, currency),
    scrapeEmirates(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass),
    scrapeQatar(origin, destination, departureDate, returnDate, isRoundTrip, cabinClass)
  ]);

  const results = {
    KL: klmResult.status === 'fulfilled' ? klmResult.value : { success: false, reason: klmResult.reason?.message },
    EK: ekResult.status === 'fulfilled' ? ekResult.value : { success: false, reason: ekResult.reason?.message },
    QR: qrResult.status === 'fulfilled' ? qrResult.value : { success: false, reason: qrResult.reason?.message }
  };

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const successCount = Object.values(results).filter(r => r.success).length;
  console.log(`[Scraper] Done in ${elapsed}s. ${successCount}/3 airlines returned live fares.`);

  fareCache.set(cacheKey, results);
  return { ...results, fromCache: false };
}

/**
 * Get cached fare for a specific airline (used to hydrate flight cards in search results).
 */
function getCachedFare(airlineCode, cacheKey) {
  const cached = fareCache.get(cacheKey);
  if (!cached) return null;
  const result = cached[airlineCode];
  if (!result || !result.success) return null;
  return result;
}

/**
 * Build the cache key (same logic as scrapeAllAirlines).
 */
function buildCacheKey(origin, destination, departureDate, returnDate) {
  return `${origin}-${destination}-${departureDate}-${returnDate || 'OW'}-economy`;
}

module.exports = {
  scrapeAllAirlines,
  getCachedFare,
  buildCacheKey,
  fareCache
};
