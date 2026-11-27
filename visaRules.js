/**
 * visaRules.js
 * International Aviation Transit & Destination Immigration Rules Engine.
 * Evaluates transit visa requirements (TWOV, ATV, DATV, US C-1, Schengen, etc.)
 * based on traveler's nationality and held valid visas/residence permits.
 */

// Key global transit hubs and their country / rules
const TRANSIT_HUBS = {
  // Schengen Hubs
  FRA: { name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany', code: 'DE', zone: 'SCHENGEN', sterileTransit: true },
  MUC: { name: 'Munich Airport', city: 'Munich', country: 'Germany', code: 'DE', zone: 'SCHENGEN', sterileTransit: true },
  CDG: { name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France', code: 'FR', zone: 'SCHENGEN', sterileTransit: true },
  AMS: { name: 'Amsterdam Schiphol Airport', city: 'Amsterdam', country: 'Netherlands', code: 'NL', zone: 'SCHENGEN', sterileTransit: true },
  MAD: { name: 'Madrid-Barajas Airport', city: 'Madrid', country: 'Spain', code: 'ES', zone: 'SCHENGEN', sterileTransit: true },
  ZRH: { name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland', code: 'CH', zone: 'SCHENGEN', sterileTransit: true },
  VIE: { name: 'Vienna International Airport', city: 'Vienna', country: 'Austria', code: 'AT', zone: 'SCHENGEN', sterileTransit: true },

  // UK Hubs
  LHR: { name: 'London Heathrow Airport', city: 'London', country: 'United Kingdom', code: 'GB', zone: 'UK', sterileTransit: true },
  LGW: { name: 'London Gatwick Airport', city: 'London', country: 'United Kingdom', code: 'GB', zone: 'UK', sterileTransit: true },
  MAN: { name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom', code: 'GB', zone: 'UK', sterileTransit: true },

  // USA Hubs (CRITICAL: USA has NO sterile international transit; all transit requires US Visa or ESTA)
  JFK: { name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  ORD: { name: "O'Hare International Airport", city: 'Chicago', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  SFO: { name: 'San Francisco International Airport', city: 'San Francisco', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  LAX: { name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  MIA: { name: 'Miami International Airport', city: 'Miami', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  EWR: { name: 'Newark Liberty International Airport', city: 'Newark', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },
  ATL: { name: 'Hartsfield-Jackson Atlanta Airport', city: 'Atlanta', country: 'United States', code: 'US', zone: 'USA', sterileTransit: false },

  // Canada Hubs
  YYZ: { name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada', code: 'CA', zone: 'CANADA', sterileTransit: true },
  YVR: { name: 'Vancouver International Airport', city: 'Vancouver', country: 'Canada', code: 'CA', zone: 'CANADA', sterileTransit: true },
  YUL: { name: 'Montréal-Trudeau Airport', city: 'Montreal', country: 'Canada', code: 'CA', zone: 'CANADA', sterileTransit: true },

  // Middle East Hubs (Sterile transit up to 24h freely allowed for almost all nationalities)
  DXB: { name: 'Dubai International Airport', city: 'Dubai', country: 'United Arab Emirates', code: 'AE', zone: 'GULF', sterileTransit: true },
  AUH: { name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'United Arab Emirates', code: 'AE', zone: 'GULF', sterileTransit: true },
  DOH: { name: 'Hamad International Airport', city: 'Doha', country: 'Qatar', code: 'QA', zone: 'GULF', sterileTransit: true },
  IST: { name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey', code: 'TR', zone: 'TURKEY', sterileTransit: true },

  // Latin America & Mexico Hubs
  MEX: { name: 'Mexico City Benito Juárez Airport', city: 'Mexico City', country: 'Mexico', code: 'MX', zone: 'MEXICO', sterileTransit: false },
  CUN: { name: 'Cancún International Airport', city: 'Cancun', country: 'Mexico', code: 'MX', zone: 'MEXICO', sterileTransit: false },
  PTY: { name: 'Tocumen International Airport', city: 'Panama City', country: 'Panama', code: 'PA', zone: 'PANAMA', sterileTransit: true },
  BOG: { name: 'El Dorado International Airport', city: 'Bogota', country: 'Colombia', code: 'CO', zone: 'COLOMBIA', sterileTransit: true },

  // Asia-Pacific Hubs
  SIN: { name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore', code: 'SG', zone: 'SINGAPORE', sterileTransit: true },
  NRT: { name: 'Narita International Airport', city: 'Tokyo', country: 'Japan', code: 'JP', zone: 'JAPAN', sterileTransit: true },
  HND: { name: 'Haneda Airport', city: 'Tokyo', country: 'Japan', code: 'JP', zone: 'JAPAN', sterileTransit: true },
  HKG: { name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong SAR', code: 'HK', zone: 'HONGKONG', sterileTransit: true },
  BKK: { name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', code: 'TH', zone: 'THAILAND', sterileTransit: true },
  ICN: { name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea', code: 'KR', zone: 'KOREA', sterileTransit: true },
  SYD: { name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia', code: 'AU', zone: 'AUSTRALIA', sterileTransit: true }
};

// Common visa categories recognized by system
const SUPPORTED_VISAS = [
  { id: 'US_B1B2', name: 'US B1/B2 Tourist/Business', flag: '🇺🇸', desc: 'Valid Multiple Entry US Visitor Visa' },
  { id: 'US_WORK_STUDY', name: 'US F1 / H1B / L1 / Green Card', flag: '🇺🇸', desc: 'US Work, Student, or Permanent Resident' },
  { id: 'SCHENGEN_C', name: 'Schengen Short-Stay (Type C)', flag: '🇪🇺', desc: 'Valid Multi-Entry Schengen Tourist Visa' },
  { id: 'SCHENGEN_D', name: 'Schengen National (Type D) / Resident', flag: '🇪🇺', desc: 'Long-term National Visa or EU Residence Card' },
  { id: 'UK_VISITOR', name: 'UK Standard Visitor Visa', flag: '🇬🇧', desc: 'Valid UK Tourist or Multi-Entry Visa' },
  { id: 'MEX_FM3', name: 'Mexico FM3 / Residente Temporal/Permanente', flag: '🇲🇽', desc: 'Mexican Resident Visa or Work Authorization' },
  { id: 'CAN_TRV', name: 'Canada TRV / Visitor Visa / eTA', flag: '🇨🇦', desc: 'Canadian Temporary Resident Visa or eTA' },
  { id: 'AUS_VISA', name: 'Australia eVisitor / ETA / Subclass 600', flag: '🇦🇺', desc: 'Valid Australian Entry Clearance' },
  { id: 'JAPAN_VISA', name: 'Japan Tourist / Transit Visa', flag: '🇯🇵', desc: 'Valid Japanese Entry or Transit Visa' },
  { id: 'UAE_RESIDENT', name: 'UAE Residence / Golden Visa', flag: '🇦🇪', desc: 'United Arab Emirates Resident Identity' }
];

// Country lists for Airport Transit Visa (ATV) / Direct Airside Transit Visa (DATV)
// 1. EU Common List (Annex IV of EU Visa Code EC No 810/2009 - applies across ALL Schengen states)
const EU_COMMON_ANNEX_IV = [
  'AFG', 'BGD', 'COD', 'ERI', 'ETH', 'GHA', 'IRN', 'IRQ', 'NGA', 'PAK', 'SOM', 'LKA'
];

// 2. Member State National ATV Lists (Article 3(2) of EU Visa Code)
// Germany national list (adds IND, JOR, LBN, MLI, SSD, SDN, SYR, TUR)
const GERMANY_ATV_NATIONALITIES = [
  ...EU_COMMON_ANNEX_IV,
  'IND', 'JOR', 'LBN', 'MLI', 'SSD', 'SDN', 'SYR', 'TUR'
];

// France national list (adds IND, CMR, GIN, HTI, MLI, MRT, RUS, SEN, SSD, SDN, SYR, TUR, etc.)
const FRANCE_ATV_NATIONALITIES = [
  ...EU_COMMON_ANNEX_IV,
  'IND', 'AGO', 'CMR', 'CAF', 'TCD', 'COG', 'GIN', 'GNB', 'HTI', 'MLI', 'MRT', 'RUS', 'SEN', 'SSD', 'SDN', 'SYR', 'TUR'
];

// Netherlands (Amsterdam Schiphol - AMS) ATV list:
// NOTE: India (IND) is EXPLICITLY NOT on the Netherlands ATV list!
// Indian citizens do NOT require an Airport Transit Visa for Amsterdam Schiphol airside transit.
const NETHERLANDS_ATV_NATIONALITIES = [
  ...EU_COMMON_ANNEX_IV,
  'CUB', 'GIN', 'GNB', 'NPL', 'SLE', 'SSD', 'SDN', 'SYR', 'YEM'
];

// Spain national list (MAD, BCN)
const SPAIN_ATV_NATIONALITIES = [
  ...EU_COMMON_ANNEX_IV,
  'CMR', 'CIV', 'CUB', 'DJI', 'GMB', 'GIN', 'GNB', 'HTI', 'LBR', 'MLI', 'SLE', 'SYR', 'TGO', 'YEM'
];

// Switzerland national list (ZRH, GVA)
const SWITZERLAND_ATV_NATIONALITIES = [
  ...EU_COMMON_ANNEX_IV,
  'SYR', 'TUR'
];

// Default fallback for other Schengen hubs
const SCHENGEN_ATV_NATIONALITIES = GERMANY_ATV_NATIONALITIES;

const UK_DATV_NATIONALITIES = [
  'AFG', 'ALB', 'DZA', 'AGO', 'BGD', 'BLR', 'MMR', 'BDI', 'CMR', 'CHN', 'COD', 'COG', 'CYP',
  'ECU', 'EGY', 'ERI', 'ETH', 'GHA', 'GIN', 'GNB', 'IND', 'IRN', 'IRQ', 'CIV', 'JAM', 'JOR',
  'KEN', 'LBN', 'LBR', 'LBY', 'MDA', 'MNG', 'NPL', 'NGA', 'MKD', 'PAK', 'PSE', 'RUS', 'RWA',
  'SEN', 'SLE', 'SOM', 'ZAF', 'SSD', 'LKA', 'SDN', 'SYR', 'TUR', 'UGA', 'UZB', 'VEN', 'VNM', 'YEM', 'ZWE'
];

/**
 * Pre-evaluates transit clearance using aviation regulatory logic.
 * Returns an assessment object with clearance status, exemption grounds, and alert notes.
 */
/**
 * Evaluates destination or return arrival airport entry immigration rules.
 */
function evaluateAirportEntry(airport, passenger, heldSet, role = 'Destination') {
  const { passportCountry } = passenger;
  const hubInfo = TRANSIT_HUBS[airport.code] || {
    name: airport.name,
    country: airport.country,
    countryCode: airport.countryCode || 'INT',
    zone: 'OTHER'
  };

  const assessments = [];
  const reasons = [];
  const rulesTriggered = [];
  let status = 'CLEARED';

  // 1. Citizen return check (e.g. IND passport flying to BLR/DEL/HYD/BOM, or MEX passport flying to MEX)
  if (passportCountry === airport.countryCode || (passportCountry === 'IND' && airport.country === 'India') || (passportCountry === 'MEX' && airport.country === 'Mexico') || (passportCountry === 'USA' && airport.country === 'United States')) {
    assessments.push({
      step: `${role} (${airport.city || airport.code})`,
      text: `Citizen Return: Automatic right of entry for ${passportCountry} passport holders into ${airport.country || 'home country'}. No visa required.`
    });
    return { status: 'CLEARED', assessments, reasons, rulesTriggered };
  }

  // 2. US destination
  if (hubInfo.zone === 'USA' || airport.country === 'United States') {
    if (passportCountry === 'USA' || passportCountry === 'CAN') {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Visa-free entry for US/Canadian passport.' });
    } else if (heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY')) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Entry cleared via valid US Visa (B1/B2 or Work/Student).' });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push('Cannot board flight: Valid US Visa (B1/B2, ESTA, or Work Visa) required to enter the United States.');
      rulesTriggered.push('US Immigration & Nationality Act (INA § 212)');
    }
  }
  // 3. Schengen destination
  else if (hubInfo.zone === 'SCHENGEN' || airport.region === 'Europe') {
    const isEUPassport = ['DEU', 'FRA', 'ITA', 'ESP', 'NLD', 'CHE', 'AUT', 'BEL', 'SWE', 'NOR', 'POL', 'PRT', 'GRC'].includes(passportCountry);
    const isVisaWaiver = ['USA', 'CAN', 'GBR', 'AUS', 'JPN', 'SGP', 'KOR', 'NZL', 'MEX'].includes(passportCountry);
    if (isEUPassport || isVisaWaiver) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Visa-free entry to Schengen Area.' });
    } else if (heldSet.has('SCHENGEN_C') || heldSet.has('SCHENGEN_D')) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Entry cleared via valid Schengen Visa/Residence permit.' });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push('Cannot board flight: Schengen Short-Stay Visa (Type C) required for entry.');
      rulesTriggered.push('EU Visa Code (Regulation EC No 810/2009)');
    }
  }
  // 4. UK destination
  else if (hubInfo.zone === 'UK' || airport.country === 'United Kingdom') {
    const isUKVisaWaiver = ['USA', 'CAN', 'AUS', 'NZL', 'JPN', 'SGP', 'KOR', 'DEU', 'FRA', 'ITA', 'ESP'].includes(passportCountry);
    if (passportCountry === 'GBR' || isUKVisaWaiver) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Visa-free entry to United Kingdom.' });
    } else if (heldSet.has('UK_VISITOR')) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Entry cleared via valid UK Standard Visitor Visa.' });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push('Cannot board flight: Valid UK Standard Visitor Visa required for entry into Great Britain.');
      rulesTriggered.push('UK Immigration Rules (Appendix V)');
    }
  }
  // 5. Mexico destination (or return arrival at Mexico)
  else if (hubInfo.zone === 'MEXICO' || airport.country === 'Mexico') {
    const isMexVisaFree = ['USA', 'CAN', 'GBR', 'DEU', 'FRA', 'ESP', 'ITA', 'JPN'].includes(passportCountry);
    const hasExemption = heldSet.has('MEX_FM3') || heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY') || heldSet.has('SCHENGEN_C') || heldSet.has('SCHENGEN_D') || heldSet.has('CAN_TRV') || heldSet.has('UK_VISITOR') || heldSet.has('JAPAN_VISA');
    if (passportCountry === 'MEX' || isMexVisaFree) {
      assessments.push({ step: `${role} (Mexico)`, text: 'Visa-free entry to Mexico.' });
    } else if (hasExemption) {
      assessments.push({
        step: `${role} (Mexico)`,
        text: `Mexico Entry Cleared: ${heldSet.has('MEX_FM3') ? 'Cleared via Mexican Resident Status (FM3 / Residente Temporal/Permanente).' : 'Cleared via valid US/Schengen/Canada/UK/Japan visa exemption decree.'}`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push('Cannot board flight: Mexican Visa required (unless holding valid US, Canada, Schengen, UK, Japan visa or Mexican FM3).');
      rulesTriggered.push('Instituto Nacional de Migración (INM) Exemption Decree');
    }
  }
  // 6. Canada destination
  else if (hubInfo.zone === 'CANADA' || airport.country === 'Canada') {
    if (passportCountry === 'CAN' || passportCountry === 'USA') {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Visa-free entry for Canadian/US citizens.' });
    } else if (heldSet.has('CAN_TRV')) {
      assessments.push({ step: `${role} (${airport.city})`, text: 'Entry cleared via Canada TRV / eTA.' });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push('Cannot board flight: Canada Temporary Resident Visa (TRV) or eTA required for entry.');
      rulesTriggered.push('Immigration and Refugee Protection Act (IRPA Canada)');
    }
  }
  // 7. Other destinations
  else {
    assessments.push({
      step: `${role} (${airport.city || airport.code})`,
      text: `Destination entry subject to standard immigration entry regulations for ${passportCountry} nationals.`
    });
  }

  return { status, assessments, reasons, rulesTriggered };
}

/**
 * Evaluates sterile airside transit clearance at a specific hub airport.
 */
function evaluateHubTransit(hubCode, destZone, passenger, heldSet, prefix = 'Transit') {
  const hub = TRANSIT_HUBS[hubCode] || { name: `${hubCode} Airport`, city: hubCode, country: 'International', code: hubCode, zone: 'OTHER', sterileTransit: true };
  const assessments = [];
  const reasons = [];
  const rulesTriggered = [];
  let status = 'CLEARED';

  // USA TRANSIT (JFK, ORD, SFO, LAX, MIA, EWR, ATL)
  if (hub.zone === 'USA') {
    const hasUSClearance = heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY') || passenger.passportCountry === 'USA' || passenger.passportCountry === 'CAN';
    if (hasUSClearance) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'CLEARED BY US VISA',
        text: `US airport transit cleared: Valid US Visa (${heldSet.has('US_B1B2') ? 'B1/B2' : 'Work/Study/Citizen'}) held to clear US CBP customs/immigration during connection.`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'BLOCKED';
      reasons.push(`CRITICAL: United States does NOT allow sterile international transit at ${hub.code}. You MUST hold a valid US B1/B2, C-1 transit visa, or ESTA.`);
      rulesTriggered.push('US CBP Transit Without Visa (TWOV) Suspension Notice');
    }
  }

  // UK TRANSIT (LHR, LGW, MAN)
  else if (hub.zone === 'UK') {
    const isDATVNational = UK_DATV_NATIONALITIES.includes(passenger.passportCountry);
    const hasUKExemption = heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY') || heldSet.has('CAN_TRV') || heldSet.has('SCHENGEN_D') || heldSet.has('AUS_VISA') || heldSet.has('UK_VISITOR');
    
    if (!isDATVNational) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'STERILE TRANSIT PERMITTED',
        text: `Sterile airside transit permitted at ${hub.name}. Your nationality (${passenger.passportCountry}) does not require a Direct Airside Transit Visa (DATV).`
      });
    } else if (hasUKExemption) {
      let exemptionReason = 'Held qualifying visa';
      if (heldSet.has('US_B1B2')) exemptionReason = 'Valid US B1/B2 Visa (UK DATV Exemption Category)';
      else if (heldSet.has('CAN_TRV')) exemptionReason = 'Valid Canada Visa';
      else if (heldSet.has('UK_VISITOR')) exemptionReason = 'Valid UK Visitor Visa';
      else if (heldSet.has('SCHENGEN_D')) exemptionReason = 'Valid Schengen D Visa/Residency';
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'UK DATV EXEMPTION',
        text: `UK Transit Cleared: You are EXEMPT from the Direct Airside Transit Visa (DATV) requirement because you hold: ${exemptionReason}.`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'TRANSIT_VISA_REQUIRED';
      reasons.push(`Direct Airside Transit Visa (DATV) REQUIRED for transit through ${hub.name} (${hub.code}) for ${passenger.passportCountry} nationals without a qualifying Western visa exemption.`);
      rulesTriggered.push('UK Visas and Immigration DATV Rules (Appendix Visitor: Transit)');
    }
  }

  // SCHENGEN TRANSIT (AMS, FRA, CDG, MUC, MAD, ZRH, VIE)
  else if (hub.zone === 'SCHENGEN') {
    // Select the national ATV list applicable to this specific Schengen state
    let stateATVList = EU_COMMON_ANNEX_IV;
    if (hub.code === 'FRA' || hub.code === 'MUC' || hub.code === 'BER' || hub.country === 'Germany') {
      stateATVList = GERMANY_ATV_NATIONALITIES;
    } else if (hub.code === 'CDG' || hub.code === 'ORY' || hub.country === 'France') {
      stateATVList = FRANCE_ATV_NATIONALITIES;
    } else if (hub.code === 'AMS' || hub.country === 'Netherlands') {
      // NETHERLANDS DOES NOT REQUIRE ATV FOR INDIAN CITIZENS
      stateATVList = NETHERLANDS_ATV_NATIONALITIES;
    } else if (hub.code === 'MAD' || hub.code === 'BCN' || hub.country === 'Spain') {
      stateATVList = SPAIN_ATV_NATIONALITIES;
    } else if (hub.code === 'ZRH' || hub.code === 'GVA' || hub.country === 'Switzerland') {
      stateATVList = SWITZERLAND_ATV_NATIONALITIES;
    }

    const isATVNational = stateATVList.includes(passenger.passportCountry);
    const hasSchengenExemption = heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY') || heldSet.has('CAN_TRV') || heldSet.has('JAPAN_VISA') || heldSet.has('SCHENGEN_C') || heldSet.has('SCHENGEN_D');

    if (!isATVNational) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'AIRSIDE TRANSIT CLEARED',
        text: `Sterile airside transit permitted at ${hub.name} (${hub.code}). ${hub.country} does NOT require an Airport Transit Visa (ATV) for ${passenger.passportCountry} passport holders transiting airside under 48 hours.`
      });
    } else if (hasSchengenExemption) {
      let exemptionName = 'valid Western Visa';
      if (heldSet.has('US_B1B2')) exemptionName = 'valid US B1/B2 Visa (Article 3(5) EU Visa Code exemption)';
      else if (heldSet.has('US_WORK_STUDY')) exemptionName = 'valid US Resident/Work/Student Visa';
      else if (heldSet.has('SCHENGEN_C') || heldSet.has('SCHENGEN_D')) exemptionName = 'valid Schengen Visa';
      else if (heldSet.has('CAN_TRV')) exemptionName = 'valid Canadian Visa';
      else if (heldSet.has('JAPAN_VISA')) exemptionName = 'valid Japanese Visa';

      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'SCHENGEN ATV EXEMPTION',
        text: `Schengen Transit Cleared: Exempt from Airport Transit Visa (ATV) at ${hub.name} (${hub.code}) because you hold a ${exemptionName}.`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'TRANSIT_VISA_REQUIRED';
      reasons.push(`Schengen Airport Transit Visa (ATV Type A) REQUIRED to transit through ${hub.name} (${hub.code}) for ${passenger.passportCountry} passport holders without US/Canada/Japan/Schengen exemption.`);
      rulesTriggered.push(`EU Visa Code (EC No 810/2009) Article 3 (${hub.country} National ATV List)`);
    }
  }

  // GULF HUBS (DXB, DOH, AUH) & TURKEY (IST)
  else if (hub.zone === 'GULF' || hub.zone === 'TURKEY') {
    assessments.push({
      step: `${prefix} via ${hub.city} (${hub.code})`,
      cleared: true,
      badge: 'AIRSIDE TRANSIT CLEARED',
      text: `Free sterile airside transit permitted (up to 24h) for international connecting passengers at ${hub.name}. No transit visa required.`
    });
  }

  // MEXICO TRANSIT (MEX, CUN)
  else if (hub.zone === 'MEXICO') {
    const hasMexTransitExemption = heldSet.has('MEX_FM3') || heldSet.has('US_B1B2') || heldSet.has('US_WORK_STUDY') || heldSet.has('SCHENGEN_C') || heldSet.has('SCHENGEN_D') || heldSet.has('CAN_TRV') || heldSet.has('UK_VISITOR') || heldSet.has('JAPAN_VISA');
    if (passenger.passportCountry === 'MEX' || hasMexTransitExemption) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'MEXICO TRANSIT EXEMPTION',
        text: `Mexico Transit Cleared: Permitted to transit Mexico based on holding ${heldSet.has('MEX_FM3') ? 'Mexican FM3/Resident status' : 'US / Schengen / Canada / UK visa exemption'}.`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'TRANSIT_VISA_REQUIRED';
      reasons.push(`Mexico Transit Visa or US/Schengen/UK/Canada/Japan visa REQUIRED for transit via ${hub.code}.`);
      rulesTriggered.push('Mexico INM Transit Guidelines');
    }
  }

  // CANADA TRANSIT (YYZ, YVR)
  else if (hub.zone === 'CANADA') {
    const isCanadaExempt = ['USA', 'GBR', 'AUS', 'NZL', 'FRA', 'DEU', 'JPN'].includes(passenger.passportCountry);
    const hasCanadaExemption = heldSet.has('CAN_TRV') || (heldSet.has('US_B1B2') && destZone === 'USA');
    if (passenger.passportCountry === 'CAN' || isCanadaExempt) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'CANADA TRANSIT CLEARED',
        text: `Sterile transit permitted under Canadian visa-waiver or citizen rules.`
      });
    } else if (hasCanadaExemption) {
      assessments.push({
        step: `${prefix} via ${hub.city} (${hub.code})`,
        cleared: true,
        badge: 'CANADA TRANSIT CLEARED',
        text: `Canada transit cleared via held Canadian Visa or US China Transit Program / US visa connection.`
      });
      status = 'EXEMPTION_APPLIED';
    } else {
      status = 'TRANSIT_VISA_REQUIRED';
      reasons.push(`Canadian Transit Visa required to transit through ${hub.code} unless holding a valid Canadian TRV or qualifying US Transit Program connection.`);
      rulesTriggered.push('Immigration, Refugees and Citizenship Canada (IRCC) TWOV Program');
    }
  }

  // OTHER HUBS (SIN, NRT, HND, HKG, BKK)
  else {
    assessments.push({
      step: `${prefix} via ${hub.city} (${hub.code})`,
      cleared: true,
      badge: 'INTERNATIONAL AIRSIDE TRANSIT',
      text: `Standard international sterile airside transit permitted for confirmed connection within 24 hours.`
    });
  }

  return { status, assessments, reasons, rulesTriggered };
}

/**
 * Pre-evaluates transit clearance using aviation regulatory logic.
 * Supports One-Way and Round-Trip routes.
 */
function evaluateFlightVisaClearance(flight, passenger) {
  const { passportCountry, heldVisas = [] } = passenger;
  const destinationAirport = flight.destinationAirport;
  const originAirport = flight.originAirport;
  const transitHubs = flight.transitHubs || [];
  const heldSet = new Set(heldVisas);

  const allAssessments = [];
  const allReasons = [];
  const allRulesTriggered = [];
  let overallStatus = 'CLEARED'; // 'CLEARED', 'EXEMPTION_APPLIED', 'TRANSIT_VISA_REQUIRED', 'BLOCKED'

  const elevateStatus = (newStatus) => {
    const priority = { 'CLEARED': 1, 'EXEMPTION_APPLIED': 2, 'TRANSIT_VISA_REQUIRED': 3, 'BLOCKED': 4 };
    if ((priority[newStatus] || 0) > (priority[overallStatus] || 0)) {
      overallStatus = newStatus;
    }
  };

  // 1. Evaluate Outbound Destination Entry
  const destEval = evaluateAirportEntry(destinationAirport, passenger, heldSet, 'Destination');
  elevateStatus(destEval.status);
  allAssessments.push(...destEval.assessments);
  allReasons.push(...destEval.reasons);
  allRulesTriggered.push(...destEval.rulesTriggered);

  // 2. Evaluate Outbound Transit Hubs
  for (const hubCode of transitHubs) {
    const hubEval = evaluateHubTransit(hubCode, destinationAirport.code, passenger, heldSet, 'Outbound Transit');
    elevateStatus(hubEval.status);
    allAssessments.push(...hubEval.assessments);
    allReasons.push(...hubEval.reasons);
    allRulesTriggered.push(...hubEval.rulesTriggered);
  }

  // 3. Evaluate Return Leg if this is a Round-Trip flight
  if (flight.tripType === 'round_trip' || flight.returnLeg) {
    const returnTransitHubs = flight.returnTransitHubs || (flight.returnLeg && flight.returnLeg.transitHubs) || transitHubs;
    
    // Evaluate Return Transit Hubs
    for (const hubCode of returnTransitHubs) {
      const retHubEval = evaluateHubTransit(hubCode, originAirport.code, passenger, heldSet, 'Return Transit');
      elevateStatus(retHubEval.status);
      allAssessments.push(...retHubEval.assessments);
      allReasons.push(...retHubEval.reasons);
      allRulesTriggered.push(...retHubEval.rulesTriggered);
    }

    // Evaluate Return Arrival at Origin Airport
    const retOriginEval = evaluateAirportEntry(originAirport, passenger, heldSet, 'Return Arrival');
    elevateStatus(retOriginEval.status);
    allAssessments.push(...retOriginEval.assessments);
    allReasons.push(...retOriginEval.reasons);
    allRulesTriggered.push(...retOriginEval.rulesTriggered);
  }

  // Summary badge text
  let badgeLabel = 'VISA CLEARED';
  let badgeType = 'success'; // 'success', 'info', 'warning', 'danger'
  if (overallStatus === 'EXEMPTION_APPLIED') {
    badgeLabel = 'CLEARED VIA VISA EXEMPTION';
    badgeType = 'info';
  } else if (overallStatus === 'TRANSIT_VISA_REQUIRED') {
    badgeLabel = 'TRANSIT VISA REQUIRED';
    badgeType = 'warning';
  } else if (overallStatus === 'BLOCKED') {
    badgeLabel = 'INELIGIBLE / VISA BLOCKED';
    badgeType = 'danger';
  }

  return {
    status: overallStatus,
    badgeLabel,
    badgeType,
    assessments: allAssessments,
    reasons: allReasons,
    rulesTriggered: allRulesTriggered,
    isFlyable: overallStatus === 'CLEARED' || overallStatus === 'EXEMPTION_APPLIED'
  };
}

module.exports = {
  TRANSIT_HUBS,
  SUPPORTED_VISAS,
  SCHENGEN_ATV_NATIONALITIES,
  UK_DATV_NATIONALITIES,
  evaluateFlightVisaClearance
};
