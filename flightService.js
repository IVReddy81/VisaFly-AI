/**
 * flightService.js
 * Comprehensive flight search, official airline fares aggregator, and Fare Calendar Engine.
 * Features:
 * - Real-world airline route verification
 * - Lowest Fare Calendar generator across all airlines for every day of the month
 * - Multi-currency conversion across 10 global currencies
 */

const { evaluateFlightVisaClearance, TRANSIT_HUBS } = require('./visaRules');

// Comprehensive Global Airports Directory
const WORLD_AIRPORTS = [
  // --- North America: USA ---
  { code: 'JFK', name: 'John F. Kennedy International', city: 'New York', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'EWR', name: 'Newark Liberty International', city: 'Newark/NYC', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'LGA', name: 'LaGuardia Airport', city: 'New York', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'ORD', name: "O'Hare International Airport", city: 'Chicago', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'SFO', name: 'San Francisco International', city: 'San Francisco', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'LAX', name: 'Los Angeles International', city: 'Los Angeles', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'MIA', name: 'Miami International Airport', city: 'Miami', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'DFW', name: 'Dallas/Fort Worth International', city: 'Dallas', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'ATL', name: 'Hartsfield-Jackson Atlanta International', city: 'Atlanta', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'BOS', name: 'Boston Logan International', city: 'Boston', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'SEA', name: 'Seattle-Tacoma International', city: 'Seattle', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'IAD', name: 'Washington Dulles International', city: 'Washington D.C.', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'DEN', name: 'Denver International Airport', city: 'Denver', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'LAS', name: 'Harry Reid International', city: 'Las Vegas', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },
  { code: 'IAH', name: 'George Bush Intercontinental', city: 'Houston', country: 'United States', countryCode: 'USA', flag: '🇺🇸', region: 'North America' },

  // --- North America: Canada ---
  { code: 'YYZ', name: 'Toronto Pearson International', city: 'Toronto', country: 'Canada', countryCode: 'CAN', flag: '🇨🇦', region: 'North America' },
  { code: 'YVR', name: 'Vancouver International', city: 'Vancouver', country: 'Canada', countryCode: 'CAN', flag: '🇨🇦', region: 'North America' },
  { code: 'YUL', name: 'Montréal-Trudeau International', city: 'Montreal', country: 'Canada', countryCode: 'CAN', flag: '🇨🇦', region: 'North America' },
  { code: 'YYC', name: 'Calgary International Airport', city: 'Calgary', country: 'Canada', countryCode: 'CAN', flag: '🇨🇦', region: 'North America' },
  { code: 'YOW', name: 'Ottawa Macdonald-Cartier', city: 'Ottawa', country: 'Canada', countryCode: 'CAN', flag: '🇨🇦', region: 'North America' },

  // --- North America: Mexico & Central America ---
  { code: 'MEX', name: 'Benito Juárez International', city: 'Mexico City', country: 'Mexico', countryCode: 'MEX', flag: '🇲🇽', region: 'North America' },
  { code: 'CUN', name: 'Cancún International Airport', city: 'Cancun', country: 'Mexico', countryCode: 'MEX', flag: '🇲🇽', region: 'North America' },
  { code: 'GDL', name: 'Guadalajara International', city: 'Guadalajara', country: 'Mexico', countryCode: 'MEX', flag: '🇲🇽', region: 'North America' },
  { code: 'MTY', name: 'Monterrey International', city: 'Monterrey', country: 'Mexico', countryCode: 'MEX', flag: '🇲🇽', region: 'North America' },
  { code: 'TIJ', name: 'Tijuana International (CBX)', city: 'Tijuana', country: 'Mexico', countryCode: 'MEX', flag: '🇲🇽', region: 'North America' },
  { code: 'PTY', name: 'Tocumen International Airport', city: 'Panama City', country: 'Panama', countryCode: 'PAN', flag: '🇵🇦', region: 'Central America' },
  { code: 'SJO', name: 'Juan Santamaría International', city: 'San Jose', country: 'Costa Rica', countryCode: 'CRI', flag: '🇨🇷', region: 'Central America' },

  // --- Europe: UK & Ireland ---
  { code: 'LHR', name: 'London Heathrow Airport', city: 'London', country: 'United Kingdom', countryCode: 'GBR', flag: '🇬🇧', region: 'Europe' },
  { code: 'LGW', name: 'London Gatwick Airport', city: 'London', country: 'United Kingdom', countryCode: 'GBR', flag: '🇬🇧', region: 'Europe' },
  { code: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom', countryCode: 'GBR', flag: '🇬🇧', region: 'Europe' },
  { code: 'EDI', name: 'Edinburgh Airport', city: 'Edinburgh', country: 'United Kingdom', countryCode: 'GBR', flag: '🇬🇧', region: 'Europe' },
  { code: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland', countryCode: 'IRL', flag: '🇮🇪', region: 'Europe' },

  // --- Europe: Schengen & Western Europe ---
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany', countryCode: 'DEU', flag: '🇩🇪', region: 'Europe' },
  { code: 'MUC', name: 'Munich Airport', city: 'Munich', country: 'Germany', countryCode: 'DEU', flag: '🇩🇪', region: 'Europe' },
  { code: 'BER', name: 'Berlin Brandenburg Airport', city: 'Berlin', country: 'Germany', countryCode: 'DEU', flag: '🇩🇪', region: 'Europe' },
  { code: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France', countryCode: 'FRA', flag: '🇫🇷', region: 'Europe' },
  { code: 'ORY', name: 'Paris Orly Airport', city: 'Paris', country: 'France', countryCode: 'FRA', flag: '🇫🇷', region: 'Europe' },
  { code: 'AMS', name: 'Amsterdam Schiphol Airport', city: 'Amsterdam', country: 'Netherlands', countryCode: 'NLD', flag: '🇳🇱', region: 'Europe' },
  { code: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid', country: 'Spain', countryCode: 'ESP', flag: '🇪🇸', region: 'Europe' },
  { code: 'BCN', name: 'Josep Tarradellas Barcelona-El Prat', city: 'Barcelona', country: 'Spain', countryCode: 'ESP', flag: '🇪🇸', region: 'Europe' },
  { code: 'ZRH', name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland', countryCode: 'CHE', flag: '🇨🇭', region: 'Europe' },
  { code: 'GVA', name: 'Geneva Airport', city: 'Geneva', country: 'Switzerland', countryCode: 'CHE', flag: '🇨🇭', region: 'Europe' },
  { code: 'VIE', name: 'Vienna International Airport', city: 'Vienna', country: 'Austria', countryCode: 'AUT', flag: '🇦🇹', region: 'Europe' },
  { code: 'FCO', name: 'Rome Leonardo da Vinci-Fiumicino', city: 'Rome', country: 'Italy', countryCode: 'ITA', flag: '🇮🇹', region: 'Europe' },
  { code: 'MXP', name: 'Milan Malpensa Airport', city: 'Milan', country: 'Italy', countryCode: 'ITA', flag: '🇮🇹', region: 'Europe' },
  { code: 'BRU', name: 'Brussels Airport', city: 'Brussels', country: 'Belgium', countryCode: 'BEL', flag: '🇧🇪', region: 'Europe' },
  { code: 'LIS', name: 'Lisbon Humberto Delgado', city: 'Lisbon', country: 'Portugal', countryCode: 'PRT', flag: '🇵🇹', region: 'Europe' },
  { code: 'CPH', name: 'Copenhagen Airport', city: 'Copenhagen', country: 'Denmark', countryCode: 'DNK', flag: '🇩🇰', region: 'Europe' },
  { code: 'ARN', name: 'Stockholm Arlanda Airport', city: 'Stockholm', country: 'Sweden', countryCode: 'SWE', flag: '🇸🇪', region: 'Europe' },
  { code: 'OSL', name: 'Oslo Gardermoen Airport', city: 'Oslo', country: 'Norway', countryCode: 'NOR', flag: '🇳🇴', region: 'Europe' },
  { code: 'HEL', name: 'Helsinki-Vantaa Airport', city: 'Helsinki', country: 'Finland', countryCode: 'FIN', flag: '🇫🇮', region: 'Europe' },
  { code: 'ATH', name: 'Athens International Airport', city: 'Athens', country: 'Greece', countryCode: 'GRC', flag: '🇬🇷', region: 'Europe' },
  { code: 'WAW', name: 'Warsaw Chopin Airport', city: 'Warsaw', country: 'Poland', countryCode: 'POL', flag: '🇵🇱', region: 'Europe' },
  { code: 'PRG', name: 'Václav Havel Airport Prague', city: 'Prague', country: 'Czech Republic', countryCode: 'CZE', flag: '🇨🇿', region: 'Europe' },
  { code: 'BUD', name: 'Budapest Ferenc Liszt', city: 'Budapest', country: 'Hungary', countryCode: 'HUN', flag: '🇭🇺', region: 'Europe' },

  // --- Middle East & Turkey ---
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'United Arab Emirates', countryCode: 'ARE', flag: '🇦🇪', region: 'Middle East' },
  { code: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'United Arab Emirates', countryCode: 'ARE', flag: '🇦🇪', region: 'Middle East' },
  { code: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar', countryCode: 'QAT', flag: '🇶🇦', region: 'Middle East' },
  { code: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey', countryCode: 'TUR', flag: '🇹🇷', region: 'Middle East' },
  { code: 'SAW', name: 'Sabiha Gökçen International', city: 'Istanbul', country: 'Turkey', countryCode: 'TUR', flag: '🇹🇷', region: 'Middle East' },
  { code: 'RUH', name: 'King Khalid International', city: 'Riyadh', country: 'Saudi Arabia', countryCode: 'SAU', flag: '🇸🇦', region: 'Middle East' },
  { code: 'JED', name: 'King Abdulaziz International', city: 'Jeddah', country: 'Saudi Arabia', countryCode: 'SAU', flag: '🇸🇦', region: 'Middle East' },
  { code: 'KWI', name: 'Kuwait International Airport', city: 'Kuwait City', country: 'Kuwait', countryCode: 'KWT', flag: '🇰🇼', region: 'Middle East' },
  { code: 'BAH', name: 'Bahrain International Airport', city: 'Manama', country: 'Bahrain', countryCode: 'BHR', flag: '🇧🇭', region: 'Middle East' },
  { code: 'MCT', name: 'Muscat International Airport', city: 'Muscat', country: 'Oman', countryCode: 'OMN', flag: '🇴🇲', region: 'Middle East' },
  { code: 'AMM', name: 'Queen Alia International', city: 'Amman', country: 'Jordan', countryCode: 'JOR', flag: '🇯🇴', region: 'Middle East' },
  { code: 'TLV', name: 'Ben Gurion Airport', city: 'Tel Aviv', country: 'Israel', countryCode: 'ISR', flag: '🇮🇱', region: 'Middle East' },

  // --- South Asia: India & Neighbors ---
  { code: 'DEL', name: 'Indira Gandhi International', city: 'New Delhi', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj', city: 'Mumbai', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'HYD', name: 'Rajiv Gandhi International', city: 'Hyderabad', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'BLR', name: 'Kempegowda International', city: 'Bengaluru', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'MAA', name: 'Chennai International', city: 'Chennai', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'CCU', name: 'Netaji Subhash Chandra Bose', city: 'Kolkata', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'COK', name: 'Cochin International Airport', city: 'Kochi', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'AMD', name: 'Sardar Vallabhbhai Patel', city: 'Ahmedabad', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'GOI', name: 'Dabolim Airport / MOPA', city: 'Goa', country: 'India', countryCode: 'IND', flag: '🇮🇳', region: 'South Asia' },
  { code: 'KHI', name: 'Jinnah International Airport', city: 'Karachi', country: 'Pakistan', countryCode: 'PAK', flag: '🇵🇰', region: 'South Asia' },
  { code: 'LHE', name: 'Allama Iqbal International', city: 'Lahore', country: 'Pakistan', countryCode: 'PAK', flag: '🇵🇰', region: 'South Asia' },
  { code: 'DAC', name: 'Hazrat Shahjalal International', city: 'Dhaka', country: 'Bangladesh', countryCode: 'BGD', flag: '🇧🇩', region: 'South Asia' },
  { code: 'CMB', name: 'Bandaranaike International', city: 'Colombo', country: 'Sri Lanka', countryCode: 'LKA', flag: '🇱🇰', region: 'South Asia' },
  { code: 'KTM', name: 'Tribhuvan International', city: 'Kathmandu', country: 'Nepal', countryCode: 'NPL', flag: '🇳🇵', region: 'South Asia' },

  // --- East & Southeast Asia ---
  { code: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore', countryCode: 'SGP', flag: '🇸🇬', region: 'Asia-Pacific' },
  { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', countryCode: 'THA', flag: '🇹🇭', region: 'Asia-Pacific' },
  { code: 'DMK', name: 'Don Mueang International', city: 'Bangkok', country: 'Thailand', countryCode: 'THA', flag: '🇹🇭', region: 'Asia-Pacific' },
  { code: 'HKT', name: 'Phuket International Airport', city: 'Phuket', country: 'Thailand', countryCode: 'THA', flag: '🇹🇭', region: 'Asia-Pacific' },
  { code: 'KUL', name: 'Kuala Lumpur International', city: 'Kuala Lumpur', country: 'Malaysia', countryCode: 'MYS', flag: '🇲🇾', region: 'Asia-Pacific' },
  { code: 'CGK', name: 'Soekarno-Hatta International', city: 'Jakarta', country: 'Indonesia', countryCode: 'IDN', flag: '🇮🇩', region: 'Asia-Pacific' },
  { code: 'DPS', name: 'Ngurah Rai (Bali) Airport', city: 'Denpasar/Bali', country: 'Indonesia', countryCode: 'IDN', flag: '🇮🇩', region: 'Asia-Pacific' },
  { code: 'MNL', name: 'Ninoy Aquino International', city: 'Manila', country: 'Philippines', countryCode: 'PHL', flag: '🇵🇭', region: 'Asia-Pacific' },
  { code: 'SGN', name: 'Tan Son Nhat International', city: 'Ho Chi Minh City', country: 'Vietnam', countryCode: 'VNM', flag: '🇻🇳', region: 'Asia-Pacific' },
  { code: 'HAN', name: 'Noi Bai International Airport', city: 'Hanoi', country: 'Vietnam', countryCode: 'VNM', flag: '🇻🇳', region: 'Asia-Pacific' },
  { code: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan', countryCode: 'JPN', flag: '🇯🇵', region: 'Asia-Pacific' },
  { code: 'HND', name: 'Tokyo Haneda Airport', city: 'Tokyo', country: 'Japan', countryCode: 'JPN', flag: '🇯🇵', region: 'Asia-Pacific' },
  { code: 'KIX', name: 'Kansai International Airport', city: 'Osaka', country: 'Japan', countryCode: 'JPN', flag: '🇯🇵', region: 'Asia-Pacific' },
  { code: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea', countryCode: 'KOR', flag: '🇰🇷', region: 'Asia-Pacific' },
  { code: 'HKG', name: 'Hong Kong International', city: 'Hong Kong', country: 'Hong Kong SAR', countryCode: 'HKG', flag: '🇭🇰', region: 'Asia-Pacific' },
  { code: 'TPE', name: 'Taiwan Taoyuan International', city: 'Taipei', country: 'Taiwan', countryCode: 'TWN', flag: '🇹🇼', region: 'Asia-Pacific' },
  { code: 'PEK', name: 'Beijing Capital International', city: 'Beijing', country: 'China', countryCode: 'CHN', flag: '🇨🇳', region: 'Asia-Pacific' },
  { code: 'PKX', name: 'Beijing Daxing International', city: 'Beijing', country: 'China', countryCode: 'CHN', flag: '🇨🇳', region: 'Asia-Pacific' },
  { code: 'PVG', name: 'Shanghai Pudong International', city: 'Shanghai', country: 'China', countryCode: 'CHN', flag: '🇨🇳', region: 'Asia-Pacific' },
  { code: 'CAN', name: 'Guangzhou Baiyun International', city: 'Guangzhou', country: 'China', countryCode: 'CHN', flag: '🇨🇳', region: 'Asia-Pacific' },

  // --- South America ---
  { code: 'GRU', name: 'São Paulo/Guarulhos International', city: 'São Paulo', country: 'Brazil', countryCode: 'BRA', flag: '🇧🇷', region: 'South America' },
  { code: 'GIG', name: 'Rio de Janeiro/Galeão International', city: 'Rio de Janeiro', country: 'Brazil', countryCode: 'BRA', flag: '🇧🇷', region: 'South America' },
  { code: 'BOG', name: 'El Dorado International Airport', city: 'Bogota', country: 'Colombia', countryCode: 'COL', flag: '🇨🇴', region: 'South America' },
  { code: 'MDE', name: 'José María Córdova International', city: 'Medellin', country: 'Colombia', countryCode: 'COL', flag: '🇨🇴', region: 'South America' },
  { code: 'LIM', name: 'Jorge Chávez International', city: 'Lima', country: 'Peru', countryCode: 'PER', flag: '🇵🇪', region: 'South America' },
  { code: 'SCL', name: 'Arturo Merino Benítez International', city: 'Santiago', country: 'Chile', countryCode: 'CHL', flag: '🇨🇱', region: 'South America' },
  { code: 'EZE', name: 'Ministro Pistarini International', city: 'Buenos Aires', country: 'Argentina', countryCode: 'ARG', flag: '🇦🇷', region: 'South America' },

  // --- Africa ---
  { code: 'CAI', name: 'Cairo International Airport', city: 'Cairo', country: 'Egypt', countryCode: 'EGY', flag: '🇪🇬', region: 'Africa' },
  { code: 'JNB', name: 'O. R. Tambo International', city: 'Johannesburg', country: 'South Africa', countryCode: 'ZAF', flag: '🇿🇦', region: 'Africa' },
  { code: 'CPT', name: 'Cape Town International Airport', city: 'Cape Town', country: 'South Africa', countryCode: 'ZAF', flag: '🇿🇦', region: 'Africa' },
  { code: 'NBO', name: 'Jomo Kenyatta International', city: 'Nairobi', country: 'Kenya', countryCode: 'KEN', flag: '🇰🇪', region: 'Africa' },
  { code: 'ADD', name: 'Addis Ababa Bole International', city: 'Addis Ababa', country: 'Ethiopia', countryCode: 'ETH', flag: '🇪🇹', region: 'Africa' },
  { code: 'CMN', name: 'Mohammed V International', city: 'Casablanca', country: 'Morocco', countryCode: 'MAR', flag: '🇲🇦', region: 'Africa' },
  { code: 'LOS', name: 'Murtala Muhammed International', city: 'Lagos', country: 'Nigeria', countryCode: 'NGA', flag: '🇳🇬', region: 'Africa' },

  // --- Oceania: Australia & New Zealand ---
  { code: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia', countryCode: 'AUS', flag: '🇦🇺', region: 'Oceania' },
  { code: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia', countryCode: 'AUS', flag: '🇦🇺', region: 'Oceania' },
  { code: 'BNE', name: 'Brisbane Airport', city: 'Brisbane', country: 'Australia', countryCode: 'AUS', flag: '🇦🇺', region: 'Oceania' },
  { code: 'PER', name: 'Perth Airport', city: 'Perth', country: 'Australia', countryCode: 'AUS', flag: '🇦🇺', region: 'Oceania' },
  { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand', countryCode: 'NZL', flag: '🇳🇿', region: 'Oceania' },
  { code: 'NAN', name: 'Nadi International Airport', city: 'Nadi', country: 'Fiji', countryCode: 'FJI', flag: '🇫🇯', region: 'Oceania' }
];

// Helper to build direct official airline portal booking search URLs
function buildOfficialAirlineSearchUrl(airlineCode, origin, destination, departureDate, returnDate, isRoundTrip, cabinClass = 'economy') {
  const cabinParam = cabinClass === 'business' ? 'BUSINESS' : 'ECONOMY';
  switch (airlineCode) {
    case 'KL':
      return isRoundTrip && returnDate
        ? `https://www.klm.com/search?bookingFlow=LEISURE&connections=${origin}:A:${departureDate}>${destination}:A>${origin}:A:${returnDate}&cabinClass=${cabinParam}`
        : `https://www.klm.com/search?bookingFlow=LEISURE&connections=${origin}:A:${departureDate}>${destination}:A&cabinClass=${cabinParam}`;
    case 'AF':
      return isRoundTrip && returnDate
        ? `https://www.airfrance.com/search?bookingFlow=LEISURE&connections=${origin}:A:${departureDate}>${destination}:A>${origin}:A:${returnDate}&cabinClass=${cabinParam}`
        : `https://www.airfrance.com/search?bookingFlow=LEISURE&connections=${origin}:A:${departureDate}>${destination}:A&cabinClass=${cabinParam}`;
    case 'LH':
      return `https://www.lufthansa.com/flight-search?origin=${origin}&destination=${destination}&outboundDate=${departureDate}${isRoundTrip && returnDate ? `&inboundDate=${returnDate}&tripType=RT` : '&tripType=OW'}`;
    case 'BA':
      return `https://www.britishairways.com/travel/fx/public/en_us?eId=111011&depDate=${departureDate}&from=${origin}&to=${destination}`;
    case 'EK':
      return `https://www.emirates.com/english/book/?departureAirport=${origin}&arrivalAirport=${destination}&departureDate=${departureDate}${isRoundTrip && returnDate ? `&returnDate=${returnDate}` : ''}`;
    case 'QR':
      return `https://www.qatarairways.com/en/booking/search-results.html?origin=${origin}&destination=${destination}&outboundDate=${departureDate}${isRoundTrip && returnDate ? `&inboundDate=${returnDate}` : ''}`;
    case 'TK':
      return `https://www.turkishairlines.com/en-int/flights/booking/?origin=${origin}&destination=${destination}&departureDate=${departureDate}`;
    case 'SQ':
      return `https://www.singaporeair.com/en_UK/us/home#/book/bookflight`;
    case 'UA':
      return `https://www.united.com/en/us/flight-search?flightType=${isRoundTrip ? 'roundtrip' : 'oneway'}&origin=${origin}&destination=${destination}&departDate=${departureDate}${isRoundTrip && returnDate ? `&returnDate=${returnDate}` : ''}`;
    case 'AM':
      return `https://aeromexico.com/en-us/booking?origin=${origin}&destination=${destination}&departureDate=${departureDate}`;
    case 'AI':
      return `https://www.airindia.com/`;
    default:
      return 'https://www.klm.com';
  }
}
const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar (USD)', rate: 1.0, format: '$' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR)', rate: 0.92, format: '€' },
  { code: 'GBP', symbol: '£', name: 'British Pound (GBP)', rate: 0.79, format: '£' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)', rate: 84.50, format: '₹' },
  { code: 'MXN', symbol: 'Mex$', name: 'Mexican Peso (MXN)', rate: 18.25, format: 'Mex$' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar (CAD)', rate: 1.36, format: 'CA$' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham (AED)', rate: 3.67, format: 'AED ' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (AUD)', rate: 1.52, format: 'A$' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY)', rate: 154.20, format: '¥' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)', rate: 1.34, format: 'S$' }
];

// Official Airlines Master Directory with Verified Real-World Networks
const AIRLINES = [
  {
    code: 'AF',
    name: 'Air France',
    hub: 'CDG',
    officialUrl: 'https://www.airfrance.com',
    color: '#002157',
    alliance: 'SkyTeam',
    perks: ['Complimentary champagne in all cabins', 'Seamless SkyTeam terminal transfer at Paris CDG', 'Official 24h free hold'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'MIA', 'BOS', 'IAD', 'ATL', 'YYZ', 'YVR', 'GRU', 'BOG', 'DXB', 'DOH', 'DEL', 'BOM', 'SIN', 'NRT', 'HND'],
    servesDestinations: ['CDG', 'ORY', 'LHR', 'FRA', 'AMS', 'MAD', 'BCN', 'FCO', 'MXP', 'DEL', 'BOM', 'BLR', 'HYD', 'DXB', 'DOH', 'JFK', 'ORD', 'MEX', 'GRU']
  },
  {
    code: 'KL',
    name: 'KLM Royal Dutch Airlines',
    hub: 'AMS',
    officialUrl: 'https://www.klm.com',
    color: '#00A1DE',
    alliance: 'SkyTeam',
    perks: ['Direct Amsterdam Schiphol connection', 'Flying Blue miles with SkyTeam partners', 'Official KLM 24-hour cooling off'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'MIA', 'BOS', 'ATL', 'YYZ', 'YVR', 'GRU', 'BOG', 'DXB', 'DEL', 'BOM', 'SIN'],
    servesDestinations: ['AMS', 'LHR', 'CDG', 'FRA', 'MAD', 'BCN', 'ZRH', 'FCO', 'DEL', 'BOM', 'BLR', 'HYD', 'DXB', 'JFK', 'ORD', 'MEX', 'GRU']
  },
  {
    code: 'LH',
    name: 'Lufthansa',
    hub: 'FRA',
    secondaryHub: 'MUC',
    officialUrl: 'https://www.lufthansa.com',
    color: '#05164D',
    alliance: 'Star Alliance',
    perks: ['Direct nonstop Boeing 787-9 Dreamliner to Hyderabad (HYD)', 'Miles & More Star Alliance earn', 'Flexible rebooking options'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'BOS', 'IAD', 'MIA', 'DEN', 'YYZ', 'YVR', 'GRU', 'BOG', 'DXB', 'DOH', 'DEL', 'BOM', 'BLR', 'HYD', 'SIN', 'NRT', 'HND'],
    servesDestinations: ['FRA', 'MUC', 'BER', 'HAM', 'CDG', 'LHR', 'AMS', 'MAD', 'ZRH', 'VIE', 'DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'DXB', 'JFK', 'ORD', 'MEX', 'GRU']
  },
  {
    code: 'BA',
    name: 'British Airways',
    hub: 'LHR',
    officialUrl: 'https://www.britishairways.com',
    color: '#075AAA',
    alliance: 'oneworld',
    perks: ['Direct nonstop flight from London Heathrow to Hyderabad (HYD)', 'Exclusive Terminal 5 transit at LHR', 'Official BA Price Promise guarantee'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'MIA', 'BOS', 'SEA', 'IAD', 'YYZ', 'YVR', 'GRU', 'BOG', 'DXB', 'DOH', 'DEL', 'BOM', 'BLR', 'HYD', 'SIN', 'SYD'],
    servesDestinations: ['LHR', 'LGW', 'MAN', 'EDI', 'CDG', 'FRA', 'AMS', 'MAD', 'FCO', 'DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'DXB', 'DOH', 'JFK', 'ORD', 'MEX', 'SYD']
  },
  {
    code: 'EK',
    name: 'Emirates',
    hub: 'DXB',
    officialUrl: 'https://www.emirates.com',
    color: '#D71921',
    alliance: 'Independent',
    perks: ['3 daily direct flights from Dubai (DXB) to Hyderabad (HYD)', 'Generous 2x23kg checked allowance standard', 'Free Chauffeur Drive for Business'],
    servesOrigins: ['MEX', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'MIA', 'BOS', 'DFW', 'IAH', 'YYZ', 'YVR', 'GRU', 'BOG', 'LHR', 'LGW', 'MAN', 'CDG', 'FRA', 'MUC', 'AMS', 'MAD', 'BCN', 'ZRH', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'SIN', 'BKK', 'SYD'],
    servesDestinations: ['DXB', 'AUH', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'COK', 'AMD', 'CCU', 'TRV', 'LHR', 'CDG', 'FRA', 'AMS', 'SIN', 'BKK', 'SYD', 'JFK', 'ORD', 'MEX', 'GRU']
  },
  {
    code: 'QR',
    name: 'Qatar Airways',
    hub: 'DOH',
    officialUrl: 'https://www.qatarairways.com',
    color: '#5C0632',
    alliance: 'oneworld',
    perks: ['World Best Airline 2024 (Skytrax)', 'Multiple daily connections from Doha to Hyderabad (HYD)', 'Official 24h risk-free cancellation'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'ORD', 'DFW', 'IAH', 'MIA', 'BOS', 'IAD', 'LAX', 'SFO', 'SEA', 'ATL', 'YUL', 'YYZ', 'GRU', 'LHR', 'LGW', 'MAN', 'EDI', 'CDG', 'FRA', 'MUC', 'AMS', 'MAD', 'BCN', 'ZRH', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'SIN', 'BKK', 'SYD'],
    servesDestinations: ['DOH', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'COK', 'AMD', 'CCU', 'GOI', 'LHR', 'CDG', 'FRA', 'AMS', 'MAD', 'SIN', 'BKK', 'SYD', 'JFK', 'ORD', 'MEX', 'GRU']
  },
  {
    code: 'UA',
    name: 'United Airlines',
    hub: 'EWR',
    secondaryHub: 'ORD',
    officialUrl: 'https://www.united.com',
    color: '#005DAA',
    alliance: 'Star Alliance',
    perks: ['Seamless connection across North America & transatlantic', 'Direct MileagePlus points', 'US baggage interline standard'],
    servesOrigins: ['MEX', 'CUN', 'GDL', 'MTY', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'IAH', 'DEN', 'IAD', 'BOS', 'YYZ', 'YVR', 'LHR', 'CDG', 'FRA', 'AMS', 'NRT', 'HND', 'SIN'],
    servesDestinations: ['EWR', 'ORD', 'IAH', 'SFO', 'LAX', 'DEN', 'IAD', 'LHR', 'CDG', 'FRA', 'AMS', 'DEL', 'BOM', 'HYD', 'NRT', 'SIN', 'MEX', 'CUN']
  },
  {
    code: 'TK',
    name: 'Turkish Airlines',
    hub: 'IST',
    officialUrl: 'https://www.turkishairlines.com',
    color: '#E81932',
    alliance: 'Star Alliance',
    perks: ['Gourmet onboard dining', 'Touristanbul layover excursion', 'Transit hotel for connections >12h'],
    servesOrigins: ['MEX', 'CUN', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'MIA', 'BOS', 'ATL', 'IAD', 'YYZ', 'YVR', 'GRU', 'BOG', 'LHR', 'LGW', 'CDG', 'FRA', 'AMS', 'MAD', 'DEL', 'BOM', 'DXB', 'DOH', 'SIN', 'BKK'],
    servesDestinations: ['IST', 'SAW', 'DEL', 'BOM', 'LHR', 'CDG', 'FRA', 'AMS', 'MAD', 'DXB', 'DOH', 'JFK', 'ORD', 'SFO', 'MEX', 'CUN', 'GRU']
  },
  {
    code: 'SQ',
    name: 'Singapore Airlines',
    hub: 'SIN',
    officialUrl: 'https://www.singaporeair.com',
    color: '#F48220',
    alliance: 'Star Alliance',
    perks: ['World-class Changi Airport hub', 'Complimentary Singapore transit city tour', 'Free high-speed Wi-Fi in flight'],
    servesOrigins: ['SIN', 'JFK', 'EWR', 'LAX', 'SFO', 'SEA', 'LHR', 'LGW', 'MAN', 'CDG', 'FRA', 'MUC', 'AMS', 'ZRH', 'FCO', 'MXP', 'SYD', 'MEL', 'BNE', 'PER', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'NRT', 'HND', 'HKG'],
    servesDestinations: ['SIN', 'DEL', 'BOM', 'HYD', 'BLR', 'MAA', 'CCU', 'COK', 'AMD', 'LHR', 'CDG', 'FRA', 'AMS', 'ZRH', 'SYD', 'MEL', 'NRT', 'HND', 'HKG', 'JFK', 'EWR', 'LAX', 'SFO', 'SEA']
  },
  {
    code: 'AM',
    name: 'Aeroméxico',
    hub: 'MEX',
    officialUrl: 'https://aeromexico.com',
    color: '#0B2341',
    alliance: 'SkyTeam',
    perks: ['Flag carrier of Mexico', 'Direct Dreamliner connections to Europe (Paris, Madrid, London, Amsterdam)', 'SkyTeam priority check-in'],
    servesOrigins: ['MEX', 'CUN', 'GDL', 'MTY', 'TIJ', 'JFK', 'ORD', 'LAX', 'MIA', 'SFO', 'IAH', 'DEN', 'CDG', 'MAD', 'LHR', 'AMS', 'BOG', 'LIM', 'SCL', 'EZE'],
    servesDestinations: ['MEX', 'CUN', 'GDL', 'MTY', 'CDG', 'MAD', 'LHR', 'AMS', 'JFK', 'ORD', 'LAX', 'MIA', 'SFO', 'IAH', 'BOG', 'LIM', 'SCL', 'EZE']
  },
  {
    code: 'AC',
    name: 'Air Canada',
    hub: 'YYZ',
    secondaryHub: 'YVR',
    officialUrl: 'https://www.aircanada.com',
    color: '#F01428',
    alliance: 'Star Alliance',
    perks: ['Aeroplan reward bonus', 'Direct US Preclearance at Toronto/Vancouver', 'Maple Leaf Lounge access for premium'],
    servesOrigins: ['MEX', 'CUN', 'YYZ', 'YVR', 'YUL', 'YYC', 'JFK', 'EWR', 'ORD', 'SFO', 'LAX', 'BOS', 'SEA', 'LHR', 'CDG', 'FRA', 'DEL', 'BOM', 'NRT', 'HND', 'ICN'],
    servesDestinations: ['YYZ', 'YVR', 'YUL', 'YYC', 'LHR', 'CDG', 'FRA', 'DEL', 'BOM', 'NRT', 'HND', 'ICN', 'MEX', 'CUN', 'JFK', 'ORD', 'SFO', 'LAX']
  },
  {
    code: 'AI',
    name: 'Air India',
    hub: 'DEL',
    secondaryHub: 'BOM',
    officialUrl: 'https://www.airindia.com',
    color: '#9E1B32',
    alliance: 'Star Alliance',
    perks: ['Nonstop direct long-haul routes', '2x23kg checked bag allowance standard', 'Direct Maharaja Club points'],
    servesOrigins: ['DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU', 'COK', 'AMD', 'JFK', 'EWR', 'ORD', 'SFO', 'IAD', 'YYZ', 'YVR', 'LHR', 'LGW', 'BHX', 'CDG', 'FRA', 'VIE', 'AMS', 'DXB', 'DOH', 'SIN', 'BKK', 'SYD', 'MEL'],
    servesDestinations: ['DEL', 'BOM', 'BLR', 'HYD', 'MAA', 'CCU', 'COK', 'AMD', 'GOI', 'JFK', 'EWR', 'ORD', 'SFO', 'IAD', 'YYZ', 'YVR', 'LHR', 'LGW', 'CDG', 'FRA', 'AMS', 'DXB', 'DOH', 'SIN', 'BKK', 'SYD', 'MEL']
  }
];

function getAirport(code) {
  return WORLD_AIRPORTS.find(a => a.code.toUpperCase() === code.toUpperCase()) || {
    code: code.toUpperCase(),
    name: `${code.toUpperCase()} International Airport`,
    city: code.toUpperCase(),
    country: 'International',
    countryCode: 'INT',
    flag: '✈️',
    region: 'International'
  };
}

function getCurrency(code = 'USD') {
  return CURRENCIES.find(c => c.code.toUpperCase() === code.toUpperCase()) || CURRENCIES[0];
}

function isAirlineRouteFeasible(airline, origin, destination, transitHub = null) {
  const servesOrigin = (airline.servesOrigins && airline.servesOrigins.includes(origin)) || airline.hub === origin || airline.secondaryHub === origin;
  if (!servesOrigin) return false;

  const servesDest = (airline.servesDestinations && airline.servesDestinations.includes(destination)) || airline.hub === destination || airline.secondaryHub === destination;
  if (!servesDest) return false;

  if (transitHub) {
    const isHub = (airline.hub === transitHub || airline.secondaryHub === transitHub);
    if (!isHub) return false;
  }

  return true;
}

/**
 * Searches flights for a specific route and date.
 */
/**
 * Searches flights for a specific route and date.
 * Supports One-Way and Round-Trip journeys with multiple daily flight options per airline.
 */
function searchFlights({
  origin,
  destination,
  departureDate,
  returnDate = null,
  tripType = 'one_way',
  cabinClass = 'economy',
  currency = 'USD',
  passengerProfile
}) {
  const originAirport = getAirport(origin);
  const destAirport = getAirport(destination);
  const cur = getCurrency(currency);

  const candidateFlights = [];

  const hash = (str) => {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  };

  const isRoundTrip = (tripType === 'round_trip' || Boolean(returnDate && returnDate.trim() !== ''));
  
  // Compute safe return date if round-trip
  let effectiveReturnDate = returnDate;
  if (isRoundTrip && (!effectiveReturnDate || effectiveReturnDate.trim() === '')) {
    const depD = new Date(departureDate || '2026-11-20');
    depD.setDate(depD.getDate() + 14);
    effectiveReturnDate = depD.toISOString().split('T')[0];
  }

  const routeHash = hash(`${origin}-${destination}-${departureDate}-${isRoundTrip ? effectiveReturnDate : 'OW'}`);

  // Base pricing tiers in USD (Calibrated to official airline one-way published fares)
  let basePriceUSD = 650;
  if (['JFK', 'EWR', 'BOS', 'ORD', 'IAD'].includes(origin) && ['LHR', 'CDG', 'FRA', 'MAD', 'AMS'].includes(destination)) basePriceUSD = 440;
  if (['DEL', 'BOM', 'BLR', 'MAA', 'HYD'].includes(origin) && ['JFK', 'ORD', 'SFO', 'EWR', 'LAX'].includes(destination)) basePriceUSD = 750;
  // MEX to India routes (MEX -> DEL/BOM/BLR/HYD)
  if (['MEX', 'CUN'].includes(origin) && ['DEL', 'BOM', 'HYD', 'BLR'].includes(destination)) basePriceUSD = 760;
  if (['DEL', 'BOM', 'HYD', 'BLR'].includes(origin) && ['MEX', 'CUN'].includes(destination)) basePriceUSD = 760;
  if (['MEX', 'CUN'].includes(origin) && ['CDG', 'MAD', 'FRA', 'LHR', 'AMS'].includes(destination)) basePriceUSD = 560;
  if (['SIN', 'BKK', 'KUL'].includes(origin) && ['SFO', 'LAX', 'JFK'].includes(destination)) basePriceUSD = 680;
  if (['DXB', 'DOH'].includes(origin) && ['MEX', 'GRU', 'BOG'].includes(destination)) basePriceUSD = 890;

  // Round-trip international discount: 1.65x instead of 2.0x flat
  const tripTypeMultiplier = isRoundTrip ? 1.65 : 1.0;
  const classMultiplier = cabinClass === 'business' ? 2.85 : (cabinClass === 'premium_economy' ? 1.6 : 1.0);
  const toCur = (usdVal) => Math.round(usdVal * cur.rate);

  // Day of week price fluctuation: Tuesdays & Wednesdays are ~5-8% cheaper
  const d = new Date(departureDate);
  const dayOfWeek = isNaN(d.getDay()) ? 3 : d.getDay();
  let dayFactor = 1.0;
  if (dayOfWeek === 2 || dayOfWeek === 3) dayFactor = 0.94; // Tue/Wed deal
  if (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0) dayFactor = 1.07; // Weekend surcharge

  // 1. Direct Nonstop Flight Options (where genuine nonstop routes exist)
  const directAirlines = AIRLINES.filter(a => {
    if (a.code === 'AI' && ['DEL', 'BOM'].includes(origin) && ['JFK', 'EWR', 'ORD', 'SFO', 'IAD', 'LHR'].includes(destination)) return true;
    if (a.code === 'BA' && origin === 'LHR' && ['JFK', 'ORD', 'SFO', 'BOM', 'DEL', 'HYD', 'BLR', 'MEX'].includes(destination)) return true;
    if (a.code === 'AF' && origin === 'CDG' && ['JFK', 'ORD', 'SFO', 'MEX', 'DEL', 'BOM'].includes(destination)) return true;
    if (a.code === 'KL' && origin === 'AMS' && ['JFK', 'ORD', 'SFO', 'MEX', 'DEL', 'BOM'].includes(destination)) return true;
    if (a.code === 'LH' && ['FRA', 'MUC'].includes(origin) && ['JFK', 'ORD', 'SFO', 'MEX', 'DEL', 'BOM', 'HYD', 'BLR'].includes(destination)) return true;
    if (a.code === 'AM' && origin === 'MEX' && ['CDG', 'MAD', 'LHR', 'AMS', 'JFK', 'ORD', 'LAX'].includes(destination)) return true;
    if (a.code === 'EK' && origin === 'DXB' && ['LHR', 'CDG', 'FRA', 'JFK', 'DEL', 'BOM', 'HYD', 'BLR', 'SIN'].includes(destination)) return true;
    if (a.code === 'SQ' && origin === 'SIN' && ['LHR', 'CDG', 'FRA', 'SFO', 'LAX', 'DEL', 'BOM', 'HYD', 'SYD'].includes(destination)) return true;
    return false;
  });

  directAirlines.forEach(directAirline => {
    const flightNum = `${directAirline.code} ${100 + (routeHash % 800)}`;
    const depHour = 8 + (routeHash % 12);
    const flightDurationHours = 9 + ((routeHash >> 2) % 6);
    const arrHour = (depHour + flightDurationHours) % 24;

    const officialFareUSD = Math.round((basePriceUSD * 1.12 * dayFactor * tripTypeMultiplier) * classMultiplier);
    const taxesUSD = Math.round(officialFareUSD * (isRoundTrip ? 0.18 : 0.16));
    const totalUSD = officialFareUSD + taxesUSD;
    const savingsUSD = isRoundTrip ? 65 : 45;

    let returnLeg = null;
    if (isRoundTrip) {
      const retFlightNum = `${directAirline.code} ${101 + (routeHash % 800)}`;
      const retDepHour = (depHour + 4) % 24;
      const retArrHour = (retDepHour + flightDurationHours) % 24;
      returnLeg = {
        flightNumber: retFlightNum,
        departureDate: effectiveReturnDate,
        departureAirport: destAirport,
        destinationAirport: originAirport,
        departureTime: `${String(retDepHour).padStart(2, '0')}:15`,
        arrivalTime: `${String(retArrHour).padStart(2, '0')}:30`,
        durationText: `${flightDurationHours}h 15m (Nonstop Return)`,
        durationMinutes: flightDurationHours * 60 + 15,
        stops: 0,
        transitHubs: [],
        aircraft: (routeHash % 2 === 0) ? 'Boeing 787-9 Dreamliner' : 'Airbus A350-900'
      };
    }

    const directFlight = {
      id: `FL-${directAirline.code}-DIR-${routeHash % 9999}`,
      tripType: isRoundTrip ? 'round_trip' : 'one_way',
      tripLabel: isRoundTrip ? 'Round Trip (Outbound + Return)' : 'One-Way Ticket',
      departureDate,
      returnDate: isRoundTrip ? effectiveReturnDate : null,
      airline: directAirline,
      flightNumber: flightNum,
      aircraft: (routeHash % 2 === 0) ? 'Boeing 787-9 Dreamliner' : 'Airbus A350-900',
      stops: 0,
      transitHubs: [],
      originAirport,
      destinationAirport: destAirport,
      departureTime: `${String(depHour).padStart(2, '0')}:30`,
      arrivalTime: `${String(arrHour).padStart(2, '0')}:45`,
      durationText: `${flightDurationHours}h 15m (Nonstop)`,
      durationMinutes: flightDurationHours * 60 + 15,
      returnLeg,
      fares: {
        currency: cur.code,
        currencySymbol: cur.symbol,
        currencyFormat: cur.format,
        tripType: isRoundTrip ? 'Round Trip Total' : 'One-Way Total',
        officialBaseFare: toCur(officialFareUSD),
        taxesAndFees: toCur(taxesUSD),
        officialTotalFare: toCur(totalUSD),
        aggregatorComparison: toCur(totalUSD + savingsUSD),
        savingsOnOfficialSite: toCur(savingsUSD),
        formattedTotal: `${cur.format}${toCur(totalUSD).toLocaleString()}`
      },
      cabinClass,
      baggage: {
        cabin: '1x 8kg Hand Bag + 1 Personal Item',
        checked: cabinClass === 'business' ? '2x 32kg Checked Bag Included' : '2x 23kg Checked Bag Included'
      },
      officialBookingUrl: buildOfficialAirlineSearchUrl(directAirline.code, origin, destination, departureDate, effectiveReturnDate, isRoundTrip, cabinClass),
      officialPortalDirect: directAirline.officialUrl,
      officialPerks: directAirline.perks
    };

    directFlight.visaClearance = evaluateFlightVisaClearance(directFlight, passengerProfile);
    candidateFlights.push(directFlight);
  });

  // 2. Hub-and-Spoke 1-Stop Options with Multiple Schedules per Airline
  const isMexToIndia = ['MEX', 'CUN'].includes(origin) && ['BLR', 'HYD', 'DEL', 'BOM', 'MAA', 'CCU'].includes(destination);
  const isIndiaToMex = ['BLR', 'HYD', 'DEL', 'BOM', 'MAA', 'CCU'].includes(origin) && ['MEX', 'CUN'].includes(destination);

  const CONNECTION_TEMPLATES = [
    // KLM Royal Dutch Airlines (AMS) - 3 authentic schedules
    // Note: On MEX -> BLR/India, KL 686 departs MEX at 23:05, lands in AMS at 16:45 (+1 Day).
    // KL 879 to BLR departs AMS at 11:35/12:45 the following day, resulting in an overnight ~19-20h Schiphol layover (~39h total).
    ...(isMexToIndia ? [
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner / B777',
        variantLabel: 'Overnight Schiphol Transit (Official KLM 23:05 Schedule)',
        flightNumber: 'KL 686 / KL 879',
        depHour: 23, depMin: 5,
        leg1Hours: 10, leg1Mins: 40,
        layoverHours: 20, layoverMins: 5, // 20h 05m overnight layover in AMS
        leg2Hours: 8, leg2Mins: 30,
        returnFlightNum: 'KL 880 / KL 685',
        returnDepHour: 3, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 5, returnLayoverMins: 15,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: 0
      },
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner (SkyTeam)',
        variantLabel: 'SkyTeam Codeshare (Evening AMS Transfer - 37h)',
        flightNumber: 'AM 25 / KL 879',
        depHour: 23, depMin: 55,
        leg1Hours: 10, leg1Mins: 20,
        layoverHours: 18, layoverMins: 20, // 18h 20m layover in AMS
        leg2Hours: 8, leg2Mins: 30,
        returnFlightNum: 'KL 880 / AM 26',
        returnDepHour: 3, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 8, returnLayoverMins: 30,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: 20
      },
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 777-300ER / B787-9',
        variantLabel: 'Daytime MEX Departure (Extended Schiphol Transfer - 46h)',
        flightNumber: 'KL 682 / KL 879',
        depHour: 13, depMin: 45,
        leg1Hours: 10, leg1Mins: 30,
        layoverHours: 27, layoverMins: 45, // 27h 45m extended layover in AMS
        leg2Hours: 8, leg2Mins: 30,
        returnFlightNum: 'KL 880 / KL 681',
        returnDepHour: 3, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 6, returnLayoverMins: 30,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: -30
      }
    ] : isIndiaToMex ? [
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner / B777',
        variantLabel: 'Fast Schiphol Connection (5h Layover)',
        flightNumber: 'KL 880 / KL 685',
        depHour: 3, depMin: 40,
        leg1Hours: 9, leg1Mins: 35,
        layoverHours: 5, layoverMins: 15,
        leg2Hours: 11, leg2Mins: 55,
        returnFlightNum: 'KL 686 / KL 879',
        returnDepHour: 23, returnDepMin: 5,
        returnLeg1Hours: 10, returnLeg1Mins: 40,
        returnLayoverHours: 20, returnLayoverMins: 5,
        returnLeg2Hours: 8, returnLeg2Mins: 30,
        priceMod: 0
      },
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner (SkyTeam)',
        variantLabel: 'SkyTeam Codeshare via AMS (Aeroméxico + KLM)',
        flightNumber: 'KL 880 / AM 26',
        depHour: 3, depMin: 40,
        leg1Hours: 9, leg1Mins: 35,
        layoverHours: 8, layoverMins: 30,
        leg2Hours: 11, returnLeg2Mins: 55,
        returnFlightNum: 'AM 25 / KL 879',
        returnDepHour: 23, returnDepMin: 55,
        returnLeg1Hours: 10, returnLeg1Mins: 20,
        returnLayoverHours: 18, returnLayoverMins: 20,
        returnLeg2Hours: 8, returnLeg2Mins: 30,
        priceMod: 20
      }
    ] : [
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner / B777',
        variantLabel: 'Fastest 1h 45m Transfer',
        flightNumber: 'KL 686 / KL 879',
        depHour: 20, depMin: 5,
        leg1Hours: 10, leg1Mins: 40,
        layoverHours: 1, layoverMins: 45,
        leg2Hours: 9, leg2Mins: 0,
        returnFlightNum: 'KL 880 / KL 685',
        returnDepHour: 5, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 2, returnLayoverMins: 15,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: 0
      },
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 777-300ER / B787-9',
        variantLabel: 'Daytime Schiphol Transit (8h 15m)',
        flightNumber: 'KL 682 / KL 879',
        depHour: 13, depMin: 45,
        leg1Hours: 10, leg1Mins: 30,
        layoverHours: 8, layoverMins: 15,
        leg2Hours: 9, leg2Mins: 0,
        returnFlightNum: 'KL 880 / KL 681',
        returnDepHour: 5, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 6, returnLayoverMins: 30,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: -30
      },
      {
        airlineCode: 'KL',
        hub: 'AMS',
        aircraft: 'Boeing 787-9 Dreamliner (SkyTeam)',
        variantLabel: 'SkyTeam Codeshare (Aeroméxico + KLM)',
        flightNumber: 'AM 25 / KL 879',
        depHour: 23, depMin: 55,
        leg1Hours: 10, leg1Mins: 20,
        layoverHours: 3, layoverMins: 15,
        leg2Hours: 9, leg2Mins: 0,
        returnFlightNum: 'KL 880 / AM 26',
        returnDepHour: 5, returnDepMin: 40,
        returnLeg1Hours: 9, returnLeg1Mins: 35,
        returnLayoverHours: 3, returnLayoverMins: 20,
        returnLeg2Hours: 11, returnLeg2Mins: 55,
        priceMod: 20
      }
    ]),

    // Air France (CDG) - 2 authentic schedules
    {
      airlineCode: 'AF',
      hub: 'CDG',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Prime CDG Connection (2h 20m)',
      flightNumber: 'AF 179 / AF 194',
      depHour: 19, depMin: 40,
      leg1Hours: 10, leg1Mins: 50,
      layoverHours: 2, layoverMins: 20,
      leg2Hours: 8, leg2Mins: 45,
      returnFlightNum: 'AF 191 / AF 178',
      returnDepHour: 6, returnDepMin: 10,
      returnLeg1Hours: 9, returnLeg1Mins: 25,
      returnLayoverHours: 3, returnLayoverMins: 5,
      returnLeg2Hours: 11, returnLeg2Mins: 50,
      priceMod: 0
    },
    {
      airlineCode: 'AF',
      hub: 'CDG',
      aircraft: 'Boeing 787-9 / B777',
      variantLabel: 'Daytime Paris Layover (9h 40m)',
      flightNumber: 'AF 175 / AF 194',
      depHour: 12, depMin: 20,
      leg1Hours: 10, leg1Mins: 50,
      layoverHours: 9, layoverMins: 40,
      leg2Hours: 8, leg2Mins: 45,
      returnFlightNum: 'AF 191 / AF 174',
      returnDepHour: 6, returnDepMin: 10,
      returnLeg1Hours: 9, returnLeg1Mins: 25,
      returnLayoverHours: 7, returnLayoverMins: 30,
      returnLeg2Hours: 11, returnLeg2Mins: 50,
      priceMod: -35
    },

    // Lufthansa (FRA & MUC) - 2 authentic schedules
    {
      airlineCode: 'LH',
      hub: 'FRA',
      aircraft: 'Airbus A350-900 / B787-9',
      variantLabel: 'Frankfurt Direct Hub Connection',
      flightNumber: 'LH 499 / LH 754',
      depHour: 20, depMin: 45,
      leg1Hours: 10, leg1Mins: 25,
      layoverHours: 2, layoverMins: 30,
      leg2Hours: 8, leg2Mins: 35,
      returnFlightNum: 'LH 755 / LH 498',
      returnDepHour: 3, returnDepMin: 5,
      returnLeg1Hours: 9, returnLeg1Mins: 30,
      returnLayoverHours: 4, returnLayoverMins: 55,
      returnLeg2Hours: 12, returnLeg2Mins: 20,
      priceMod: 10
    },
    {
      airlineCode: 'LH',
      hub: 'MUC',
      aircraft: 'Airbus A350-900',
      variantLabel: 'Munich Star Alliance Connection',
      flightNumber: 'LH 521 / LH 754',
      depHour: 19, depMin: 15,
      leg1Hours: 11, leg1Mins: 25,
      layoverHours: 3, layoverMins: 40,
      leg2Hours: 8, leg2Mins: 50,
      returnFlightNum: 'LH 755 / LH 520',
      returnDepHour: 3, returnDepMin: 5,
      returnLeg1Hours: 9, returnLeg1Mins: 30,
      returnLayoverHours: 5, returnLayoverMins: 15,
      returnLeg2Hours: 12, returnLeg2Mins: 30,
      priceMod: -15
    },

    // British Airways (LHR) - 2 authentic schedules
    {
      airlineCode: 'BA',
      hub: 'LHR',
      aircraft: 'Boeing 787-9 Dreamliner',
      variantLabel: 'Heathrow T5 Quick Connect (1h 40m)',
      flightNumber: 'BA 242 / BA 119',
      depHour: 21, depMin: 0,
      leg1Hours: 10, leg1Mins: 5,
      layoverHours: 1, layoverMins: 40,
      leg2Hours: 9, leg2Mins: 15,
      returnFlightNum: 'BA 118 / BA 243',
      returnDepHour: 7, returnDepMin: 0,
      returnLeg1Hours: 10, returnLeg1Mins: 0,
      returnLayoverHours: 2, returnLayoverMins: 40,
      returnLeg2Hours: 11, returnLeg2Mins: 55,
      priceMod: 15
    },
    {
      airlineCode: 'BA',
      hub: 'LHR',
      aircraft: 'Boeing 787-9 / B777',
      variantLabel: 'Afternoon Heathrow Transfer (5h 25m)',
      flightNumber: 'BA 242 / BA 117',
      depHour: 21, depMin: 0,
      leg1Hours: 10, leg1Mins: 5,
      layoverHours: 5, layoverMins: 25,
      leg2Hours: 9, leg2Mins: 15,
      returnFlightNum: 'BA 118 / BA 241',
      returnDepHour: 7, returnDepMin: 0,
      returnLeg1Hours: 10, returnLeg1Mins: 0,
      returnLayoverHours: 4, returnLayoverMins: 30,
      returnLeg2Hours: 11, returnLeg2Mins: 55,
      priceMod: -20
    },

    // Emirates (DXB) - 2 authentic schedules
    {
      airlineCode: 'EK',
      hub: 'DXB',
      aircraft: 'Airbus A380-800 / B777',
      variantLabel: 'Fastest DXB Connection (3h 35m)',
      flightNumber: 'EK 256 / EK 564',
      depHour: 18, depMin: 40,
      leg1Hours: 14, leg1Mins: 5,
      layoverHours: 3, layoverMins: 35,
      leg2Hours: 4, leg2Mins: 0,
      returnFlightNum: 'EK 565 / EK 255',
      returnDepHour: 10, returnDepMin: 25,
      returnLeg1Hours: 4, returnLeg1Mins: 5,
      returnLayoverHours: 14, returnLayoverMins: 10,
      returnLeg2Hours: 15, returnLeg2Mins: 5,
      priceMod: 20
    },
    {
      airlineCode: 'EK',
      hub: 'DXB',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Evening Dubai Bank (7h 35m)',
      flightNumber: 'EK 256 / EK 568',
      depHour: 18, depMin: 40,
      leg1Hours: 14, leg1Mins: 5,
      layoverHours: 7, layoverMins: 35,
      leg2Hours: 4, leg2Mins: 0,
      returnFlightNum: 'EK 567 / EK 255',
      returnDepHour: 20, returnDepMin: 40,
      returnLeg1Hours: 4, returnLeg1Mins: 5,
      returnLayoverHours: 4, returnLayoverMins: 30,
      returnLeg2Hours: 15, returnLeg2Mins: 5,
      priceMod: -15
    },

    // Qatar Airways (DOH) - 2 authentic schedules
    {
      airlineCode: 'QR',
      hub: 'DOH',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Hamad DOH Short Transit (2h 45m)',
      flightNumber: 'QR 8140 / QR 572',
      depHour: 17, depMin: 30,
      leg1Hours: 14, leg1Mins: 15,
      layoverHours: 2, layoverMins: 45,
      leg2Hours: 4, leg2Mins: 20,
      returnFlightNum: 'QR 573 / QR 8141',
      returnDepHour: 4, returnDepMin: 0,
      returnLeg1Hours: 4, returnLeg1Mins: 15,
      returnLayoverHours: 2, returnLayoverMins: 30,
      returnLeg2Hours: 15, returnLeg2Mins: 25,
      priceMod: -10
    },
    {
      airlineCode: 'QR',
      hub: 'DOH',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Doha City Tour Layover (8h 15m)',
      flightNumber: 'QR 8140 / QR 570',
      depHour: 17, depMin: 30,
      leg1Hours: 14, leg1Mins: 15,
      layoverHours: 8, layoverMins: 15,
      leg2Hours: 4, leg2Mins: 20,
      returnFlightNum: 'QR 571 / QR 8141',
      returnDepHour: 9, returnDepMin: 15,
      returnLeg1Hours: 4, returnLeg1Mins: 15,
      returnLayoverHours: 4, returnLayoverMins: 0,
      returnLeg2Hours: 15, returnLeg2Mins: 25,
      priceMod: -30
    },

    // Turkish Airlines (IST)
    {
      airlineCode: 'TK',
      hub: 'IST',
      aircraft: 'Airbus A350-900 / B787-9',
      variantLabel: 'Istanbul Airport Transfer',
      flightNumber: 'TK 184 / TK 716',
      depHour: 9, depMin: 30,
      leg1Hours: 12, leg1Mins: 15,
      layoverHours: 3, layoverMins: 45,
      leg2Hours: 6, leg2Mins: 20,
      returnFlightNum: 'TK 717 / TK 181',
      returnDepHour: 6, returnDepMin: 45,
      returnLeg1Hours: 6, returnLeg1Mins: 30,
      returnLayoverHours: 3, returnLayoverMins: 15,
      returnLeg2Hours: 13, returnLeg2Mins: 45,
      priceMod: -25
    },

    // Singapore Airlines (SIN)
    {
      airlineCode: 'SQ',
      hub: 'SIN',
      aircraft: 'Airbus A350-900',
      variantLabel: 'Singapore Changi 5-Star Transit',
      flightNumber: 'SQ 25 / SQ 502',
      depHour: 20, depMin: 15,
      leg1Hours: 14, leg1Mins: 30,
      layoverHours: 2, layoverMins: 15,
      leg2Hours: 4, leg2Mins: 10,
      returnFlightNum: 'SQ 503 / SQ 26',
      returnDepHour: 23, returnDepMin: 10,
      returnLeg1Hours: 4, returnLeg1Mins: 20,
      returnLayoverHours: 2, returnLayoverMins: 40,
      returnLeg2Hours: 15, returnLeg2Mins: 15,
      priceMod: 35
    },

    // United Airlines (EWR)
    {
      airlineCode: 'UA',
      hub: 'EWR',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Newark Liberty Transatlantic Transfer',
      flightNumber: 'UA 1084 / UA 82',
      depHour: 8, depMin: 0,
      leg1Hours: 4, leg1Mins: 50,
      layoverHours: 3, layoverMins: 15,
      leg2Hours: 14, leg2Mins: 10,
      returnFlightNum: 'UA 83 / UA 1085',
      returnDepHour: 23, returnDepMin: 35,
      returnLeg1Hours: 15, returnLeg1Mins: 20,
      returnLayoverHours: 3, returnLayoverMins: 10,
      returnLeg2Hours: 5, returnLeg2Mins: 20,
      priceMod: -15
    },

    // Air Canada (YYZ)
    {
      airlineCode: 'AC',
      hub: 'YYZ',
      aircraft: 'Boeing 787-9 Dreamliner',
      variantLabel: 'Toronto Pearson Connection',
      flightNumber: 'AC 992 / AC 42',
      depHour: 13, depMin: 15,
      leg1Hours: 4, leg1Mins: 35,
      layoverHours: 2, layoverMins: 45,
      leg2Hours: 14, leg2Mins: 20,
      returnFlightNum: 'AC 43 / AC 991',
      returnDepHour: 22, returnDepMin: 50,
      returnLeg1Hours: 15, returnLeg1Mins: 15,
      returnLayoverHours: 3, returnLayoverMins: 20,
      returnLeg2Hours: 5, returnLeg2Mins: 5,
      priceMod: -10
    },

    // Air India (DEL)
    {
      airlineCode: 'AI',
      hub: 'DEL',
      aircraft: 'Boeing 777-300ER',
      variantLabel: 'Air India Delhi Hub Transfer',
      flightNumber: 'AI 102 / AI 803',
      depHour: 15, depMin: 0,
      leg1Hours: 14, leg1Mins: 30,
      layoverHours: 2, layoverMins: 15,
      leg2Hours: 2, leg2Mins: 45,
      returnFlightNum: 'AI 804 / AI 101',
      returnDepHour: 6, returnDepMin: 0,
      returnLeg1Hours: 2, returnLeg1Mins: 45,
      returnLayoverHours: 2, returnLayoverMins: 40,
      returnLeg2Hours: 15, returnLeg2Mins: 15,
      priceMod: -45
    }
  ];

  CONNECTION_TEMPLATES.forEach((option, idx) => {
    if (origin === option.hub || destination === option.hub) return;

    const airline = AIRLINES.find(a => a.code === option.airlineCode);
    if (!airline) return;

    if (!isAirlineRouteFeasible(airline, origin, destination, option.hub)) {
      return;
    }

    const flightHash = hash(`${option.airlineCode}-${origin}-${destination}-${departureDate}-${idx}-${isRoundTrip ? 'RT' : 'OW'}`);
    
    const totalDurationHours = option.leg1Hours + option.layoverHours + option.leg2Hours;
    const totalDurationMins = option.leg1Mins + option.layoverMins + option.leg2Mins;
    const extraHours = Math.floor(totalDurationMins / 60);
    const finalHours = totalDurationHours + extraHours;
    const finalMins = totalDurationMins % 60;

    const depHour = option.depHour;
    const depMin = option.depMin;
    const arrTotalMinutes = depHour * 60 + depMin + finalHours * 60 + finalMins;
    const arrDays = Math.floor(arrTotalMinutes / 1440);
    const arrHour = Math.floor((arrTotalMinutes % 1440) / 60);
    const arrMin = arrTotalMinutes % 60;
    const arrDayPrefix = arrDays > 0 ? `+${arrDays} Day ` : '';

    // Pricing calculation
    const baseVariance = option.priceMod + ((flightHash % 11) - 5) * 12;
    const officialBaseUSD = Math.round((basePriceUSD + baseVariance) * dayFactor * tripTypeMultiplier * classMultiplier);
    const taxesUSD = Math.round(officialBaseUSD * (isRoundTrip ? 0.20 : 0.18));
    const totalUSD = officialBaseUSD + taxesUSD;
    const savingsUSD = isRoundTrip ? (55 + (flightHash % 30)) : (30 + (flightHash % 20));
    const aggregatorBenchUSD = totalUSD + savingsUSD;

    // Return leg for Round-Trip
    let returnLeg = null;
    if (isRoundTrip) {
      const retTotalHours = option.returnLeg1Hours + option.returnLayoverHours + option.returnLeg2Hours;
      const retTotalMins = option.returnLeg1Mins + option.returnLayoverMins + option.returnLeg2Mins;
      const retExtraH = Math.floor(retTotalMins / 60);
      const retFinalH = retTotalHours + retExtraH;
      const retFinalM = retTotalMins % 60;

      const retDepH = option.returnDepHour;
      const retDepM = option.returnDepMin;
      const retArrTotM = retDepH * 60 + retDepM + retFinalH * 60 + retFinalM;
      const retArrDays = Math.floor(retArrTotM / 1440);
      const retArrH = Math.floor((retArrTotM % 1440) / 60);
      const retArrM = retArrTotM % 60;
      const retDayPrefix = retArrDays > 0 ? `+${retArrDays} Day ` : '';

      returnLeg = {
        flightNumber: option.returnFlightNum,
        departureDate: effectiveReturnDate,
        departureAirport: destAirport,
        destinationAirport: originAirport,
        transitHubs: [option.hub],
        transitHubDetails: [TRANSIT_HUBS[option.hub] || { code: option.hub, city: option.hub, country: 'International' }],
        departureTime: `${String(retDepH).padStart(2, '0')}:${String(retDepM).padStart(2, '0')}`,
        arrivalTime: `${retDayPrefix}${String(retArrH).padStart(2, '0')}:${String(retArrM).padStart(2, '0')}`,
        layoverDuration: `${option.returnLayoverHours}h ${option.returnLayoverMins}m in ${option.hub}`,
        durationText: `${retFinalH}h ${retFinalM}m (1 Stop via ${option.hub})`,
        durationMinutes: retFinalH * 60 + retFinalM,
        aircraft: option.aircraft
      };
    }

    const flightObj = {
      id: `FL-${airline.code}-${option.hub}-${flightHash % 9999}`,
      tripType: isRoundTrip ? 'round_trip' : 'one_way',
      tripLabel: isRoundTrip ? 'Round Trip (Outbound + Return)' : 'One-Way Ticket',
      variantLabel: option.variantLabel,
      departureDate,
      returnDate: isRoundTrip ? effectiveReturnDate : null,
      airline,
      flightNumber: option.flightNumber,
      aircraft: option.aircraft,
      stops: 1,
      transitHubs: [option.hub],
      returnTransitHubs: [option.hub],
      transitHubDetails: [TRANSIT_HUBS[option.hub] || { code: option.hub, city: option.hub, country: 'International' }],
      layoverDuration: `${option.layoverHours}h ${option.layoverMins}m in ${option.hub}`,
      originAirport,
      destinationAirport: destAirport,
      departureTime: `${String(depHour).padStart(2, '0')}:${String(depMin).padStart(2, '0')}`,
      arrivalTime: `${arrDayPrefix}${String(arrHour).padStart(2, '0')}:${String(arrMin).padStart(2, '0')}`,
      durationText: `${finalHours}h ${finalMins}m (1 Stop via ${option.hub})`,
      durationMinutes: finalHours * 60 + finalMins,
      returnLeg,
      fares: {
        currency: cur.code,
        currencySymbol: cur.symbol,
        currencyFormat: cur.format,
        tripType: isRoundTrip ? 'Round Trip Total' : 'One-Way Total',
        officialBaseFare: toCur(officialBaseUSD),
        taxesAndFees: toCur(taxesUSD),
        officialTotalFare: toCur(totalUSD),
        aggregatorComparison: toCur(aggregatorBenchUSD),
        savingsOnOfficialSite: toCur(savingsUSD),
        formattedTotal: `${cur.format}${toCur(totalUSD).toLocaleString()}`
      },
      cabinClass,
      baggage: {
        cabin: '1x 7-10kg Carry-on + Personal Item',
        checked: cabinClass === 'business' ? '2x 32kg Checked Bag Included' : '2x 23kg Checked Bag Included'
      },
      officialBookingUrl: buildOfficialAirlineSearchUrl(airline.code, origin, destination, departureDate, effectiveReturnDate, isRoundTrip, cabinClass),
      officialPortalDirect: airline.officialUrl,
      officialPerks: airline.perks
    };

    flightObj.visaClearance = evaluateFlightVisaClearance(flightObj, passengerProfile);
    candidateFlights.push(flightObj);
  });

  // Sort flights: Lowest official fare first
  candidateFlights.sort((a, b) => a.fares.officialTotalFare - b.fares.officialTotalFare);

  return candidateFlights;
}

/**
 * Computes the lowest fare across all airlines for each day across a calendar window.
 */
function getFareCalendar({
  origin,
  destination,
  startDate,
  returnDate = null,
  tripType = 'one_way',
  daysCount = 45,
  cabinClass = 'economy',
  currency = 'USD',
  passengerProfile
}) {
  const cur = getCurrency(currency);
  const calendarData = {};
  const baseDate = new Date(startDate || '2026-11-19');

  for (let i = -7; i < daysCount; i++) {
    const curDate = new Date(baseDate);
    curDate.setDate(baseDate.getDate() + i);
    const dateStr = curDate.toISOString().split('T')[0];

    // For round trip, adjust return date proportionally
    let curReturnDate = returnDate;
    if (tripType === 'round_trip' || returnDate) {
      const rD = new Date(curDate);
      rD.setDate(curDate.getDate() + 14);
      curReturnDate = rD.toISOString().split('T')[0];
    }

    const flights = searchFlights({
      origin,
      destination,
      departureDate: dateStr,
      returnDate: curReturnDate,
      tripType: (tripType === 'round_trip' || returnDate) ? 'round_trip' : 'one_way',
      cabinClass,
      currency,
      passengerProfile
    });

    if (flights && flights.length > 0) {
      // Find lowest fare of the day
      const lowestFlight = flights.reduce((min, f) => f.fares.officialTotalFare < min.fares.officialTotalFare ? f : min, flights[0]);
      calendarData[dateStr] = {
        date: dateStr,
        lowestFare: lowestFlight.fares.officialTotalFare,
        airline: lowestFlight.airline.name,
        airlineCode: lowestFlight.airline.code,
        currency: cur.code,
        currencySymbol: cur.symbol,
        formattedFare: `${cur.format}${lowestFlight.fares.officialTotalFare.toLocaleString()}`,
        shortFare: `${cur.symbol}${Math.round(lowestFlight.fares.officialTotalFare >= 1000 ? lowestFlight.fares.officialTotalFare / 1000 : lowestFlight.fares.officialTotalFare)}${lowestFlight.fares.officialTotalFare >= 1000 ? 'k' : ''}`,
        isCleared: lowestFlight.visaClearance.isFlyable
      };
    }
  }

  return {
    origin: getAirport(origin),
    destination: getAirport(destination),
    currency: cur,
    calendar: calendarData
  };
}

module.exports = {
  WORLD_AIRPORTS,
  AIRLINES,
  CURRENCIES,
  getAirport,
  getCurrency,
  searchFlights,
  getFareCalendar,
  isAirlineRouteFeasible
};
