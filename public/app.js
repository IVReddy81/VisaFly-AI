/**
 * app.js
 * VisaFly AI Client Application.
 * Features:
 * - Searchable airport picker with instant live filter for Source & Destination
 * - Interactive visual calendar date picker (Flatpickr)
 * - Multi-currency conversion across 10 global currencies
 * - Authenticated real-world airline routing network
 * - Real-time Ollama deep regulatory audit & live Copilot AI chat
 */

// Application State
const state = {
  airports: [],
  visas: [],
  selectedVisas: new Set(['MEX_FM3']),
  currentFlights: [],
  activeFilter: 'all',
  hideBlocked: false,
  sortBy: 'recommended',
  currentAuditFlight: null,
  ollamaConnected: false,
  activeModel: 'qwen2.5:7b',
  chatHistory: [],
  tripType: 'one_way',
  flatpickrInstance: null,
  returnFlatpickrInstance: null,
  fareCalendar: {}
};

// DOM Elements
const elements = {
  ollamaStatusBadge: document.getElementById('ollamaStatusBadge'),
  ollamaModelName: document.getElementById('ollamaModelName'),
  footerModel: document.getElementById('footerModel'),
  passengerNationality: document.getElementById('passengerNationality'),
  visasContainer: document.getElementById('visasContainer'),
  activeVisasCount: document.getElementById('activeVisasCount'),

  // Trip Type Elements
  tripTypeOneWayBtn: document.getElementById('tripTypeOneWayBtn'),
  tripTypeRoundTripBtn: document.getElementById('tripTypeRoundTripBtn'),
  tripTypeBadge: document.getElementById('tripTypeBadge'),
  tripTypeInput: document.getElementById('tripTypeInput'),
  searchParamsGrid: document.getElementById('searchParamsGrid'),
  departureDateCol: document.getElementById('departureDateCol'),
  returnDateCol: document.getElementById('returnDateCol'),
  cabinClassCol: document.getElementById('cabinClassCol'),
  currencyCol: document.getElementById('currencyCol'),
  searchSubmitCol: document.getElementById('searchSubmitCol'),

  // Airport Searchable Selectors
  originTrigger: document.getElementById('originTrigger'),
  originDropdown: document.getElementById('originDropdown'),
  originSearchInput: document.getElementById('originSearchInput'),
  originList: document.getElementById('originList'),
  originCode: document.getElementById('originCode'),
  originCity: document.getElementById('originCity'),
  originFlag: document.getElementById('originFlag'),
  originInput: document.getElementById('originInput'),

  destTrigger: document.getElementById('destTrigger'),
  destDropdown: document.getElementById('destDropdown'),
  destSearchInput: document.getElementById('destSearchInput'),
  destList: document.getElementById('destList'),
  destCode: document.getElementById('destCode'),
  destCity: document.getElementById('destCity'),
  destFlag: document.getElementById('destFlag'),
  destinationInput: document.getElementById('destinationInput'),

  swapAirportsBtn: document.getElementById('swapAirportsBtn'),

  // Trip Options
  departureDateInput: document.getElementById('departureDateInput'),
  returnDateInput: document.getElementById('returnDateInput'),
  cabinClassInput: document.getElementById('cabinClassInput'),
  currencyInput: document.getElementById('currencyInput'),
  flightSearchForm: document.getElementById('flightSearchForm'),
  searchSubmitBtn: document.getElementById('searchSubmitBtn'),
  onlyClearedToggle: document.getElementById('onlyClearedToggle'),
  sortOption: document.getElementById('sortOption'),

  // Results & Lowest Fare Trend
  fareTrendStrip: document.getElementById('fareTrendStrip'),
  flightsContainer: document.getElementById('flightsContainer'),
  resultsCountBadge: document.getElementById('resultsCountBadge'),
  searchRouteMeta: document.getElementById('searchRouteMeta'),
  loadingIndicator: document.getElementById('loadingIndicator'),
  filterTabs: document.querySelectorAll('.filter-tab-btn'),
  quickRouteBtns: document.querySelectorAll('.quick-route-btn'),
  
  // Copilot Modal
  copilotModal: document.getElementById('copilotModal'),
  openCopilotBtn: document.getElementById('openCopilotBtn'),
  closeCopilotBtn: document.getElementById('closeCopilotBtn'),
  chatForm: document.getElementById('chatForm'),
  chatInput: document.getElementById('chatInput'),
  chatMessages: document.getElementById('chatMessages'),
  quickCopilotPrompts: document.querySelectorAll('.quick-copilot-prompt'),

  // Audit Modal
  auditModal: document.getElementById('auditModal'),
  auditModalTitle: document.getElementById('auditModalTitle'),
  auditModalSubtitle: document.getElementById('auditModalSubtitle'),
  auditModalBody: document.getElementById('auditModalBody'),
  closeAuditModalBtn: document.getElementById('closeAuditModalBtn'),
  closeAuditModalBtnBottom: document.getElementById('closeAuditModalBtnBottom')
};

// Initialize Application
async function init() {
  initCalendar();
  setupEventListeners();
  await loadStatus();
  await loadAirports();
  renderVisas();
  executeSearch();
  if (window.lucide) lucide.createIcons();
}

// Visual Interactive Calendar using Flatpickr with Lowest Fare integration
function initCalendar() {
  if (window.flatpickr) {
    state.flatpickrInstance = flatpickr('#departureDateInput', {
      theme: 'dark',
      defaultDate: '2027-01-29',
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'D, M j, Y',
      minDate: 'today',
      disableMobile: true,
      onDayCreate: function(dObj, dStr, fp, dayElem) {
        const d = dayElem.dateObj;
        const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const fareInfo = state.fareCalendar[dateStr];
        if (fareInfo) {
          const tag = document.createElement('span');
          tag.className = 'day-price-tag';
          tag.textContent = fareInfo.shortFare;
          dayElem.appendChild(tag);
        }
      },
      onOpen: async function() {
        await loadFareCalendar();
        if (state.flatpickrInstance) state.flatpickrInstance.redraw();
      },
      onMonthChange: async function() {
        await loadFareCalendar();
        if (state.flatpickrInstance) state.flatpickrInstance.redraw();
      },
      onChange: function(selectedDates, dateStr) {
        if (state.returnFlatpickrInstance) {
          state.returnFlatpickrInstance.set('minDate', dateStr);
        }
        executeSearch();
      }
    });

    state.returnFlatpickrInstance = flatpickr('#returnDateInput', {
      theme: 'dark',
      defaultDate: '2027-02-12',
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'D, M j, Y',
      minDate: 'today',
      disableMobile: true,
      onDayCreate: function(dObj, dStr, fp, dayElem) {
        const d = dayElem.dateObj;
        const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const fareInfo = state.fareCalendar[dateStr];
        if (fareInfo) {
          const tag = document.createElement('span');
          tag.className = 'day-price-tag';
          tag.textContent = fareInfo.shortFare;
          dayElem.appendChild(tag);
        }
      },
      onOpen: async function() {
        await loadFareCalendar();
        if (state.returnFlatpickrInstance) state.returnFlatpickrInstance.redraw();
      },
      onMonthChange: async function() {
        await loadFareCalendar();
        if (state.returnFlatpickrInstance) state.returnFlatpickrInstance.redraw();
      },
      onChange: function() {
        executeSearch();
      }
    });
  } else {
    elements.departureDateInput.value = '2027-01-29';
    if (elements.returnDateInput) elements.returnDateInput.value = '2027-02-12';
  }
}

async function loadFareCalendar() {
  const origin = elements.originInput.value;
  const destination = elements.destinationInput.value;
  const startDate = elements.departureDateInput.value || '2027-01-29';
  const returnDate = state.tripType === 'round_trip' ? (elements.returnDateInput.value || '2027-02-12') : null;
  const tripType = state.tripType;
  const cabinClass = elements.cabinClassInput ? elements.cabinClassInput.value : 'economy';
  const currency = elements.currencyInput ? elements.currencyInput.value : 'MXN';
  const passportCountry = elements.passengerNationality.value;
  const heldVisas = Array.from(state.selectedVisas);

  if (!origin || !destination || origin === destination) return;

  try {
    const res = await fetch('/api/fare-calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        startDate,
        returnDate,
        tripType,
        daysCount: 45,
        cabinClass,
        currency,
        passengerProfile: { passportCountry, heldVisas }
      })
    });

    const data = await res.json();
    if (data && data.calendar) {
      state.fareCalendar = data.calendar;
      renderFareTrendStrip();
      if (state.flatpickrInstance) state.flatpickrInstance.redraw();
      if (state.returnFlatpickrInstance) state.returnFlatpickrInstance.redraw();
    }
  } catch (err) {
    console.error('Failed to load fare calendar:', err);
  }
}

function renderFareTrendStrip() {
  const strip = elements.fareTrendStrip;
  if (!strip) return;
  strip.innerHTML = '';

  const selectedDate = elements.departureDateInput.value || '2026-12-10';
  const baseD = new Date(selectedDate);

  // Generate 7-10 consecutive dates centered around selected date
  const datesToShow = [];
  for (let i = -3; i <= 5; i++) {
    const d = new Date(baseD);
    d.setDate(baseD.getDate() + i);
    datesToShow.push(d.toISOString().split('T')[0]);
  }

  // Find lowest price among these dates
  let minFare = Infinity;
  datesToShow.forEach(dt => {
    const info = state.fareCalendar[dt];
    if (info && info.lowestFare < minFare) minFare = info.lowestFare;
  });

  datesToShow.forEach(dt => {
    const info = state.fareCalendar[dt];
    if (!info) return;

    const isSelected = (dt === selectedDate);
    const isLowest = (info.lowestFare === minFare);

    const dObj = new Date(dt + 'T12:00:00Z');
    const dayName = dObj.toLocaleDateString('en-US', { weekday: 'short' });
    const monthDay = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const card = document.createElement('div');
    card.className = `fare-trend-card p-2.5 rounded-xl border cursor-pointer select-none flex flex-col justify-between text-center transition ${
      isSelected
        ? 'active bg-indigo-900/40 border-indigo-500 shadow-md shadow-indigo-600/30'
        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
    }`;

    card.innerHTML = `
      <div class="text-[11px] font-semibold text-slate-300">${dayName}, ${monthDay}</div>
      <div class="my-1">
        <span class="text-xs font-black text-white font-mono">${info.formattedFare}</span>
      </div>
      <div class="text-[10px] flex items-center justify-center space-x-1">
        ${isLowest ? '<span class="bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.2 rounded border border-emerald-500/40 text-[9px]">🌟 CHEAPEST</span>' : `<span class="text-slate-400 font-medium truncate">${info.airline}</span>`}
      </div>
    `;

    card.addEventListener('click', () => {
      if (state.flatpickrInstance) {
        state.flatpickrInstance.setDate(dt, true);
      } else {
        elements.departureDateInput.value = dt;
        executeSearch();
      }
    });

    strip.appendChild(card);
  });
}

async function loadStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();
    state.visas = data.supportedVisas || [];
    if (data.ollama && data.ollama.connected) {
      state.ollamaConnected = true;
      state.activeModel = data.ollama.activeModel;
      elements.ollamaModelName.textContent = data.ollama.activeModel;
      elements.footerModel.textContent = data.ollama.activeModel;
      elements.ollamaStatusBadge.classList.add('border-emerald-500/50');
    } else {
      elements.ollamaModelName.textContent = 'Offline (Fallback Mode)';
      elements.ollamaModelName.classList.remove('text-emerald-400');
      elements.ollamaModelName.classList.add('text-amber-400');
    }
  } catch (err) {
    console.error('Failed to load status:', err);
    elements.ollamaModelName.textContent = 'Rule Mode';
  }
}

async function loadAirports() {
  try {
    const res = await fetch('/api/airports');
    state.airports = await res.json();
    setupAirportPickers();
    // Set default initial selection: MEX ➔ BLR
    setAirport('origin', 'MEX');
    setAirport('dest', 'BLR');
  } catch (err) {
    console.error('Failed to load airports:', err);
  }
}

// Setup Searchable Dropdowns for Source & Destination
function setupAirportPickers() {
  renderAirportList('origin', '');
  renderAirportList('dest', '');

  // Toggle Dropdown on click
  elements.originTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = elements.originDropdown.classList.contains('hidden');
    closeAllDropdowns();
    if (isHidden) {
      elements.originDropdown.classList.remove('hidden');
      elements.originSearchInput.value = '';
      renderAirportList('origin', '');
      elements.originSearchInput.focus();
    }
  });

  elements.destTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = elements.destDropdown.classList.contains('hidden');
    closeAllDropdowns();
    if (isHidden) {
      elements.destDropdown.classList.remove('hidden');
      elements.destSearchInput.value = '';
      renderAirportList('dest', '');
      elements.destSearchInput.focus();
    }
  });

  // Filter on typing
  elements.originSearchInput.addEventListener('input', (e) => {
    renderAirportList('origin', e.target.value.trim());
  });

  elements.destSearchInput.addEventListener('input', (e) => {
    renderAirportList('dest', e.target.value.trim());
  });

  // Prevent click inside dropdown from closing it
  elements.originDropdown.addEventListener('click', (e) => e.stopPropagation());
  elements.destDropdown.addEventListener('click', (e) => e.stopPropagation());

  // Close when clicking outside
  document.addEventListener('click', closeAllDropdowns);

  // Swap Button
  elements.swapAirportsBtn.addEventListener('click', () => {
    const currentOrigin = elements.originInput.value;
    const currentDest = elements.destinationInput.value;
    setAirport('origin', currentDest);
    setAirport('dest', currentOrigin);
    executeSearch();
  });
}

function closeAllDropdowns() {
  elements.originDropdown.classList.add('hidden');
  elements.destDropdown.classList.add('hidden');
}

function renderAirportList(type, query = '') {
  const container = type === 'origin' ? elements.originList : elements.destList;
  container.innerHTML = '';

  const q = query.toLowerCase();
  const filtered = state.airports.filter(a =>
    a.code.toLowerCase().includes(q) ||
    a.city.toLowerCase().includes(q) ||
    a.country.toLowerCase().includes(q) ||
    a.name.toLowerCase().includes(q) ||
    (a.region && a.region.toLowerCase().includes(q))
  );

  if (filtered.length === 0) {
    container.innerHTML = `<div class="p-3 text-center text-slate-500 text-xs">No matching airports found</div>`;
    return;
  }

  filtered.forEach(airport => {
    const item = document.createElement('div');
    item.className = 'airport-item p-2 rounded-lg cursor-pointer flex items-center justify-between border border-transparent hover:border-slate-700';
    item.innerHTML = `
      <div class="flex items-center space-x-2.5 overflow-hidden">
        <span class="text-base">${airport.flag}</span>
        <span class="font-bold text-white font-mono bg-slate-800 px-1.5 py-0.5 rounded text-[11px]">${airport.code}</span>
        <div class="truncate">
          <div class="font-semibold text-slate-200 text-xs truncate">${airport.city}, ${airport.country}</div>
          <div class="text-[10px] text-slate-400 truncate">${airport.name}</div>
        </div>
      </div>
      <span class="text-[10px] text-slate-500 bg-slate-950 px-2 py-0.5 rounded whitespace-nowrap ml-2">${airport.region || ''}</span>
    `;

    item.addEventListener('click', () => {
      setAirport(type, airport.code);
      closeAllDropdowns();
      executeSearch();
    });

    container.appendChild(item);
  });
}

function setAirport(type, code) {
  const airport = state.airports.find(a => a.code === code) || {
    code,
    city: code,
    name: `${code} Airport`,
    country: '',
    flag: '✈️'
  };

  if (type === 'origin') {
    elements.originInput.value = airport.code;
    elements.originCode.textContent = airport.code;
    elements.originCity.textContent = `${airport.city} (${airport.name})`;
    elements.originFlag.textContent = airport.flag;
  } else {
    elements.destinationInput.value = airport.code;
    elements.destCode.textContent = airport.code;
    elements.destCity.textContent = `${airport.city} (${airport.name})`;
    elements.destFlag.textContent = airport.flag;
  }
}

function renderVisas() {
  const container = elements.visasContainer;
  container.innerHTML = '';

  state.visas.forEach(visa => {
    const isSelected = state.selectedVisas.has(visa.id);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
      isSelected
        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500 hover:bg-slate-900'
    }`;
    pill.innerHTML = `
      <span>${visa.flag}</span>
      <span>${visa.name}</span>
      ${isSelected ? '<span class="ml-1 text-[10px] bg-indigo-700 px-1 rounded">✓</span>' : ''}
    `;

    pill.addEventListener('click', () => {
      if (state.selectedVisas.has(visa.id)) {
        state.selectedVisas.delete(visa.id);
      } else {
        state.selectedVisas.add(visa.id);
      }
      renderVisas();
      updateVisasCountBadge();
      executeSearch();
    });

    container.appendChild(pill);
  });

  updateVisasCountBadge();
}

function updateVisasCountBadge() {
  const count = state.selectedVisas.size;
  elements.activeVisasCount.textContent = `${count} Visa${count === 1 ? '' : 's'} Selected`;
}

function setupEventListeners() {
  // Trip Type Toggles
  if (elements.tripTypeOneWayBtn && elements.tripTypeRoundTripBtn) {
    elements.tripTypeOneWayBtn.addEventListener('click', () => {
      setTripType('one_way');
    });
    elements.tripTypeRoundTripBtn.addEventListener('click', () => {
      setTripType('round_trip');
    });
  }

  // Flight search form submit
  elements.flightSearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    executeSearch();
  });

  // Nationality selector changes
  elements.passengerNationality.addEventListener('change', () => {
    executeSearch();
  });

  // Currency selector changes
  if (elements.currencyInput) {
    elements.currencyInput.addEventListener('change', () => {
      executeSearch();
    });
  }

  // Cabin Class changes
  if (elements.cabinClassInput) {
    elements.cabinClassInput.addEventListener('change', () => {
      executeSearch();
    });
  }

  // Safety toggle: only cleared
  elements.onlyClearedToggle.addEventListener('change', (e) => {
    state.hideBlocked = e.target.checked;
    renderFlights();
  });

  // Sort dropdown
  elements.sortOption.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    sortAndRenderFlights();
  });

  // Filter tabs
  elements.filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeFilter = tab.getAttribute('data-filter');
      renderFlights();
    });
  });

  // Quick route buttons
  elements.quickRouteBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const from = btn.getAttribute('data-from');
      const to = btn.getAttribute('data-to');
      if (from && to) {
        setAirport('origin', from);
        setAirport('dest', to);
        executeSearch();
      }
    });
  });

  // Copilot Modal handlers
  elements.openCopilotBtn.addEventListener('click', () => {
    elements.copilotModal.classList.remove('hidden');
    elements.chatInput.focus();
    if (window.lucide) lucide.createIcons();
  });
  elements.closeCopilotBtn.addEventListener('click', () => {
    elements.copilotModal.classList.add('hidden');
  });

  // Copilot Chat Form
  elements.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = elements.chatInput.value.trim();
    if (query) {
      sendChatMessage(query);
      elements.chatInput.value = '';
    }
  });

  // Quick prompts in Copilot
  elements.quickCopilotPrompts.forEach(p => {
    p.addEventListener('click', () => {
      const text = p.textContent.trim();
      elements.chatInput.value = text;
      sendChatMessage(text);
    });
  });

  // Audit Modal handlers
  elements.closeAuditModalBtn.addEventListener('click', () => elements.auditModal.classList.add('hidden'));
  elements.closeAuditModalBtnBottom.addEventListener('click', () => elements.auditModal.classList.add('hidden'));

  const printBtn = document.getElementById('printAuditBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      const modalContent = elements.auditModalBody.innerHTML;
      const printWin = window.open('', '', 'width=800,height=700');
      printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>VisaFly AI - Official Regulatory Travel Dossier</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; color: #1e293b; line-height: 1.6; }
            h2 { color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
            h3, h4 { color: #334155; margin-top: 16px; }
            .badge { background: #e0e7ff; color: #4338ca; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; }
            .footer { margin-top: 40px; font-size: 11px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 12px; }
          </style>
        </head>
        <body>
          <h2>✈️ VisaFly AI - International Transit & Regulatory Travel Dossier</h2>
          <p><strong>Passenger Passport:</strong> ${elements.passengerNationality.value} | <strong>Held Visas:</strong> ${Array.from(state.selectedVisas).join(', ') || 'None'}</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;">
          ${modalContent}
          <div class="footer">
            Generated locally by VisaFly AI using Ollama (qwen2.5:7b). Always carry physical passports and original visa documentation for verification at the airline check-in counter.
          </div>
          <script>window.print();</script>
        </body>
        </html>
      `);
      printWin.document.close();
    });
  }
}

function setTripType(type) {
  state.tripType = type;
  if (elements.tripTypeInput) elements.tripTypeInput.value = type;

  if (type === 'round_trip') {
    elements.tripTypeRoundTripBtn.classList.add('active', 'bg-indigo-600', 'text-white');
    elements.tripTypeRoundTripBtn.classList.remove('text-slate-400');
    elements.tripTypeOneWayBtn.classList.remove('active', 'bg-indigo-600', 'text-white');
    elements.tripTypeOneWayBtn.classList.add('text-slate-400');

    elements.tripTypeBadge.textContent = '🔄 Round-Trip Search (Outbound + Inbound)';
    elements.tripTypeBadge.className = 'text-[11px] font-medium px-2.5 py-1 rounded-md bg-teal-950/40 border border-teal-800/40 text-teal-300';

    if (elements.returnDateCol) elements.returnDateCol.classList.remove('hidden');
    if (elements.departureDateCol) elements.departureDateCol.className = 'lg:col-span-3 relative';
    if (elements.cabinClassCol) elements.cabinClassCol.className = 'lg:col-span-2';
    if (elements.currencyCol) elements.currencyCol.className = 'lg:col-span-2';
    if (elements.searchSubmitCol) elements.searchSubmitCol.className = 'lg:col-span-2 flex items-end';

    const depDateStr = elements.departureDateInput.value;
    if (depDateStr && state.returnFlatpickrInstance) {
      state.returnFlatpickrInstance.set('minDate', depDateStr);
    }
  } else {
    elements.tripTypeOneWayBtn.classList.add('active', 'bg-indigo-600', 'text-white');
    elements.tripTypeOneWayBtn.classList.remove('text-slate-400');
    elements.tripTypeRoundTripBtn.classList.remove('active', 'bg-indigo-600', 'text-white');
    elements.tripTypeRoundTripBtn.classList.add('text-slate-400');

    elements.tripTypeBadge.textContent = 'One-Way Flight Search';
    elements.tripTypeBadge.className = 'text-[11px] font-medium px-2.5 py-1 rounded-md bg-indigo-950/40 border border-indigo-800/40 text-indigo-300';

    if (elements.returnDateCol) elements.returnDateCol.classList.add('hidden');
    if (elements.departureDateCol) elements.departureDateCol.className = 'lg:col-span-3 relative';
    if (elements.cabinClassCol) elements.cabinClassCol.className = 'lg:col-span-3';
    if (elements.currencyCol) elements.currencyCol.className = 'lg:col-span-3';
    if (elements.searchSubmitCol) elements.searchSubmitCol.className = 'lg:col-span-3 flex items-end';
  }

  loadFareCalendar();
  executeSearch();
}

async function executeSearch() {
  const origin = elements.originInput.value;
  const destination = elements.destinationInput.value;
  const departureDate = elements.departureDateInput.value || '2027-01-29';
  const returnDate = state.tripType === 'round_trip' ? (elements.returnDateInput.value || '2027-02-12') : null;
  const tripType = state.tripType;
  const cabinClass = elements.cabinClassInput.value;
  const currency = elements.currencyInput ? elements.currencyInput.value : 'MXN';
  const passportCountry = elements.passengerNationality.value;
  const heldVisas = Array.from(state.selectedVisas);

  if (origin === destination) {
    alert('Departure and Destination locations cannot be identical.');
    return;
  }

  // Show loading
  elements.loadingIndicator.classList.remove('hidden');
  elements.flightsContainer.innerHTML = '';
  elements.resultsCountBadge.textContent = 'Searching...';

  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        departureDate,
        returnDate,
        tripType,
        cabinClass,
        currency,
        passengerProfile: {
          passportCountry,
          heldVisas
        }
      })
    });

    const data = await res.json();
    state.currentFlights = data.flights || [];
    state.lastSearchParams = { origin, destination, departureDate, returnDate, tripType, cabinClass, currency };
    
    const tripNote = tripType === 'round_trip' ? ` • Round-Trip (${departureDate} ➔ ${returnDate})` : ` • Date: ${departureDate}`;
    elements.searchRouteMeta.textContent = `${data.meta.origin.city} (${data.meta.origin.code}) ➔ ${data.meta.destination.city} (${data.meta.destination.code})${tripNote} • Passport: ${passportCountry} • ${data.meta.clearedCount} of ${data.meta.totalFound} flights visa-cleared`;

    sortAndRenderFlights();
    loadFareCalendar();

    // Kick off live fare scrape in background — updates badges when done
    fetchLiveFares({ origin, destination, departureDate, returnDate, tripType, cabinClass, currency });
  } catch (err) {
    console.error('Search failed:', err);
    elements.flightsContainer.innerHTML = `
      <div class="p-6 bg-red-950/30 border border-red-800 rounded-xl text-center text-red-300 text-sm">
        Failed to fetch flights. Please ensure the local server is running.
      </div>
    `;
  } finally {
    elements.loadingIndicator.classList.add('hidden');
  }
}

// ── Live Fare Scraper ──────────────────────────────────────────────────────────
// Called after initial estimated results render. Hits /api/live-fares which runs
// headless Edge to fetch real prices from KLM, Emirates, Qatar portals.
// When done, overlays the real price on each matching flight card.
async function fetchLiveFares({ origin, destination, departureDate, returnDate, tripType, cabinClass, currency }) {
  // Show "Fetching live fares..." status indicator
  const liveBar = document.getElementById('liveFareBar');
  if (liveBar) {
    liveBar.innerHTML = `<span class="animate-pulse text-amber-400">⚡ Fetching live fares from official airline portals…</span>`;
    liveBar.classList.remove('hidden');
  }

  try {
    const res = await fetch('/api/live-fares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin, destination, departureDate, returnDate, tripType, cabinClass, currency })
    });
    const data = await res.json();

    if (!data.success || data.successCount === 0) {
      if (liveBar) liveBar.innerHTML = `<span class="text-slate-500 text-xs">⚠️ Airline sites could not be scraped — showing estimated fares. <a href="#" class="text-indigo-400 underline" onclick="retryLiveFares(event)">Retry</a></span>`;
      return;
    }

    // Update fare badges on rendered flight cards
    let updatedCount = 0;
    for (const [airlineCode, fareData] of Object.entries(data.liveFares)) {
      if (!fareData.success || !fareData.lowestFareUSD) continue;

      // Find all cards for this airline
      const cards = document.querySelectorAll(`[data-airline-code="${airlineCode}"]`);
      cards.forEach(card => {
        const priceEl = card.querySelector('.live-fare-amount');
        const badgeEl = card.querySelector('.fare-source-badge');
        const cur = state.selectedCurrency || { rate: 1, format: '$', code: 'USD' };
        const convertedFare = Math.round(fareData.lowestFareUSD * cur.rate);

        if (priceEl) {
          priceEl.textContent = `${cur.format}${convertedFare.toLocaleString()}`;
          priceEl.classList.add('text-emerald-300');
          updatedCount++;
        }
        if (badgeEl) {
          const cacheNote = fareData.fromCache ? ' (cached)' : '';
          badgeEl.innerHTML = `<span class="inline-flex items-center space-x-1 bg-emerald-900/50 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">🟢 LIVE${cacheNote}</span>`;
        }
      });
    }

    if (liveBar) {
      const cacheNote = data.fromCache ? ' (from 45-min cache)' : '';
      liveBar.innerHTML = `<span class="text-emerald-400 text-xs">🟢 Live fares loaded from ${data.successCount} airline portal(s)${cacheNote} — ${updatedCount} flight cards updated</span>`;
      setTimeout(() => liveBar.classList.add('hidden'), 6000);
    }
  } catch (err) {
    console.warn('Live fare fetch error:', err.message);
    if (liveBar) liveBar.innerHTML = `<span class="text-slate-500 text-xs">Could not fetch live fares: ${err.message}</span>`;
  }
}

function retryLiveFares(e) {
  e.preventDefault();
  if (state.lastSearchParams) fetchLiveFares(state.lastSearchParams);
}
// ──────────────────────────────────────────────────────────────────────────────

function sortAndRenderFlights() {
  const flights = [...state.currentFlights];

  if (state.sortBy === 'cheapest') {
    flights.sort((a, b) => a.fares.officialTotalFare - b.fares.officialTotalFare);
  } else if (state.sortBy === 'fastest') {
    flights.sort((a, b) => a.durationMinutes - b.durationMinutes);
  } else {
    // Best balance: Cleared first, then lowest fare
    const statusWeight = { 'CLEARED': 1, 'EXEMPTION_APPLIED': 2, 'TRANSIT_VISA_REQUIRED': 3, 'BLOCKED': 4 };
    flights.sort((a, b) => {
      const diff = (statusWeight[a.visaClearance.status] || 5) - (statusWeight[b.visaClearance.status] || 5);
      if (diff !== 0) return diff;
      return a.fares.officialTotalFare - b.fares.officialTotalFare;
    });
  }

  state.currentFlights = flights;
  renderFlights();
}

function renderFlights() {
  const container = elements.flightsContainer;
  container.innerHTML = '';

  const total = state.currentFlights.length;
  const clearedCount = state.currentFlights.filter(f => f.visaClearance.status === 'CLEARED').length;
  const exemptCount = state.currentFlights.filter(f => f.visaClearance.status === 'EXEMPTION_APPLIED').length;
  const warningCount = state.currentFlights.filter(f => f.visaClearance.status === 'TRANSIT_VISA_REQUIRED' || f.visaClearance.status === 'BLOCKED').length;

  // Update tab labels with real-time counts
  elements.filterTabs.forEach(tab => {
    const filter = tab.getAttribute('data-filter');
    if (filter === 'all') tab.textContent = `All Routes (${total})`;
    if (filter === 'cleared') tab.textContent = `✅ Visa Cleared (${clearedCount + exemptCount})`;
    if (filter === 'exempt') tab.textContent = `🔹 Exemptions (${exemptCount})`;
    if (filter === 'warning') tab.textContent = `⚠️ Visa Needed (${warningCount})`;
  });

  let filtered = state.currentFlights;

  // Tab filtering
  if (state.activeFilter === 'cleared') {
    filtered = filtered.filter(f => f.visaClearance.status === 'CLEARED' || f.visaClearance.status === 'EXEMPTION_APPLIED');
  } else if (state.activeFilter === 'exempt') {
    filtered = filtered.filter(f => f.visaClearance.status === 'EXEMPTION_APPLIED');
  } else if (state.activeFilter === 'warning') {
    filtered = filtered.filter(f => f.visaClearance.status === 'TRANSIT_VISA_REQUIRED' || f.visaClearance.status === 'BLOCKED');
  }

  // Hide blocked toggle (only active when not on 'all' tab)
  if (state.hideBlocked && state.activeFilter !== 'all') {
    filtered = filtered.filter(f => f.visaClearance.isFlyable);
  }

  elements.resultsCountBadge.textContent = `${filtered.length} of ${total} available`;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="p-12 text-center bg-slate-900/60 rounded-2xl border border-slate-800 space-y-3">
        <i data-lucide="shield-alert" class="w-10 h-10 text-amber-400 mx-auto"></i>
        <h4 class="text-white font-semibold text-base">No flights match the current visa filter</h4>
        <p class="text-xs text-slate-400 max-w-md mx-auto">
          All flights on this route may require an additional transit visa or exemption. Try adding your held visas (e.g. US B1/B2, Schengen, FM3) or unchecking the safety filter.
        </p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  filtered.forEach(flight => {
    const card = document.createElement('div');
    card.className = 'flight-card bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg hover:border-slate-700 transition';
    card.setAttribute('data-airline-code', flight.airline.code);
    card.setAttribute('data-flight-id', flight.id);

    // Status styling
    const badgeClass = `visa-badge-${flight.visaClearance.badgeType}`;
    let badgeIcon = 'check-circle';
    if (flight.visaClearance.badgeType === 'info') badgeIcon = 'award';
    if (flight.visaClearance.badgeType === 'warning') badgeIcon = 'alert-triangle';
    if (flight.visaClearance.badgeType === 'danger') badgeIcon = 'x-circle';

    // Transit badge text
    const transitText = flight.stops === 0
      ? '<span class="text-emerald-400 font-semibold">Nonstop Direct</span>'
      : `<span class="text-slate-300 font-medium">1 Stop via <strong class="text-indigo-300">${flight.transitHubs[0]}</strong> (${flight.layoverDuration})</span>`;

    const variantBadge = flight.variantLabel
      ? `<span class="text-[10px] text-indigo-300 bg-indigo-950/80 border border-indigo-700/60 px-2 py-0.5 rounded font-semibold">${flight.variantLabel}</span>`
      : '';

    card.innerHTML = `
      <!-- Top Row: Airline & Visa Status Ribbon -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800/80 gap-2">
        <div class="flex items-center space-x-3">
          <div class="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs text-white shadow" style="background-color: ${flight.airline.color};">
            ${flight.airline.code}
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-bold text-white text-sm">${flight.airline.name}</span>
              <span class="text-slate-400 text-xs font-mono">• ${flight.flightNumber}</span>
              <span class="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">${flight.aircraft}</span>
              ${variantBadge}
            </div>
            <p class="text-[11px] text-slate-400">${flight.airline.alliance} • Single-Ticket Guaranteed Connection • ${flight.tripLabel || (flight.tripType === 'round_trip' ? 'Round Trip' : 'One-Way')}</p>
          </div>
        </div>

        <!-- Visa Clearance Badge -->
        <div class="flex items-center space-x-2">
          <div class="px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 ${badgeClass} shadow-sm">
            <i data-lucide="${badgeIcon}" class="w-4 h-4"></i>
            <span>${flight.visaClearance.badgeLabel}</span>
          </div>
        </div>
      </div>

      <!-- Middle Row: Route Timeline & Pricing Breakdown -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <!-- Schedule Timeline Column (Outbound + Optional Return) -->
        <div class="lg:col-span-8 space-y-3">
          <!-- Outbound Flight Segment -->
          <div class="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-2">
            <div class="flex items-center justify-between text-xs font-semibold text-slate-300 pb-1 border-b border-slate-800/60">
              <span class="flex items-center text-indigo-400 font-bold">
                <i data-lucide="plane-takeoff" class="w-3.5 h-3.5 mr-1.5"></i>
                🛫 Outbound Leg • ${flight.departureDate}
              </span>
              <span class="text-[11px] font-mono text-slate-400">${flight.flightNumber} • ${flight.durationText}</span>
            </div>
            <div class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
              <!-- Origin -->
              <div class="text-center sm:text-left min-w-[95px]">
                <div class="text-lg font-black text-white font-mono">${flight.departureTime}</div>
                <div class="text-xs font-semibold text-slate-300">${flight.originAirport.city} (${flight.originAirport.code})</div>
                <div class="text-[10px] text-slate-400">${flight.originAirport.country}</div>
              </div>

              <!-- Duration Line -->
              <div class="flex-1 w-full px-2 text-center">
                <div class="text-[11px] text-slate-300 font-medium mb-1">${flight.durationText}</div>
                <div class="relative flex items-center justify-center">
                  <div class="w-full border-t border-slate-700"></div>
                  <div class="absolute bg-slate-900 px-2 flex items-center space-x-1">
                    <i data-lucide="plane" class="w-3.5 h-3.5 text-indigo-400 transform rotate-90"></i>
                  </div>
                </div>
                <div class="text-[10px] text-slate-400 mt-1">${transitText}</div>
              </div>

              <!-- Destination -->
              <div class="text-center sm:text-right min-w-[95px]">
                <div class="text-lg font-black text-white font-mono">${flight.arrivalTime}</div>
                <div class="text-xs font-semibold text-slate-300">${flight.destinationAirport.city} (${flight.destinationAirport.code})</div>
                <div class="text-[10px] text-slate-400">${flight.destinationAirport.country}</div>
              </div>
            </div>
          </div>

          <!-- Return Flight Segment (Rendered when Round-Trip) -->
          ${flight.returnLeg ? `
          <div class="p-3.5 rounded-xl bg-slate-950/80 border border-teal-900/30 space-y-2">
            <div class="flex items-center justify-between text-xs font-semibold text-slate-300 pb-1 border-b border-slate-800/60">
              <span class="flex items-center text-teal-400 font-bold">
                <i data-lucide="plane-landing" class="w-3.5 h-3.5 mr-1.5"></i>
                🛬 Return Leg • ${flight.returnLeg.departureDate}
              </span>
              <span class="text-[11px] font-mono text-slate-400">${flight.returnLeg.flightNumber} • ${flight.returnLeg.durationText}</span>
            </div>
            <div class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
              <!-- Return Origin -->
              <div class="text-center sm:text-left min-w-[95px]">
                <div class="text-lg font-black text-white font-mono">${flight.returnLeg.departureTime}</div>
                <div class="text-xs font-semibold text-slate-300">${flight.returnLeg.departureAirport.city} (${flight.returnLeg.departureAirport.code})</div>
                <div class="text-[10px] text-slate-400">${flight.returnLeg.departureAirport.country}</div>
              </div>

              <!-- Return Duration Line -->
              <div class="flex-1 w-full px-2 text-center">
                <div class="text-[11px] text-slate-300 font-medium mb-1">${flight.returnLeg.durationText}</div>
                <div class="relative flex items-center justify-center">
                  <div class="w-full border-t border-slate-700"></div>
                  <div class="absolute bg-slate-900 px-2 flex items-center space-x-1">
                    <i data-lucide="plane" class="w-3.5 h-3.5 text-teal-400 transform -rotate-90"></i>
                  </div>
                </div>
                <div class="text-[10px] text-slate-400 mt-1">1 Stop via <strong class="text-teal-300">${flight.returnLeg.transitHubs[0]}</strong> (${flight.returnLeg.layoverDuration})</div>
              </div>

              <!-- Return Destination -->
              <div class="text-center sm:text-right min-w-[95px]">
                <div class="text-lg font-black text-white font-mono">${flight.returnLeg.arrivalTime}</div>
                <div class="text-xs font-semibold text-slate-300">${flight.returnLeg.destinationAirport.city} (${flight.returnLeg.destinationAirport.code})</div>
                <div class="text-[10px] text-slate-400">${flight.returnLeg.destinationAirport.country}</div>
              </div>
            </div>
          </div>
          ` : ''}
        </div>

        <!-- Official Fare Box & CTA -->
        <div class="lg:col-span-4 bg-slate-950/90 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3.5 shadow-md">
          <div>
            <div class="flex items-baseline justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                ${flight.tripType === 'round_trip' ? 'Official Round-Trip Fare' : 'Official Direct Fare'}
              </span>
              <span class="fare-source-badge">
                <span class="inline-flex items-center space-x-1 bg-slate-800/80 border border-slate-600/40 text-slate-400 text-[10px] font-semibold px-2 py-0.5 rounded-full">⏳ Est.</span>
              </span>
            </div>
            <div class="flex items-baseline space-x-1.5 mt-1">
              <span class="live-fare-amount text-2xl font-black text-white">${flight.fares.currencyFormat || flight.fares.currencySymbol}${flight.fares.officialTotalFare.toLocaleString()}</span>
              <span class="text-xs text-slate-400 font-mono font-medium">${flight.fares.currency}</span>
            </div>
            <div class="text-[10px] text-slate-400 mt-0.5">
              Base: ${flight.fares.currencyFormat || flight.fares.currencySymbol}${flight.fares.officialBaseFare.toLocaleString()} + Taxes & TUA: ${flight.fares.currencyFormat || flight.fares.currencySymbol}${flight.fares.taxesAndFees.toLocaleString()}
            </div>
            <div class="text-[10px] text-emerald-400 flex items-center mt-1.5 font-medium">
              <i data-lucide="check" class="w-3 h-3 mr-1"></i> Saves ${flight.fares.currencyFormat || flight.fares.currencySymbol}${flight.fares.savingsOnOfficialSite.toLocaleString()} vs third-party OTA surcharges
            </div>
          </div>

          <!-- Booking Buttons -->
          <div class="flex items-center space-x-2">
            <a href="${flight.officialBookingUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold py-2.5 px-3 rounded-lg flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 transition" title="Search & Book directly on official ${flight.airline.name} portal">
              <span>Book on ${flight.airline.name}</span>
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
            </a>
            <a href="${flight.officialPortalDirect || flight.airline.officialUrl}" target="_blank" rel="noopener noreferrer" class="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center space-x-1.5 transition" title="Official Carrier Homepage">
              <span>Official Site</span>
              <i data-lucide="globe" class="w-3.5 h-3.5 text-emerald-400"></i>
            </a>
          </div>
        </div>
      </div>

      <!-- Bottom Row: Visa Clearance Findings & Ollama Deep Audit Trigger -->
      <div class="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-300 gap-3">
        <!-- Baggage & Transit Perks -->
        <div class="flex flex-wrap items-center gap-3 text-[11px]">
          <span class="flex items-center text-slate-300">
            <i data-lucide="luggage" class="w-3.5 h-3.5 text-indigo-400 mr-1"></i>
            ${flight.baggage.checked}
          </span>
          <span class="text-slate-500">•</span>
          <span class="text-slate-300">${flight.baggage.cabin}</span>
          <span class="text-slate-500">•</span>
          <span class="text-indigo-400">${flight.officialPerks[0]}</span>
        </div>

        <!-- Ollama Audit Button -->
        <button class="audit-btn flex items-center space-x-1.5 text-xs text-indigo-300 hover:text-white bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition" data-flight-id="${flight.id}">
          <i data-lucide="brain" class="w-3.5 h-3.5 text-indigo-400"></i>
          <span>Ollama AI Legal Audit</span>
        </button>
      </div>

      <!-- Assessment Summary Banner -->
      <div class="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/90 text-[11px] space-y-1.5">
        <div class="font-bold text-slate-200 flex items-center">
          <i data-lucide="info" class="w-3.5 h-3.5 text-indigo-400 mr-1.5"></i>
          <span>Route Immigration & Transit Assessment:</span>
        </div>
        ${flight.visaClearance.assessments.map(a => `
          <div class="text-slate-300 pl-5 relative before:content-['•'] before:absolute before:left-2 before:text-indigo-400">
            <strong>${a.step}:</strong> ${a.text}
          </div>
        `).join('')}
        ${flight.visaClearance.reasons.length > 0 ? `
          <div class="mt-2 p-2.5 rounded-lg bg-red-950/40 border border-red-800/60 text-red-300">
            <strong>⚠️ Immigration Restriction:</strong> ${flight.visaClearance.reasons.join(' ')}
          </div>
        ` : ''}
      </div>
    `;

    // Attach Ollama Audit Click Handler
    const auditBtn = card.querySelector('.audit-btn');
    auditBtn.addEventListener('click', () => runOllamaDeepAudit(flight));

    container.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

async function runOllamaDeepAudit(flight) {
  state.currentAuditFlight = flight;
  const modal = elements.auditModal;
  const title = elements.auditModalTitle;
  const subtitle = elements.auditModalSubtitle;
  const body = elements.auditModalBody;

  title.textContent = `Ollama Regulatory Audit: ${flight.airline.name} (${flight.flightNumber})`;
  subtitle.textContent = `${flight.originAirport.city} ➔ ${flight.transitHubs.length ? flight.transitHubs.join(' ➔ ') + ' ➔ ' : ''}${flight.destinationAirport.city} • Model: ${state.activeModel}`;
  
  body.innerHTML = `
    <div class="py-12 flex flex-col items-center justify-center space-y-3">
      <div class="w-8 h-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
      <p class="text-slate-300 text-xs font-medium">Querying local Ollama (${state.activeModel}) for immigration audit...</p>
      <p class="text-[11px] text-slate-500">Evaluating TWOV treaties, Annex IV transit lists, and official check-in directives...</p>
    </div>
  `;

  modal.classList.remove('hidden');

  try {
    const res = await fetch('/api/ollama/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flight,
        passengerProfile: {
          passportCountry: elements.passengerNationality.value,
          heldVisas: Array.from(state.selectedVisas)
        }
      })
    });

    const data = await res.json();
    
    // Format the response with markdown-like styling
    let formattedHtml = data.analysis
      .replace(/### (.*?)\n/g, '<h4 class="text-indigo-400 font-bold text-sm mt-3 mb-1">$1</h4>')
      .replace(/## (.*?)\n/g, '<h3 class="text-white font-bold text-base mt-4 mb-2">$1</h3>')
      .replace(/• (.*?)\n/g, '<li class="ml-4 list-disc text-slate-300 my-0.5">$1</li>')
      .replace(/\n\n/g, '<br><br>');

    body.innerHTML = `
      <div class="p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/40 text-indigo-300 flex items-center justify-between">
        <span class="font-medium">Evaluated by local Ollama (${data.model})</span>
        <span class="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30">Official Transit Engine</span>
      </div>
      <div class="prose prose-invert max-w-none text-slate-200 space-y-2">
        ${formattedHtml}
      </div>
    `;
  } catch (err) {
    console.error('Audit failed:', err);
    body.innerHTML = `
      <div class="p-4 bg-red-950/40 border border-red-800 rounded-xl text-red-300">
        Failed to get audit from Ollama: ${err.message}
      </div>
    `;
  }
}

async function sendChatMessage(query) {
  const messagesContainer = elements.chatMessages;

  // Add User Message
  const userMsgEl = document.createElement('div');
  userMsgEl.className = 'flex items-start justify-end space-x-2.5';
  userMsgEl.innerHTML = `
    <div class="bg-indigo-600 text-white p-3 rounded-2xl rounded-tr-none text-xs leading-relaxed max-w-[85%]">
      ${query}
    </div>
    <div class="w-7 h-7 rounded-lg bg-indigo-500/40 text-indigo-300 flex items-center justify-center flex-shrink-0 text-xs">
      👤
    </div>
  `;
  messagesContainer.appendChild(userMsgEl);

  state.chatHistory.push({ role: 'user', content: query });

  // Add Loading indicator for Assistant
  const loadingEl = document.createElement('div');
  loadingEl.className = 'flex items-start space-x-2.5';
  loadingEl.innerHTML = `
    <div class="w-7 h-7 rounded-lg bg-indigo-600/40 text-indigo-300 flex items-center justify-center flex-shrink-0 text-xs">
      🤖
    </div>
    <div class="bg-slate-800/90 text-slate-400 p-3 rounded-2xl rounded-tl-none border border-slate-700 text-xs leading-relaxed">
      <span class="inline-block animate-pulse">Consulting Ollama immigration knowledge base...</span>
    </div>
  `;
  messagesContainer.appendChild(loadingEl);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    const res = await fetch('/api/ollama/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: state.chatHistory,
        context: {
          passportCountry: elements.passengerNationality.value,
          heldVisas: Array.from(state.selectedVisas),
          origin: elements.originInput.value,
          destination: elements.destinationInput.value
        }
      })
    });

    const data = await res.json();
    loadingEl.remove();

    const assistantMsgEl = document.createElement('div');
    assistantMsgEl.className = 'flex items-start space-x-2.5';
    assistantMsgEl.innerHTML = `
      <div class="w-7 h-7 rounded-lg bg-indigo-600/40 text-indigo-300 flex items-center justify-center flex-shrink-0 text-xs">
        🤖
      </div>
      <div class="bg-slate-800/90 text-slate-200 p-3 rounded-2xl rounded-tl-none border border-slate-700 text-xs leading-relaxed max-w-[85%] space-y-1.5">
        ${data.message.replace(/\n/g, '<br>')}
      </div>
    `;
    messagesContainer.appendChild(assistantMsgEl);

    state.chatHistory.push({ role: 'assistant', content: data.message });
  } catch (err) {
    loadingEl.remove();
    const errorEl = document.createElement('div');
    errorEl.className = 'p-3 bg-red-950/40 border border-red-800 rounded-xl text-red-300 text-xs';
    errorEl.textContent = `Error reaching Ollama: ${err.message}`;
    messagesContainer.appendChild(errorEl);
  }

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Start App when DOM ready
document.addEventListener('DOMContentLoaded', init);
