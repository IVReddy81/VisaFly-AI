# ✈️ VisaFly AI

> **Intelligent Airfare Search & Visa Transit Clearance Engine**  
> *Pairs passenger passport nationality and held visas with official airline route data, evaluating sterile transit exemptions, direct airline published fares, and layover compliance in real-time with local Ollama AI.*

---

## 🌟 Overview

When traveling across major international transit hubs (e.g., Amsterdam Schiphol, Paris Charles de Gaulle, London Heathrow, Frankfurt, Dubai, or JFK), thousands of passengers are wrongfully denied boarding or blindsided by complex immigration laws.

Standard flight aggregators and search engines display flight itineraries without verifying whether a traveler is legally permitted to transit through connecting airports. 

**VisaFly AI** solves this by pairing:
1. **Your Traveler Profile:** Passport citizenship country + all valid visas or residence permits held (US B1/B2, Schengen C/D, UK Visitor, Mexico FM3/Residente, Canadian TRV, Japanese Visa, etc.).
2. **Official Airline Networks & Timetables:** Direct schedules for KLM, Emirates, Lufthansa, British Airways, Air France, Qatar Airways, Turkish Airlines, United, Aeroméxico, etc.
3. **Sovereign Transit Visa Intelligence:** Evaluation against exact national immigration policies (e.g., Dutch IND rules granting airside transit exemptions for Indian citizens at Amsterdam Schiphol up to 48 hours, German BMI national ATV lists, UK DATV / TWOV regulations, and US CBP mandatory entry rules).
4. **Local Ollama AI Audit (`qwen2.5:7b`):** On-device regulatory reasoning and legal advice powered 100% locally with zero external API fees or privacy leaks.

---

## 🚀 Key Features

* **Authentic Carrier Schedules & Multi-Daily Options:**
  * Multiple realistic connection schedules per airline (fastest transfers, daytime layovers, and codeshare joint ventures).
  * Route-accurate flight durations and connection windows (e.g., KLM's official winter 23:05 MEX departure with 20h Schiphol overnight airside transit, totaling 39h 15m outbound and 26h 45m return).
* **One-Way & Round-Trip Pricing Engine:**
  * Dual-leg itinerary support with realistic international round-trip excursion discounts (1.65x multiplier).
  * Day-of-week calibration (Tuesday/Wednesday deal curve vs weekend surcharges).
  * Interactive dual-calendar date picker with lowest fare-by-day trends.
* **Precise Transit Visa Evaluation:**
  * **Schengen Hubs (AMS, CDG, FRA, MUC, MAD, ZRH):** Differentiates EU Common Annex IV lists from sovereign national ATV lists (e.g., Germany requires ATV for Indian passports without exemptions; Netherlands explicitly permits sterile airside transit without ATV).
  * **United States (JFK, EWR, ORD, SFO, LAX):** Flags mandatory CBP clearance and US B1/B2 / ESTA requirement (no sterile international transit exists in the US).
  * **United Kingdom (LHR, LGW, MAN):** Evaluates UK Direct Airside Transit Visa (DATV) and Transit Without Visa (TWOV) exemptions.
  * **Gulf Hubs (DXB, DOH):** 24-hour sterile airside transfer verification.
* **Direct Official Airline Booking Links:**
  * Pre-populated search links directly into official carrier booking engines (KLM, Emirates, Lufthansa, Air France, Qatar, British Airways, United, etc.), bypassing third-party OTA markups.
* **100% Local Ollama AI Integration:**
  * **Ollama AI Legal Audit:** One-click legal assessment button analyzing airport transit protocols and gate document checklists.
  * **AI Copilot Chat:** Interactive conversational advisor answering queries regarding visas, sterile luggage transfer, and airport transit hotels.
* **Headless Live Scraper Fallback (Brave / Chromium):**
  * Built-in Puppeteer scraper utilizing your local Brave Browser to query carrier endpoints with a 45-minute caching layer (`node-cache`).

---

## 🛠️ Tech Stack & Architecture

```mermaid
graph TD
    Client["Browser Frontend (Vanilla JS + TailwindCSS + Lucide)"]
    Server["Express.js Server (server.js on :3850)"]
    FlightService["Flight Engine (flightService.js)"]
    VisaService["Visa Clearance Rules (visaRules.js)"]
    OllamaService["Local Ollama Service (ollamaService.js)"]
    OllamaDaemon["Ollama Runner (qwen2.5:7b on :11434)"]
    ScraperService["Headless Scraper (scraperService.js + Brave)"]

    Client -->|HTTP GET/POST| Server
    Server --> FlightService
    Server --> VisaService
    Server --> OllamaService
    Server --> ScraperService
    OllamaService -->|REST API| OllamaDaemon
    ScraperService -->|Puppeteer| BraveBrowser["Brave Browser (Headless)"]
```

* **Backend:** Node.js (v18+), Express 5
* **AI Model:** Local Ollama (`qwen2.5:7b` GPU-accelerated via `llamacpp`)
* **Scraper:** Puppeteer-Core connected to local Brave Browser with anti-bot stealth bypass
* **Frontend:** Modern Responsive Glassmorphism UI (Tailwind CSS, Flatpickr, Lucide Icons)
* **Port:** `http://localhost:3850` (Dedicated non-conflicting port)

---

## 📦 Prerequisites

1. **Node.js**: v18.0.0 or higher ([Download Node.js](https://nodejs.org/))
2. **Ollama**: Installed and running locally ([Download Ollama](https://ollama.com/))
   * Pull the recommended model:
     ```bash
     ollama pull qwen2.5:7b
     ```
3. **Brave Browser** (Optional, for live fare scraper fallback):
   * Default path configured for Windows: `C:\Users\<user>\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe`

---

## ⚡ Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/IVReddy81/VisaFly-AI.git
cd VisaFly-AI
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Ensure Local Ollama is Running
In a separate terminal or background process:
```bash
ollama run qwen2.5:7b
```
Verify connectivity:
```bash
curl http://localhost:11434/api/tags
```

### 4. Start VisaFly AI Server
```bash
npm start
# Or run with Node directly:
node server.js
```

### 5. Open in Browser
Navigate to:
```
http://localhost:3850
```

---

## 📖 How to Use

1. **Select Traveler Passport & Visas:**
   * Select your citizenship passport (e.g., `India`, `Mexico`, `United States`, `Philippines`).
   * Check all valid visas or residence cards you hold (e.g., `Mexico FM3 / Residente`, `US B1/B2 Visitor`, `Schengen Visa (Type C/D)`, `UK Visitor Visa`, `Canadian TRV`).
2. **Configure Flight Search:**
   * Choose **One-Way** or **Round Trip**.
   * Pick origin and destination airports (e.g., `MEX` ➔ `BLR` or `DEL` ➔ `JFK`).
   * Select travel dates using the interactive calendar.
   * Choose preferred currency (`MXN`, `USD`, `EUR`, `INR`, `GBP`, `CAD`, etc.).
3. **Review Visa-Cleared Flights:**
   * Filter routes using the status tabs: `All Routes`, `✅ Visa Cleared`, `🔹 Visa Exemptions`, or `⚠️ Visa Needed`.
   * Inspect layovers, duration, and sovereign transit assessments.
4. **Trigger Ollama AI Legal Audit:**
   * Click **Ollama AI Legal Audit** on any flight card for an authoritative regulatory breakdown and gate document checklist.
5. **Direct Official Booking:**
   * Click **`Book on [Airline Name]`** to launch the airline's official booking engine with your route and dates pre-filled.

---

## 📂 Project Structure

```
AirFare/
├── server.js               # Express server, API routing & status management
├── flightService.js        # Flight engine, schedule templates & pricing logic
├── visaRules.js            # Sovereign immigration laws, ATV & TWOV rule engine
├── ollamaService.js        # Local Ollama LLM integration & Copilot chat
├── scraperService.js       # Headless Brave Puppeteer live fare scraper
├── package.json            # Project manifest, scripts & dependencies
├── package-lock.json       # Exact dependency lockfile
├── .gitignore              # Ignored node_modules, logs and temp files
├── start-airfare.ps1       # Automated Windows background launcher script
├── stop-airfare.ps1        # Safe shutdown utility script
└── public/
    ├── index.html          # Web interface markup
    ├── app.js              # Frontend client logic & state management
    └── style.css           # Glassmorphism styling & animations
```

---

## ⚖️ License & Disclaimer

* **License:** Distributed under the MIT License.
* **Traveler Disclaimer:** Immigration policies and transit rules are subject to change by sovereign governments without notice. Travelers should always verify requirements with the operating carrier and relevant embassy/consulate prior to departure.
