/**
 * ollamaService.js
 * Interacts with local Ollama instance (http://localhost:11434) using the installed model `qwen2.5:7b`.
 * Provides AI-powered transit visa regulatory auditing and live conversational advice.
 */

let OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const DEFAULT_MODEL = 'qwen2.5:7b';

/**
 * Checks if Ollama is accessible and lists available models.
 */
async function getOllamaStatus() {
  const hostsToTry = [OLLAMA_HOST, 'http://localhost:11434', 'http://127.0.0.1:11434'];
  for (const host of hostsToTry) {
    try {
      const res = await fetch(`${host}/api/tags`, { method: 'GET', signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        OLLAMA_HOST = host;
        const data = await res.json();
        const models = (data.models || []).map(m => m.name);
        const hasDefault = models.some(m => m.includes('qwen2.5'));
        return {
          connected: true,
          activeModel: hasDefault ? DEFAULT_MODEL : (models[0] || DEFAULT_MODEL),
          availableModels: models,
          host: OLLAMA_HOST
        };
      }
    } catch {}
  }

  return {
    connected: false,
    error: 'Ollama not responding on localhost:11434 or 127.0.0.1:11434',
    activeModel: DEFAULT_MODEL,
    availableModels: []
  };
}

/**
 * Uses Ollama to generate an in-depth regulatory audit for a specific flight itinerary
 * taking into account passenger citizenship and held visas (e.g. US B1/B2, Schengen, FM3).
 */
async function auditFlightWithOllama(flight, passengerProfile) {
  const { passportCountry, heldVisas = [] } = passengerProfile;
  const transitHubs = (flight.transitHubs || []).join(', ') || 'Nonstop';
  const layoverInfo = flight.layoverDuration || 'Direct flight';

  const prompt = `You are an expert International Aviation & Immigration Compliance Officer.
Analyze the following flight itinerary and passenger visa profile with strict regulatory precision.

=== PASSENGER PROFILE ===
• Citizenship / Passport: ${passportCountry}
• Visas & Residence Permits Held: ${heldVisas.length > 0 ? heldVisas.join(', ') : 'None'}

=== FLIGHT ITINERARY ===
• Operating Airline: ${flight.airline.name} (${flight.airline.code})
• Flight Number: ${flight.flightNumber}
• Origin: ${flight.originAirport.city} (${flight.originAirport.code}), ${flight.originAirport.country}
• Transit Hub(s) / Layovers: ${transitHubs} (${layoverInfo})
• Final Destination: ${flight.destinationAirport.city} (${flight.destinationAirport.code}), ${flight.destinationAirport.country}
• Official Fare: $${flight.fares.officialTotalFare} USD

=== KEY REGULATORY FACTS TO APPLY ===
1. USA TRANSIT: The United States has NO sterile airside transit. ALL passengers transiting US airports (JFK, EWR, ORD, SFO, LAX) must clear US CBP customs/immigration and MUST hold a valid US Visa (B1/B2, C-1) or ESTA.
2. UK TRANSIT: London Heathrow/Gatwick airside transit requires a Direct Airside Transit Visa (DATV) for many nationalities (including India, China, etc.) UNLESS holding a qualifying exemption document (e.g., valid US B1/B2 visa, Canada visa, Australian visa, or valid Schengen residency).
3. SCHENGEN TRANSIT: Frankfurt, Paris CDG, Amsterdam airside transit requires an Airport Transit Visa (ATV) for Annex IV nationalities UNLESS exempt by holding a valid US, Canada, Japan, or Schengen visa (EU Visa Code Article 3).
4. MEXICO TRANSIT: Mexico requires a Mexican visa or FM3/Residente, OR permits entry/transit with a valid US, Schengen, UK, Canada, or Japan visa.
5. GULF TRANSIT (Dubai DXB, Doha DOH): Free sterile airside transit is allowed under 24 hours without a transit visa for almost all international travelers.

Provide your response in clear, concise bullet points:
1. VERDICT: [CLEARED | CLEARED VIA VISA EXEMPTION | TRANSIT VISA REQUIRED | BLOCKED]
2. IMMIGRATION REASONING: Explain why this traveler can or cannot board this flight. If cleared by holding a visa (like US B1/B2 or Schengen), explicitly explain the exemption rule that protects them.
3. BOARDING & DOCUMENT CHECKLIST: List the physical documents the airline check-in agent will verify at the departure gate.`;

  try {
    const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.2,
          top_p: 0.9,
          num_predict: 280
        }
      })
    });

    if (!res.ok) {
      throw new Error(`Ollama generation failed with HTTP ${res.status}`);
    }

    const data = await res.json();
    return {
      success: true,
      model: DEFAULT_MODEL,
      analysis: data.response
    };
  } catch (err) {
    console.error('Ollama Audit Error:', err.message);
    // Graceful fallback to rule-based explanation if Ollama is momentarily busy
    const fallbackNotice = (flight.visaClearance && flight.visaClearance.reasons && flight.visaClearance.reasons.length > 0)
      ? flight.visaClearance.reasons.join(' ')
      : 'Flight itinerary and transit hubs analyzed according to IATA Timatic & EU Visa Code guidelines.';
    return {
      success: false,
      model: DEFAULT_MODEL,
      error: err.message,
      analysis: `Regulatory Assessment: ${fallbackNotice}`
    };
  }
}

/**
 * Conversational AI Copilot for passenger queries about visas, flights, and immigration rules.
 */
async function chatWithVisaCopilot(messages, context = {}) {
  const systemPrompt = `You are VisaFly AI, a world-class Aviation Immigration & Airfare Advisor powered by local Ollama (${DEFAULT_MODEL}).
You specialize in international flight routes, airfare comparisons on official airline websites, and transit visa requirements (such as US B1/B2, Schengen C/D, UK DATV, Mexico FM3/Residente, Canada TRV, TWOV rules).

Passenger Context:
- Current Passport: ${context.passportCountry || 'Not specified'}
- Visas Held: ${(context.heldVisas && context.heldVisas.join(', ')) || 'None specified'}
- Origin: ${context.origin || 'N/A'}
- Destination: ${context.destination || 'N/A'}

Provide authoritative, friendly, and concise guidance. When advising on transit rules, always mention whether baggage transfer is sterile and what documents must be presented at the check-in counter.`;

  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages
  ];

  try {
    const res = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: formattedMessages,
        stream: false,
        options: {
          temperature: 0.3,
          num_predict: 260
        }
      })
    });

    if (!res.ok) throw new Error(`Ollama Chat failed: ${res.status}`);
    const data = await res.json();
    return {
      success: true,
      message: data.message.content
    };
  } catch (err) {
    console.error('Ollama Chat Error:', err.message);
    return {
      success: false,
      message: `I encountered an issue communicating with local Ollama (${err.message}). Please ensure Ollama is running at ${OLLAMA_HOST}.`
    };
  }
}

module.exports = {
  getOllamaStatus,
  auditFlightWithOllama,
  chatWithVisaCopilot,
  DEFAULT_MODEL
};
