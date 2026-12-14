/* ==========================================================================
   旅伴機票手帳 — Zero-Cost Pure-Frontend Taiwan Direct-Flight Comparison (v2)
   Supports TPE / TSA / RMQ / KHH multi-origin global direct-only routes
   Matches assets/styles.css & window.TravelArt (assets/illustrations.js)
   ========================================================================== */

(function () {
  'use strict';

  const FAVORITES_STORAGE_KEY = 'tw_flight_journal_favorites_v1';
  const MAX_COMPARE_COUNT = 3;
  const DEFAULT_PAGE_LIMIT = 18;
  const LOAD_MORE_STEP = 24;
  let DEFAULT_DEPART_DATE = '2027-01-15';
  let DEFAULT_RETURN_DATE = '2027-01-20';

  const ORIGIN_ORDER = ['TPE', 'TSA', 'RMQ', 'KHH'];
  const ORIGIN_SHORT_LABEL = {
    TPE: '桃',
    TSA: '松',
    RMQ: '中',
    KHH: '高'
  };
  const ORIGIN_PILL_LABEL = {
    ALL: '全台灣出發',
    TPE: '台北桃園 TPE',
    TSA: '台北松山 TSA',
    RMQ: '台中 RMQ',
    KHH: '高雄 KHH'
  };

  const REGION_ORDER = ['日本', '韓國', '港澳中國', '東南亞', '北美', '歐洲', '紐澳中東'];
  const JAPAN_SUBREGION_ORDER = ['沖繩離島', '九州', '東北', '中部北陸', '中國地方', '四國', '北海道', '關東', '關西'];
  const FLAGSHIP_AIRLINE_ORDER = ['CI', 'BR', 'JX', 'IT', 'MM'];
  const FLAGSHIP_AIRLINE_LABELS = {
    CI: '中華航空 CI',
    BR: '長榮航空 BR',
    JX: '星宇航空 JX',
    IT: '台灣虎航 IT',
    MM: '樂桃航空 MM'
  };

  const PROVIDER_LABELS = {
    airline: '航空官網',
    eztravel: '易遊網 ezTravel',
    liontravel: '雄獅旅遊',
    colatour: '可樂旅遊',
    settour: '東南旅遊',
    trip: 'Trip.com'
  };

  const PROVIDER_ORDER = ['airline', 'eztravel', 'liontravel', 'colatour', 'settour', 'trip'];

  const PRICE_LEVEL_META = {
    low: { label: '超值低價', variant: 'low' },
    medium: { label: '合理均價', variant: 'mid' },
    high: { label: '偏高價位', variant: 'high' }
  };

  let appData = null;
  let airportMap = new Map();
  let sliderMaxPrice = 60000;
  let toastTimer = null;
  let initialStandaloneDocHtml = null;

  const state = {
    activeTab: 'flights',
    origin: 'ALL',
    destination: 'ALL',
    regionFilter: 'ALL',
    japanSubRegion: 'ALL',
    destSearchQuery: '',
    tripType: 'roundtrip',
    departDate: DEFAULT_DEPART_DATE,
    returnDate: DEFAULT_RETURN_DATE,
    passengers: 1,
    includeBaggage: false,
    airlineTypeFilter: 'all',
    timeFilter: 'all',
    maxPrice: 60000,
    selectedAirlines: new Set(),
    selectedProviders: new Set(),
    sortBy: 'price',
    visibleLimit: DEFAULT_PAGE_LIMIT,
    activePromoId: null,
    promoError: '',
    expandedFlightIds: new Set(),
    compareIds: [],
    favorites: new Set(),
    dealRegion: 'ALL',
    dealProvider: 'ALL'
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    if (typeof url !== 'string') return '#';
    const trimmed = url.trim();
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
      return trimmed;
    }
    return '#';
  }

  function formatTwd(num) {
    const val = Math.round(Number(num) || 0);
    return 'NT$' + val.toLocaleString('en-US');
  }

  function formatDuration(minutes) {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h === 0) return rem + '分';
    if (rem === 0) return h + '小時';
    return h + '小時' + rem + '分';
  }

  function addDays(dateStr, days) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatShortDate(dateStr) {
    const parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return dateStr || '';
    return `${Number(parts[1])}/${Number(parts[2])}`;
  }

  function getHour(timeStr) {
    const h = parseInt(String(timeStr || '0').split(':')[0], 10);
    return Number.isFinite(h) ? h : 0;
  }

  function getTimeSlot(timeStr) {
    const h = getHour(timeStr);
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
  }

  function getAirportLabel(code) {
    if (code === 'ALL') return '全台灣出發';
    const ap = airportMap.get(code);
    return ap ? `${ap.city} (${ap.code})` : code;
  }

  function getAirportCity(code) {
    if (code === 'ALL') return '全台灣';
    const ap = airportMap.get(code);
    return ap ? ap.city : code;
  }

  function getFlightNumber(f) {
    return f.flightNumber || f.flightNo || '';
  }

  function showToast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2600);
  }

  /* ========================================================================
     Safe Persistence (localStorage + URLSearchParams)
     ======================================================================== */

  function loadFavorites() {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.favorites = new Set(parsed.filter(function (id) { return typeof id === 'string'; }));
      }
    } catch (_) {
      // Ignore storage restrictions in sandboxed environments
    }
  }

  function saveFavorites() {
    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(Array.from(state.favorites))
      );
    } catch (_) {
      // Ignore storage restrictions in sandboxed environments
    }
  }

  function readUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const origin = params.get('origin');
      if (origin && (origin === 'ALL' || ORIGIN_ORDER.includes(origin))) {
        state.origin = origin;
      }
      const dest = params.get('dest');
      if (dest && (dest === 'ALL' || airportMap.has(dest))) {
        state.destination = dest;
      }
      const region = params.get('region');
      if (region && (region === 'ALL' || REGION_ORDER.includes(region))) {
        state.regionFilter = region;
      }
      const jpSub = params.get('jpSub');
      if (jpSub && JAPAN_SUBREGION_ORDER.includes(jpSub)) {
        state.japanSubRegion = jpSub;
        if (state.regionFilter === 'ALL') {
          state.regionFilter = '日本';
        }
      }
      const trip = params.get('trip');
      if (trip === 'roundtrip' || trip === 'oneway') {
        state.tripType = trip;
      }
      const depart = params.get('depart');
      if (depart && /^\d{4}-\d{2}-\d{2}$/.test(depart)) {
        state.departDate = depart;
      }
      const ret = params.get('return');
      if (ret && /^\d{4}-\d{2}-\d{2}$/.test(ret)) {
        state.returnDate = ret;
      }
      const pax = parseInt(params.get('pax') || '', 10);
      if (Number.isFinite(pax) && pax >= 1 && pax <= 6) {
        state.passengers = pax;
      }
      if (params.get('bag') === '1') {
        state.includeBaggage = true;
      }
      const sort = params.get('sort');
      if (sort === 'price' || sort === 'duration' || sort === 'value') {
        state.sortBy = sort;
      }
      const promo = params.get('promo');
      if (promo && appData.promos.some(function (p) { return p.id === promo; })) {
        state.activePromoId = promo;
      }
      const tab = params.get('tab');
      if (tab === 'flights' || tab === 'deals' || tab === 'favorites') {
        state.activeTab = tab;
      }
    } catch (_) {
      // Ignore invalid URL environments
    }
  }

  function syncUrlParams() {
    try {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      const loc = window.location;
      if (!loc || loc.protocol === 'about:' || loc.origin === 'null') return;
      const params = new URLSearchParams();
      params.set('origin', state.origin);
      params.set('dest', state.destination);
      if (state.regionFilter !== 'ALL') params.set('region', state.regionFilter);
      if (state.regionFilter === '日本' && state.japanSubRegion !== 'ALL') {
        params.set('jpSub', state.japanSubRegion);
      }
      params.set('trip', state.tripType);
      params.set('depart', state.departDate);
      if (state.tripType === 'roundtrip') {
        params.set('return', state.returnDate);
      }
      params.set('pax', String(state.passengers));
      if (state.includeBaggage) params.set('bag', '1');
      if (state.sortBy !== 'price') params.set('sort', state.sortBy);
      if (state.activePromoId) params.set('promo', state.activePromoId);
      if (state.activeTab !== 'flights') params.set('tab', state.activeTab);
      const nextUrl = loc.pathname + '?' + params.toString();
      window.history.replaceState(null, '', nextUrl);
    } catch (_) {
      // Safely ignore SecurityError in file:// or sandboxed iframe artifacts
    }
  }

  /* ========================================================================
     Direct Reachability & Pricing Engine
     ======================================================================== */

  function getReachableDestinations(originCode) {
    if (!appData) return [];
    const byDest = new Map();

    appData.flights.forEach(function (f) {
      if (originCode !== 'ALL' && f.origin !== originCode) return;
      const ap = airportMap.get(f.destination);
      if (!ap) return;

      let entry = byDest.get(f.destination);
      if (!entry) {
        entry = {
          airport: ap,
          minPrice: f.basePrice,
          flightCount: 0,
          origins: new Set()
        };
        byDest.set(f.destination, entry);
      }
      entry.flightCount += 1;
      if (f.basePrice < entry.minPrice) entry.minPrice = f.basePrice;
      entry.origins.add(f.origin);
    });

    const regionRank = new Map(REGION_ORDER.map(function (r, idx) { return [r, idx]; }));
    return Array.from(byDest.values())
      .map(function (entry) {
        return {
          airport: entry.airport,
          minPrice: entry.minPrice,
          flightCount: entry.flightCount,
          origins: ORIGIN_ORDER.filter(function (o) { return entry.origins.has(o); })
        };
      })
      .sort(function (a, b) {
        const ra = regionRank.has(a.airport.region) ? regionRank.get(a.airport.region) : 99;
        const rb = regionRank.has(b.airport.region) ? regionRank.get(b.airport.region) : 99;
        if (ra !== rb) return ra - rb;
        if (a.minPrice !== b.minPrice) return a.minPrice - b.minPrice;
        return a.airport.code.localeCompare(b.airport.code);
      });
  }

  function matchesDestSearch(ap, rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q) return true;
    const hay = [ap.code, ap.city, ap.name, ap.country, ap.region, ap.subRegion]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  }

  function getActivePromo() {
    if (!state.activePromoId || !appData) return null;
    return appData.promos.find(function (p) { return p.id === state.activePromoId; }) || null;
  }

  function getRouteDateDelta(flight) {
    const routeKey = `${flight.origin}-${flight.destination}`;
    const strip = appData && appData.datePrices ? appData.datePrices[routeKey] : null;
    if (!Array.isArray(strip) || strip.length === 0) return 0;
    const baseEntry = strip.find(function (d) { return d.date === flight.departDate; });
    const selEntry = strip.find(function (d) { return d.date === state.departDate; });
    if (!baseEntry || !selEntry) return 0;
    return selEntry.minPrice - baseEntry.minPrice;
  }

  function evaluateOffer(flight, offer, promo) {
    const isOneWay = state.tripType === 'oneway';
    const rawDateDelta = getRouteDateDelta(flight);

    const baseFareSingle = isOneWay
      ? Math.round(offer.price * 0.55)
      : offer.price;
    const dateDeltaSingle = isOneWay
      ? Math.round(rawDateDelta * 0.55)
      : rawDateDelta;
    const adjustedFareSingle = Math.max(1200, baseFareSingle + dateDeltaSingle);

    const rawAddon = Number(offer.baggageAddon != null ? offer.baggageAddon : flight.baggageAddonPrice) || 0;
    const addonSingle = (!flight.checkedBaggageIncluded && state.includeBaggage)
      ? (isOneWay ? Math.round(rawAddon * 0.5) : rawAddon)
      : 0;

    const perPersonBeforePromo = adjustedFareSingle + addonSingle;
    const subtotal = perPersonBeforePromo * state.passengers;

    let eligible = false;
    let discountTotal = 0;
    let ineligibleReason = '';

    if (promo) {
      const providerMatch =
        Array.isArray(promo.applicableProviders) &&
        (promo.applicableProviders.includes('all') || promo.applicableProviders.includes(offer.providerId));
      const spendMatch = subtotal >= (Number(promo.minSpend) || 0);

      if (providerMatch && spendMatch) {
        eligible = true;
        let rawDiscount = 0;
        if (promo.discountType === 'fixed') {
          rawDiscount = Number(promo.discountValue) || 0;
        } else if (promo.discountType === 'percent') {
          rawDiscount = Math.round(subtotal * ((Number(promo.discountValue) || 0) / 100));
        }
        const cap = Number(promo.maxDiscount) || 0;
        discountTotal = cap > 0 ? Math.min(rawDiscount, cap) : rawDiscount;
        discountTotal = Math.min(discountTotal, subtotal);
      } else if (!providerMatch) {
        ineligibleReason = '此優惠不適用此通路';
      } else {
        ineligibleReason = `未滿低消 ${formatTwd(promo.minSpend)}`;
      }
    }

    const finalTotal = subtotal - discountTotal;
    const finalPerPerson = Math.round(finalTotal / state.passengers);

    return {
      offer: offer,
      adjustedFareSingle: adjustedFareSingle,
      addonSingle: addonSingle,
      rawAddonSingle: isOneWay ? Math.round(rawAddon * 0.5) : rawAddon,
      dateDeltaSingle: dateDeltaSingle,
      perPersonBeforePromo: perPersonBeforePromo,
      subtotal: subtotal,
      eligible: eligible,
      discountTotal: discountTotal,
      ineligibleReason: ineligibleReason,
      finalTotal: finalTotal,
      finalPerPerson: finalPerPerson
    };
  }

  function evaluateFlight(flight, respectProviderFilter) {
    const promo = getActivePromo();
    const allEvaluated = flight.offers
      .map(function (o) { return evaluateOffer(flight, o, promo); })
      .sort(function (a, b) {
        if (a.finalTotal !== b.finalTotal) return a.finalTotal - b.finalTotal;
        return a.offer.price - b.offer.price;
      });

    let candidates = allEvaluated;
    if (respectProviderFilter && state.selectedProviders.size > 0) {
      candidates = allEvaluated.filter(function (ev) {
        return state.selectedProviders.has(ev.offer.providerId);
      });
    }

    const best = candidates[0] || allEvaluated[0];
    // Lower composite CP score is better
    const valueScore =
      (best.finalPerPerson / 1000) +
      (flight.durationMinutes / 60) * 0.9 +
      (flight.stops * 3.5) -
      (flight.checkedBaggageIncluded ? 1.2 : 0);

    return {
      flight: flight,
      best: best,
      offers: allEvaluated,
      matchingOffersCount: candidates.length,
      valueScore: valueScore
    };
  }

  function getRouteMatchedFlights() {
    if (!appData) return [];
    return appData.flights.filter(function (f) {
      if (state.origin !== 'ALL' && f.origin !== state.origin) return false;
      if (state.destination !== 'ALL') {
        return f.destination === state.destination;
      }
      const ap = airportMap.get(f.destination);
      if (state.regionFilter !== 'ALL' && (!ap || ap.region !== state.regionFilter)) {
        return false;
      }
      if (
        state.regionFilter === '日本' &&
        state.japanSubRegion !== 'ALL' &&
        (!ap || ap.subRegion !== state.japanSubRegion)
      ) {
        return false;
      }
      if (state.destSearchQuery.trim() && (!ap || !matchesDestSearch(ap, state.destSearchQuery))) {
        return false;
      }
      return true;
    });
  }

  function getFilteredAndSortedFlights() {
    const routeFlights = getRouteMatchedFlights();
    const evaluated = routeFlights
      .map(function (f) { return evaluateFlight(f, true); })
      .filter(function (item) {
        const f = item.flight;
        if (state.selectedProviders.size > 0 && item.matchingOffersCount === 0) {
          return false;
        }
        if (state.airlineTypeFilter !== 'all' && f.type !== state.airlineTypeFilter) {
          return false;
        }
        if (state.timeFilter !== 'all' && getTimeSlot(f.departTime) !== state.timeFilter) {
          return false;
        }
        if (state.maxPrice < sliderMaxPrice && item.best.finalPerPerson > state.maxPrice) {
          return false;
        }
        if (state.selectedAirlines.size > 0 && !state.selectedAirlines.has(f.airlineCode)) {
          return false;
        }
        return true;
      });

    evaluated.sort(function (a, b) {
      if (state.sortBy === 'duration') {
        if (a.flight.durationMinutes !== b.flight.durationMinutes) {
          return a.flight.durationMinutes - b.flight.durationMinutes;
        }
        return a.best.finalTotal - b.best.finalTotal;
      }
      if (state.sortBy === 'value') {
        if (Math.abs(a.valueScore - b.valueScore) > 0.001) {
          return a.valueScore - b.valueScore;
        }
        return a.best.finalTotal - b.best.finalTotal;
      }
      if (a.best.finalTotal !== b.best.finalTotal) {
        return a.best.finalTotal - b.best.finalTotal;
      }
      return a.flight.durationMinutes - b.flight.durationMinutes;
    });

    return evaluated;
  }

  /* ========================================================================
     Rendering: Static & Chrome Controls
     ======================================================================== */

  function renderIllustrationsAndMeta() {
    const art = window.TravelArt;
    const brandLogo = document.getElementById('brandLogo');
    const heroArt = document.getElementById('heroArt');
    const bagIcon = document.getElementById('baggageToggleIcon');

    if (art) {
      if (brandLogo) brandLogo.innerHTML = art.logoPlane();
      if (heroArt) heroArt.innerHTML = art.heroScene();
      if (bagIcon) bagIcon.innerHTML = art.luggageIcon(true);
    }

    const retrievedAt = (appData.meta && appData.meta.retrievedAt) || '2026-12-07';
    const headerBadge = document.getElementById('headerVerifiedBadge');
    const footerDate = document.getElementById('footerRetrievedAt');
    const footerDisc = document.getElementById('footerDisclaimer');

    if (headerBadge) {
      headerBadge.textContent = `票價查核：${retrievedAt}`;
      if (appData.meta && appData.meta.autoUpdateSource) {
        headerBadge.title = `自動更新來源：${appData.meta.autoUpdateSource}`;
      }
    }
    if (footerDate) footerDate.textContent = `查核日期：${retrievedAt}`;
    if (footerDisc && appData.meta && appData.meta.disclaimer) {
      footerDisc.textContent =
        appData.meta.disclaimer +
        ' 本網站完全採用純靜態前端架構（零付費 API），點擊「前往核價 ↗」將直接導向航空公司或台灣旅行社官網。';
    }
  }

  function populateOriginSelect() {
    const originSel = document.getElementById('originSelect');
    if (!originSel) return;

    const totalFlights = appData.flights.length;
    const options = [
      `<option value="ALL">🇹🇼 全台灣出發（桃園・松山・台中・高雄｜${totalFlights}班直飛）</option>`
    ];
    ORIGIN_ORDER.forEach(function (code) {
      const ap = airportMap.get(code);
      const count = appData.flights.filter(function (f) { return f.origin === code; }).length;
      const label = ap ? `${ap.city} ${ap.name} (${code})` : code;
      options.push(`<option value="${esc(code)}">${esc(label)} · ${count}班直飛</option>`);
    });
    originSel.innerHTML = options.join('');
  }

  function populateDestSelect() {
    const destSel = document.getElementById('destSelect');
    if (!destSel) return;

    const reachable = getReachableDestinations(state.origin);
    const groups = new Map();
    reachable.forEach(function (item) {
      const r = item.airport.region || '其他';
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(item);
    });

    const parts = [
      `<option value="ALL">🌏 全部直飛目的地（共 ${reachable.length} 個直飛航點）</option>`
    ];

    REGION_ORDER.forEach(function (region) {
      const items = groups.get(region);
      if (!items || items.length === 0) return;
      const optHtml = items
        .map(function (it) {
          const ap = it.airport;
          return `<option value="${esc(ap.code)}">${esc(ap.city)} (${esc(ap.code)}) · ${formatTwd(it.minPrice)}起</option>`;
        })
        .join('');
      parts.push(`<optgroup label="${esc(region)}（${items.length} 航點）">${optHtml}</optgroup>`);
    });

    destSel.innerHTML = parts.join('');
    if (
      state.destination !== 'ALL' &&
      !reachable.some(function (it) { return it.airport.code === state.destination; })
    ) {
      state.destination = 'ALL';
    }
    destSel.value = state.destination;
  }

  function configurePriceSliderBounds() {
    const rangeEl = document.getElementById('maxPriceRange');
    const maxLabelEl = document.getElementById('maxPriceRangeLabel');
    if (!rangeEl || !appData || !appData.flights.length) return;

    const maxBase = Math.max.apply(
      null,
      appData.flights.map(function (f) { return Number(f.basePrice) || 0; })
    );
    sliderMaxPrice = Math.max(20000, Math.ceil(maxBase / 5000) * 5000);
    state.maxPrice = sliderMaxPrice;

    rangeEl.min = '3000';
    rangeEl.max = String(sliderMaxPrice);
    rangeEl.step = '1000';
    rangeEl.value = String(sliderMaxPrice);
    if (maxLabelEl) maxLabelEl.textContent = `${formatTwd(sliderMaxPrice)}+`;
  }

  function syncSearchControlsToState() {
    document.getElementById('originSelect').value = state.origin;
    populateDestSelect();
    document.getElementById('departDateInput').value = state.departDate;
    document.getElementById('returnDateInput').value = state.returnDate;
    document.getElementById('passengersSelect').value = String(state.passengers);
    document.getElementById('includeBaggageToggle').checked = state.includeBaggage;

    const searchInput = document.getElementById('destSearchInput');
    if (searchInput && searchInput.value !== state.destSearchQuery) {
      searchInput.value = state.destSearchQuery;
    }

    const returnInput = document.getElementById('returnDateInput');
    const returnGroup = document.getElementById('returnDateGroup');
    if (state.tripType === 'oneway') {
      returnInput.disabled = true;
      returnGroup.style.opacity = '0.5';
    } else {
      returnInput.disabled = false;
      returnGroup.style.opacity = '1';
    }

    document.querySelectorAll('.trip-type-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.tripType === state.tripType);
    });

    renderOriginQuickPills();
  }

  function renderOriginQuickPills() {
    const wrap = document.getElementById('originQuickPills');
    if (!wrap || !appData) return;

    const counts = { ALL: appData.flights.length };
    ORIGIN_ORDER.forEach(function (code) {
      counts[code] = appData.flights.filter(function (f) { return f.origin === code; }).length;
    });

    const keys = ['ALL'].concat(ORIGIN_ORDER);
    wrap.innerHTML = keys
      .map(function (code) {
        const active = state.origin === code;
        return `
          <button
            type="button"
            class="origin-pill ${active ? 'is-active' : ''}"
            data-origin-pill="${esc(code)}"
            aria-pressed="${active ? 'true' : 'false'}"
          >
            <span>${esc(ORIGIN_PILL_LABEL[code])}</span>
            <span class="origin-pill-count">${counts[code] || 0}</span>
          </button>
        `;
      })
      .join('');
  }

  function renderDestExplorer() {
    const regionTabsEl = document.getElementById('regionTabs');
    const jpSubEl = document.getElementById('japanSubRegionTabs');
    const bubbleGridEl = document.getElementById('destBubbleGrid');
    const airlineQuickEl = document.getElementById('airlineQuickPills');
    if (!regionTabsEl || !bubbleGridEl || !airlineQuickEl || !appData) return;

    const reachable = getReachableDestinations(state.origin);

    // Region counts
    const regionCounts = new Map();
    reachable.forEach(function (item) {
      const r = item.airport.region;
      regionCounts.set(r, (regionCounts.get(r) || 0) + 1);
    });

    if (state.regionFilter !== 'ALL' && !regionCounts.has(state.regionFilter)) {
      state.regionFilter = 'ALL';
    }
    if (state.regionFilter !== '日本') {
      state.japanSubRegion = 'ALL';
    }

    const tabsHtml = [
      `<button type="button" class="region-tab ${state.regionFilter === 'ALL' ? 'is-active' : ''}" data-region-tab="ALL">🌏 全部區域 <span class="region-tab-count">(${reachable.length})</span></button>`
    ];
    REGION_ORDER.forEach(function (region) {
      const count = regionCounts.get(region) || 0;
      if (count === 0) return;
      const active = state.regionFilter === region ? 'is-active' : '';
      tabsHtml.push(
        `<button type="button" class="region-tab ${active}" data-region-tab="${esc(region)}">${esc(region)} <span class="region-tab-count">(${count})</span></button>`
      );
    });
    regionTabsEl.innerHTML = tabsHtml.join('');

    // Japan 9 sub-region pills when regionFilter === '日本'
    if (jpSubEl) {
      if (state.regionFilter === '日本') {
        const jpItems = reachable.filter(function (item) {
          return item.airport.region === '日本';
        });
        const subCounts = new Map();
        jpItems.forEach(function (item) {
          const sr = item.airport.subRegion;
          if (sr) subCounts.set(sr, (subCounts.get(sr) || 0) + 1);
        });
        if (state.japanSubRegion !== 'ALL' && !subCounts.has(state.japanSubRegion)) {
          state.japanSubRegion = 'ALL';
        }
        const subHtml = [
          `<span class="subregion-label">🗾 日本分區：</span>`,
          `<button type="button" class="subregion-tab ${state.japanSubRegion === 'ALL' ? 'is-active' : ''}" data-jp-sub="ALL">全部日本 <span class="region-tab-count">(${jpItems.length})</span></button>`
        ];
        JAPAN_SUBREGION_ORDER.forEach(function (sub) {
          const cnt = subCounts.get(sub) || 0;
          if (cnt === 0) return;
          const active = state.japanSubRegion === sub ? 'is-active' : '';
          subHtml.push(
            `<button type="button" class="subregion-tab ${active}" data-jp-sub="${esc(sub)}">${esc(sub)} <span class="region-tab-count">(${cnt})</span></button>`
          );
        });
        jpSubEl.innerHTML = subHtml.join('');
        jpSubEl.classList.remove('is-hidden');
      } else {
        jpSubEl.innerHTML = '';
        jpSubEl.classList.add('is-hidden');
      }
    }

    // Destination bubbles
    const filteredDests = reachable.filter(function (item) {
      if (state.regionFilter !== 'ALL' && item.airport.region !== state.regionFilter) {
        return false;
      }
      if (
        state.regionFilter === '日本' &&
        state.japanSubRegion !== 'ALL' &&
        item.airport.subRegion !== state.japanSubRegion
      ) {
        return false;
      }
      if (state.destSearchQuery.trim() && !matchesDestSearch(item.airport, state.destSearchQuery)) {
        return false;
      }
      return true;
    });

    if (filteredDests.length === 0) {
      bubbleGridEl.innerHTML = `
        <div class="dest-empty-note">
          找不到符合「${esc(state.destSearchQuery)}」的直飛航點，試試其他城市名稱或切換「全台灣出發」！
        </div>
      `;
    } else {
      bubbleGridEl.innerHTML = filteredDests
        .map(function (item) {
          const ap = item.airport;
          const isActive = state.destination === ap.code;
          const originTag = state.origin === 'ALL'
            ? item.origins.map(function (o) { return ORIGIN_SHORT_LABEL[o] || o; }).join('/')
            : `${item.flightCount}班`;
          const regionNote = ap.subRegion ? `${ap.region}・${ap.subRegion}` : ap.region;
          return `
            <button
              type="button"
              class="dest-bubble ${isActive ? 'is-active' : ''}"
              data-dest-bubble="${esc(ap.code)}"
              title="${esc(ap.city)} ${esc(ap.name)} (${esc(ap.code)})・${esc(regionNote)}"
              aria-pressed="${isActive ? 'true' : 'false'}"
            >
              <div class="dest-bubble-head">
                <span class="dest-bubble-city">${esc(ap.city)}</span>
                <span class="dest-bubble-code">${esc(ap.code)}</span>
              </div>
              <div class="dest-bubble-meta">
                <span class="dest-bubble-price">${esc(formatTwd(item.minPrice))}起</span>
                <span class="dest-origin-tag">${esc(originTag)}</span>
              </div>
            </button>
          `;
        })
        .join('');
    }

    // Flagship airline quick chips (count based on current origin + region + dest)
    const contextFlights = getRouteMatchedFlights();
    const carrierCounts = new Map();
    contextFlights.forEach(function (f) {
      carrierCounts.set(f.airlineCode, (carrierCounts.get(f.airlineCode) || 0) + 1);
    });

    const allAirActive = state.selectedAirlines.size === 0 ? 'is-active' : '';
    const flagshipChips = [
      `<span class="airline-quick-label">✈️ 主力航空快選：</span>`,
      `<button type="button" class="airline-quick-chip ${allAirActive}" data-quick-airline="ALL">全部航空 (${contextFlights.length})</button>`
    ];

    FLAGSHIP_AIRLINE_ORDER.forEach(function (code) {
      const cnt = carrierCounts.get(code) || 0;
      if (cnt === 0) return;
      const isActive = state.selectedAirlines.has(code) ? 'is-active' : '';
      flagshipChips.push(
        `<button type="button" class="airline-quick-chip ${isActive}" data-quick-airline="${esc(code)}">${esc(FLAGSHIP_AIRLINE_LABELS[code])} (${cnt})</button>`
      );
    });

    airlineQuickEl.innerHTML = flagshipChips.join('');
  }

  /* ========================================================================
     Rendering: Price Calendar Strip
     ======================================================================== */

  function renderDateStrip() {
    const section = document.getElementById('dateStripSection');
    const stripEl = document.getElementById('dateStrip');
    const titleEl = document.getElementById('dateStripTitle');
    const hintEl = document.getElementById('dateStripHint');

    if (!section || !stripEl || !appData) return;

    const matchedFlights = getRouteMatchedFlights();
    let entries = null;
    let routeLabel = '';

    const exactKey = `${state.origin}-${state.destination}`;
    if (
      state.origin !== 'ALL' &&
      state.destination !== 'ALL' &&
      appData.datePrices &&
      appData.datePrices[exactKey]
    ) {
      entries = appData.datePrices[exactKey];
      routeLabel = `${getAirportLabel(state.origin)} ⇄ ${getAirportLabel(state.destination)}`;
    } else if (matchedFlights.length > 0 && appData.datePrices) {
      const routeKeys = Array.from(
        new Set(
          matchedFlights.map(function (f) { return `${f.origin}-${f.destination}`; })
        )
      ).filter(function (rk) { return Array.isArray(appData.datePrices[rk]) && appData.datePrices[rk].length > 0; });

      if (routeKeys.length > 0) {
        const sample = appData.datePrices[routeKeys[0]];
        entries = sample.map(function (item, idx) {
          let bestPrice = Infinity;
          let bestTag = item.tag;
          routeKeys.forEach(function (rk) {
            const d = appData.datePrices[rk][idx];
            if (d && d.minPrice < bestPrice) {
              bestPrice = d.minPrice;
              bestTag = d.tag;
            }
          });
          return {
            date: item.date,
            weekday: item.weekday,
            minPrice: bestPrice,
            tag: bestTag
          };
        });

        const originText = state.origin === 'ALL' ? '全台灣出發' : `${getAirportCity(state.origin)}出發`;
        if (state.destination !== 'ALL') {
          routeLabel = `${originText} ⇄ ${getAirportLabel(state.destination)}`;
        } else if (state.regionFilter === '日本' && state.japanSubRegion !== 'ALL') {
          routeLabel = `${originText}・日本${state.japanSubRegion}直飛航點`;
        } else if (state.regionFilter !== 'ALL') {
          routeLabel = `${originText}・${state.regionFilter}直飛航點`;
        } else {
          routeLabel = `${originText}・全部直飛航點`;
        }
      }
    }

    if (!entries || entries.length === 0) {
      section.classList.add('is-hidden');
      return;
    }

    section.classList.remove('is-hidden');
    const isOneWay = state.tripType === 'oneway';
    titleEl.textContent = `📌 ${routeLabel} 7 日彈性出發最低價`;
    hintEl.textContent = isOneWay
      ? '單人單程預估參考價・點選便利貼同步切換出發日'
      : '單人來回含稅最低參考價・綠色標籤為該週最省日';

    const minVal = Math.min.apply(
      null,
      entries.map(function (e) { return e.minPrice; })
    );

    stripEl.innerHTML = entries
      .map(function (e) {
        const displayPrice = isOneWay ? Math.round(e.minPrice * 0.55) : e.minPrice;
        const isCheapest = e.minPrice === minVal;
        const isActive = state.departDate === e.date;
        const tagText = isCheapest ? '最省' : e.tag;
        return `
          <button
            type="button"
            class="date-note ${isCheapest ? 'is-cheapest' : ''} ${isActive ? 'is-active' : ''}"
            data-date="${esc(e.date)}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            <span class="date-note-day">${esc(formatShortDate(e.date))}（${esc(e.weekday)}）</span>
            <span class="date-note-price">${esc(formatTwd(displayPrice))}</span>
            <span class="date-note-tag">${esc(tagText)}</span>
          </button>
        `;
      })
      .join('');
  }

  /* ========================================================================
     Rendering: Promo & Credit Card Calculator Bar
     ======================================================================== */

  function renderPromoBar() {
    const chipsEl = document.getElementById('promoChips');
    const feedbackEl = document.getElementById('promoFeedback');
    const clearBtn = document.getElementById('clearPromoBtn');

    if (!chipsEl) return;

    chipsEl.innerHTML = appData.promos
      .map(function (p) {
        const isActive = state.activePromoId === p.id;
        const icon = p.category === 'credit_card' ? '💳' : '🎟️';
        const shortDisc = p.discountType === 'percent'
          ? `${p.discountValue}% 回饋/折`
          : `折 $${p.discountValue}`;
        const codeBadge = p.code ? `<span class="promo-chip-code">${esc(p.code)}</span>` : '';
        return `
          <button
            type="button"
            class="promo-chip ${isActive ? 'is-active' : ''}"
            data-promo-id="${esc(p.id)}"
            title="${esc(p.description)}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            <span>${icon} ${esc(p.name)}（${esc(shortDisc)}）</span>
            ${codeBadge}
          </button>
        `;
      })
      .join('');

    const activePromo = getActivePromo();
    clearBtn.classList.toggle('is-hidden', !activePromo);

    if (state.promoError) {
      feedbackEl.className = 'promo-feedback is-error';
      feedbackEl.innerHTML = `⚠️ ${esc(state.promoError)}`;
    } else if (activePromo) {
      const minText = activePromo.minSpend > 0 ? `單筆滿 ${formatTwd(activePromo.minSpend)}` : '無低消門檻';
      const provText = activePromo.applicableProviders.includes('all')
        ? '全通路適用'
        : activePromo.applicableProviders.map(function (id) { return PROVIDER_LABELS[id] || id; }).join('、');
      feedbackEl.className = 'promo-feedback is-success';
      feedbackEl.innerHTML = `
        <span>✓ 已套用：<strong>${esc(activePromo.name)}</strong>（${esc(provText)}・${esc(minText)}）— ${esc(activePromo.description)}
          <a href="${esc(safeUrl(activePromo.sourceUrl))}" target="_blank" rel="noopener noreferrer">活動來源 ↗</a>
        </span>
      `;
    } else {
      feedbackEl.className = 'promo-feedback is-hidden';
      feedbackEl.innerHTML = '';
    }
  }

  /* ========================================================================
     Rendering: Sidebar Filters
     ======================================================================== */

  function renderSidebarFilterOptions() {
    const routeFlights = getRouteMatchedFlights();

    // Airline type pills (direct only)
    document.querySelectorAll('#airlineTypeFilterGroup .filter-chip').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.airlineType === state.airlineTypeFilter);
    });

    // Time pills
    document.querySelectorAll('#timeFilterGroup .filter-chip').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.time === state.timeFilter);
    });

    // Max price slider
    const rangeEl = document.getElementById('maxPriceRange');
    const dispEl = document.getElementById('maxPriceDisplay');
    const maxLabelEl = document.getElementById('maxPriceRangeLabel');
    rangeEl.max = String(sliderMaxPrice);
    rangeEl.value = String(state.maxPrice);
    dispEl.textContent = state.maxPrice >= sliderMaxPrice ? '不限' : formatTwd(state.maxPrice);
    if (maxLabelEl) maxLabelEl.textContent = `${formatTwd(sliderMaxPrice)}+`;

    // Airlines (flagship carriers first, then by count)
    const sourceFlights = routeFlights.length > 0 ? routeFlights : appData.flights;
    const airlineCounts = new Map();
    sourceFlights.forEach(function (f) {
      const cur = airlineCounts.get(f.airlineCode) || { code: f.airlineCode, name: f.airline, type: f.type, count: 0 };
      cur.count += 1;
      airlineCounts.set(f.airlineCode, cur);
    });

    const flagshipRank = new Map(FLAGSHIP_AIRLINE_ORDER.map(function (code, idx) { return [code, idx]; }));
    const airlineListEl = document.getElementById('airlineFilterList');
    airlineListEl.innerHTML = Array.from(airlineCounts.values())
      .sort(function (a, b) {
        const fa = flagshipRank.has(a.code) ? flagshipRank.get(a.code) : 99;
        const fb = flagshipRank.has(b.code) ? flagshipRank.get(b.code) : 99;
        if (fa !== fb) return fa - fb;
        if (b.count !== a.count) return b.count - a.count;
        return a.code.localeCompare(b.code);
      })
      .map(function (a) {
        const checked = state.selectedAirlines.has(a.code) ? 'checked' : '';
        const tag = a.type === 'lcc' ? '廉航' : '傳統';
        const star = flagshipRank.has(a.code) ? '★ ' : '';
        return `
          <label class="sketch-check">
            <input type="checkbox" data-filter-airline="${esc(a.code)}" ${checked}>
            <span>${star}${esc(a.name)} (${esc(a.code)}) <small style="color:var(--ink-muted)">[${tag}・${a.count}]</small></span>
          </label>
        `;
      })
      .join('');

    // Providers
    const providerListEl = document.getElementById('providerFilterList');
    providerListEl.innerHTML = PROVIDER_ORDER.map(function (pid) {
      const checked = state.selectedProviders.has(pid) ? 'checked' : '';
      return `
        <label class="sketch-check">
          <input type="checkbox" data-filter-provider="${esc(pid)}" ${checked}>
          <span>${esc(PROVIDER_LABELS[pid])}</span>
        </label>
      `;
    }).join('');

    // Sort pills
    document.querySelectorAll('.sort-pill').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.sort === state.sortBy);
    });
  }

  /* ========================================================================
     Rendering: Boarding Pass Flight Cards & Agency Comparison Drawer
     ======================================================================== */

  function renderBoardingPassCard(item, context) {
    const f = item.flight;
    const best = item.best;
    const art = window.TravelArt;
    const isFav = state.favorites.has(f.id);
    const isCompared = state.compareIds.includes(f.id);
    const isExpanded = state.expandedFlightIds.has(f.id);
    const isLcc = f.type === 'lcc';
    const flightNo = getFlightNumber(f);

    const levelMeta = PRICE_LEVEL_META[f.priceLevel] || PRICE_LEVEL_META.medium;
    const luggageText = f.checkedBaggageIncluded
      ? (f.baggageNote ? f.baggageNote : `含 ${f.checkedBaggageKg}kg 托運 + ${f.carryOnKg}kg 手提`)
      : (state.includeBaggage
          ? `已加計 20kg 托運 (+${formatTwd(best.addonSingle)})`
          : `僅含 ${f.carryOnKg}kg 手提（托運 +${formatTwd(best.rawAddonSingle)}）`);

    const showOriginal = best.discountTotal > 0;
    const tripLabel = state.tripType === 'oneway' ? '單程預估' : '來回含稅';
    const bagNote = state.includeBaggage && !f.checkedBaggageIncluded ? '・含20kg托運' : '';
    const priceUnitText = state.passengers > 1
      ? `${state.passengers} 人總價（每人 ${formatTwd(best.finalPerPerson)}${bagNote}）`
      : `1 人${tripLabel}${bagNote}`;

    const activeDepartDate = context === 'favorites' ? f.departDate : state.departDate;
    const activeReturnDate = context === 'favorites'
      ? f.returnDate
      : (state.tripType === 'roundtrip' ? state.returnDate : '');

    const activePromo = getActivePromo();
    const drawerNoteParts = [
      state.tripType === 'oneway' ? '單程預估價' : '來回含稅價',
      `${state.passengers} 位旅客`,
      state.includeBaggage ? '已計入 20kg 托運' : '未含廉航托運加購'
    ];
    if (activePromo) drawerNoteParts.push(`試算：${activePromo.name}`);

    const agencyRowsHtml = item.offers
      .map(function (ev, idx) {
        const o = ev.offer;
        const isLowest = idx === 0;
        const isFilteredOut = state.selectedProviders.size > 0 && !state.selectedProviders.has(o.providerId);
        const bagLine = f.checkedBaggageIncluded
          ? `含 ${f.checkedBaggageKg}kg 免費托運`
          : (state.includeBaggage
              ? `含加購 20kg 托運 (+${formatTwd(ev.addonSingle)}/人)`
              : `20kg 托運另計 +${formatTwd(ev.rawAddonSingle)}/人`);

        let promoLine = o.promoNote ? `<span class="agency-promo-tag">✦ ${esc(o.promoNote)}</span>` : '';
        if (activePromo) {
          if (ev.eligible && ev.discountTotal > 0) {
            promoLine += ` <span class="agency-promo-tag">｜已套用優惠折 ${formatTwd(ev.discountTotal)}</span>`;
          } else if (ev.ineligibleReason) {
            promoLine += ` <span style="color:var(--ink-muted)">｜${esc(ev.ineligibleReason)}</span>`;
          }
        }

        const offerPriceLabel = state.passengers > 1
          ? `${state.passengers}人總價（約 ${formatTwd(ev.finalPerPerson)}/人）`
          : (o.taxIncluded ? '含稅總價' : '未稅');

        return `
          <div class="agency-row ${isLowest ? 'is-lowest' : ''}" ${isFilteredOut ? 'style="opacity:0.65"' : ''}>
            <div class="agency-provider-col">
              <div class="agency-provider-top">
                <span class="provider-pill provider-pill--${esc(o.providerId)}">${esc(o.provider)}</span>
                ${isLowest ? '<span class="agency-badge-mini">本班最低</span>' : ''}
                ${o.badge ? `<span class="agency-badge-mini" style="background:var(--paper-warm)">${esc(o.badge)}</span>` : ''}
              </div>
            </div>
            <div class="agency-meta-col">
              <span>🧳 ${esc(bagLine)}</span>
              <div>${promoLine}</div>
              <span style="color:var(--ink-muted)">查核日：${esc(o.verifiedDate)}</span>
            </div>
            <div class="agency-price-col">
              ${ev.discountTotal > 0 ? `<span class="agency-price-old">${esc(formatTwd(ev.subtotal))}</span>` : ''}
              <span class="agency-price-now">${esc(formatTwd(ev.finalTotal))}</span>
              <span class="agency-price-label">${esc(offerPriceLabel)}</span>
            </div>
            <div>
              <a
                class="sketch-btn sketch-btn--primary sketch-btn--sm"
                href="${esc(safeUrl(o.deepLink))}"
                target="_blank"
                rel="noopener noreferrer"
              >前往核價 ↗</a>
            </div>
          </div>
        `;
      })
      .join('');

    const pathVisual = art && typeof art.planeRouteSvg === 'function'
      ? art.planeRouteSvg(f.stops)
      : `<div class="bp-path-line"><span class="bp-path-plane">✈</span></div>`;

    const luggageSvg = art ? art.luggageIcon(f.checkedBaggageIncluded || state.includeBaggage) : '';
    const sparklineHtml = art ? art.sparklineSvg(f.priceHistory, best.finalPerPerson) : '';

    return `
      <article class="flight-card ${isCompared ? 'is-compared' : ''}" data-flight-id="${esc(f.id)}">
        <div class="bp-header-bar ${isLcc ? 'bp-header-bar--lcc' : ''}">
          <div class="bp-header-left">
            <span class="bp-airline-code">${esc(f.airlineCode)}</span>
            <span>${esc(f.airline)}</span>
            <span class="bp-flight-no">${esc(flightNo)}</span>
            <span style="opacity:0.85">· ${esc(f.aircraft)}</span>
            <span style="opacity:0.95">· ${esc(getAirportCity(f.origin))} (${esc(f.origin)}) → ${esc(getAirportCity(f.destination))} (${esc(f.destination)})</span>
          </div>
          <div class="bp-header-actions">
            <button
              type="button"
              class="fav-btn ${isFav ? 'is-favorited' : ''}"
              data-action="toggle-fav"
              data-flight-id="${esc(f.id)}"
              aria-pressed="${isFav ? 'true' : 'false'}"
            >${isFav ? '♥ 已收藏' : '♡ 收藏'}</button>
            <label class="compare-check-label">
              <input
                type="checkbox"
                data-action="toggle-compare"
                data-flight-id="${esc(f.id)}"
                ${isCompared ? 'checked' : ''}
              >
              <span>加入比較</span>
            </label>
          </div>
        </div>

        <div class="boarding-pass">
          <div class="bp-main">
            <div class="bp-route-row">
              <div class="bp-endpoint">
                <span class="bp-time">${esc(f.departTime)}</span>
                <span class="bp-airport">${esc(f.origin)} ${esc(getAirportCity(f.origin))}</span>
                <span class="bp-date-sub">去程 ${esc(activeDepartDate)}</span>
              </div>

              <div class="bp-path">
                <span class="bp-duration">${esc(formatDuration(f.durationMinutes))}</span>
                ${pathVisual}
                <span class="bp-stop-text">${esc(f.stopInfo)}</span>
              </div>

              <div class="bp-endpoint bp-endpoint--right">
                <span class="bp-time">${esc(f.arriveTime)}</span>
                <span class="bp-airport">${esc(f.destination)} ${esc(getAirportCity(f.destination))}</span>
                <span class="bp-date-sub">${activeReturnDate ? '回程 ' + esc(activeReturnDate) : '單程行程'}</span>
              </div>
            </div>

            <div class="bp-meta-row">
              <div class="bp-badges">
                <span class="luggage-pill ${(!f.checkedBaggageIncluded && !state.includeBaggage) ? 'is-carryon' : ''}">
                  ${luggageSvg}
                  <span>${esc(luggageText)}</span>
                </span>
                <span class="stamp-badge stamp-badge--${esc(levelMeta.variant)}">${esc(levelMeta.label)}</span>
                <span class="stamp-badge stamp-badge--direct">直飛免轉</span>
                ${isLcc ? '<span class="stamp-badge stamp-badge--baggage">廉價航空</span>' : ''}
              </div>
              <div class="sparkline-box" title="近 7 日單人參考票價走勢">
                ${sparklineHtml}
              </div>
            </div>
          </div>

          <div class="bp-divider" aria-hidden="true">
            <span class="bp-notch-top"></span>
            <span class="bp-notch-bottom"></span>
          </div>

          <div class="bp-stub">
            <div class="bp-price-stack">
              <span class="bp-provider-best">最低通路：${esc(best.offer.provider)}</span>
              ${showOriginal ? `<span class="bp-price-original">${esc(formatTwd(best.subtotal))}</span>` : ''}
              <span class="bp-price-final">${esc(formatTwd(best.finalTotal))}</span>
              <span class="bp-price-unit">${esc(priceUnitText)}</span>
              ${showOriginal ? `<span class="bp-discount-pill">優惠已省 ${esc(formatTwd(best.discountTotal))}</span>` : ''}
            </div>
            <div class="bp-stub-actions">
              <button
                type="button"
                class="sketch-btn sketch-btn--accent sketch-btn--sm"
                data-action="toggle-drawer"
                data-flight-id="${esc(f.id)}"
                aria-expanded="${isExpanded ? 'true' : 'false'}"
              >${isExpanded ? '收合旅行社報價 ▴' : `比價 ${item.offers.length} 家通路 ▾`}</button>
              <a
                class="sketch-btn sketch-btn--primary sketch-btn--sm"
                href="${esc(safeUrl(best.offer.deepLink))}"
                target="_blank"
                rel="noopener noreferrer"
              >前往核價 ↗</a>
            </div>
          </div>
        </div>

        <div class="agency-drawer ${isExpanded ? 'is-open' : ''}">
          <div class="agency-drawer-header">
            <h4 class="agency-drawer-title">🏢 航空官網 × 台灣旅行社報價比較（${item.offers.length} 家）</h4>
            <span class="agency-drawer-note">${esc(drawerNoteParts.join(' · '))}</span>
          </div>
          <div class="agency-list">
            ${agencyRowsHtml}
          </div>
        </div>
      </article>
    `;
  }

  function renderFlightResults() {
    const listEl = document.getElementById('flightList');
    const loadMoreEl = document.getElementById('loadMoreWrap');
    const countEl = document.getElementById('resultsCount');
    const tabCountEl = document.getElementById('tabCountFlights');
    const mobileSummaryEl = document.getElementById('mobileFilterSummary');

    const results = getFilteredAndSortedFlights();
    if (tabCountEl) tabCountEl.textContent = String(results.length);

    const originText = state.origin === 'ALL' ? '全台灣出發' : getAirportLabel(state.origin);
    let routeText = '';
    if (state.destination !== 'ALL') {
      routeText = `${originText} → ${getAirportLabel(state.destination)}`;
    } else if (state.regionFilter === '日本' && state.japanSubRegion !== 'ALL') {
      routeText = `${originText}・日本${state.japanSubRegion}直飛航點`;
    } else if (state.regionFilter !== 'ALL') {
      routeText = `${originText}・${state.regionFilter}直飛航點`;
    } else {
      routeText = `${originText}・全部直飛航點`;
    }

    const extraNotes = [];
    if (state.includeBaggage) extraNotes.push('已加計廉航托運');
    if (state.departDate !== DEFAULT_DEPART_DATE) extraNotes.push(`出發日 ${state.departDate}`);
    if (state.passengers > 1) extraNotes.push(`${state.passengers} 位旅客總價`);
    const noteSuffix = extraNotes.length > 0 ? `（${extraNotes.join('・')}）` : '';

    if (countEl) {
      countEl.innerHTML = `找到 <strong>${results.length}</strong> 班不中停直飛航班 · ${esc(routeText)}${esc(noteSuffix)}`;
    }
    if (mobileSummaryEl) {
      mobileSummaryEl.textContent = `${results.length} 班直飛${state.includeBaggage ? '・含托運' : ''}`;
    }

    if (results.length === 0) {
      const art = window.TravelArt ? window.TravelArt.emptyState() : '';
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-art">${art}</div>
          <h3 class="empty-state-title">找不到符合目前條件的直飛航班</h3>
          <p class="empty-state-desc">
            試著重設搜尋關鍵字、放寬預算上限，或切換回「全台灣出發／全部直飛航點」查看所有 64 個全球直飛目的地！
          </p>
          <button type="button" class="sketch-btn sketch-btn--accent" id="emptyResetBtn">
            ↺ 重設所有篩選與搜尋條件
          </button>
        </div>
      `;
      if (loadMoreEl) {
        loadMoreEl.classList.add('is-hidden');
        loadMoreEl.innerHTML = '';
      }
      const resetBtn = document.getElementById('emptyResetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          resetAllFilters(true);
        });
      }
      return;
    }

    const visibleItems = results.slice(0, state.visibleLimit);
    listEl.innerHTML = visibleItems
      .map(function (item) { return renderBoardingPassCard(item, 'search'); })
      .join('');

    if (loadMoreEl) {
      const remaining = results.length - visibleItems.length;
      if (remaining > 0) {
        loadMoreEl.classList.remove('is-hidden');
        loadMoreEl.innerHTML = `
          <button type="button" class="sketch-btn sketch-btn--secondary" id="loadMoreBtn">
            顯示更多直飛航班（還有 ${remaining} 班）▾
          </button>
          <button type="button" class="sketch-btn sketch-btn--ghost" id="showAllFlightsBtn">
            一次展開全部 (${results.length} 班)
          </button>
        `;
      } else {
        loadMoreEl.classList.add('is-hidden');
        loadMoreEl.innerHTML = '';
      }
    }
  }

  /* ========================================================================
     Rendering: Travel Agency Deals & Clearance Tab
     ======================================================================== */

  function renderDealsTab() {
    const regionWrap = document.getElementById('dealRegionFilters');
    const providerWrap = document.getElementById('dealProviderFilters');
    const gridEl = document.getElementById('dealsGrid');
    const tabCountEl = document.getElementById('tabCountDeals');
    const hintEl = document.getElementById('dealsCountHint');

    if (!appData || !gridEl) return;
    const allDeals = appData.deals || [];
    if (tabCountEl) tabCountEl.textContent = String(allDeals.length);

    const regions = ['ALL'].concat(
      Array.from(new Set(allDeals.map(function (d) { return d.region; })))
    );
    const providers = ['ALL'].concat(
      Array.from(new Set(allDeals.map(function (d) { return d.providerId; })))
    );

    regionWrap.innerHTML =
      '<span class="sort-label">地區：</span>' +
      regions
        .map(function (r) {
          const label = r === 'ALL' ? '全部地區' : r;
          const active = state.dealRegion === r ? 'is-active' : '';
          return `<button type="button" class="filter-chip ${active}" data-deal-region="${esc(r)}">${esc(label)}</button>`;
        })
        .join('');

    providerWrap.innerHTML =
      '<span class="sort-label">旅行社：</span>' +
      providers
        .map(function (pid) {
          const label = pid === 'ALL' ? '全部通路' : (PROVIDER_LABELS[pid] || pid);
          const active = state.dealProvider === pid ? 'is-active' : '';
          return `<button type="button" class="filter-chip ${active}" data-deal-provider="${esc(pid)}">${esc(label)}</button>`;
        })
        .join('');

    const filtered = allDeals.filter(function (d) {
      if (state.dealRegion !== 'ALL' && d.region !== state.dealRegion) return false;
      if (state.dealProvider !== 'ALL' && d.providerId !== state.dealProvider) return false;
      return true;
    });

    if (hintEl) {
      hintEl.textContent = `顯示 ${filtered.length} / ${allDeals.length} 筆公開特價與計畫機票情報（涵蓋台北・台中・高雄與歐美紐澳）`;
    }

    if (filtered.length === 0) {
      const art = window.TravelArt ? window.TravelArt.emptyState() : '';
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-art">${art}</div>
          <h3 class="empty-state-title">此篩選條件目前沒有特價情報</h3>
          <p class="empty-state-desc">點擊下方按鈕即可瀏覽全部地區與台灣旅行社清倉計畫票。</p>
          <button type="button" class="sketch-btn sketch-btn--accent" id="resetDealsFilterBtn">顯示全部特價情報</button>
        </div>
      `;
      const btn = document.getElementById('resetDealsFilterBtn');
      if (btn) {
        btn.addEventListener('click', function () {
          state.dealRegion = 'ALL';
          state.dealProvider = 'ALL';
          renderDealsTab();
        });
      }
      return;
    }

    const art = window.TravelArt;
    gridEl.innerHTML = filtered
      .map(function (d) {
        const savings = Math.max(0, (Number(d.originalPrice) || 0) - (Number(d.price) || 0));
        const pct = d.originalPrice > 0 ? Math.round((savings / d.originalPrice) * 100) : 0;
        const ribbonLabel = pct >= 10 ? `省${pct}%` : '特惠';
        const ribbonSvg = art ? art.dealRibbon(ribbonLabel) : '';
        const highlightsHtml = (d.highlights || [])
          .map(function (h) { return `<span class="deal-highlight-tag">✦ ${esc(h)}</span>`; })
          .join('');

        return `
          <article class="deal-card">
            <span class="tape-strip" aria-hidden="true"></span>
            <div class="deal-card-top-stripe" aria-hidden="true"></div>
            <div class="deal-ribbon-wrap" aria-hidden="true">${ribbonSvg}</div>
            <div class="deal-body">
              <div class="deal-meta-top">
                <span class="deal-region-pill">${esc(d.region)}</span>
                <span class="provider-pill provider-pill--${esc(d.providerId)}">${esc(d.provider)}</span>
              </div>
              <h3 class="deal-title">${esc(d.title)}</h3>
              <div class="deal-route">✈ ${esc(d.route)}</div>
              <div class="deal-highlights">${highlightsHtml}</div>
              <div class="deal-dates">
                <span>🗓️ 適用出發：${esc(d.travelPeriod)}</span>
                <span>⏳ 優惠截止：${esc(d.validUntil)}（查核日 ${esc(d.retrievedAt)}）</span>
              </div>
              <div class="deal-footer">
                <div class="deal-price-box">
                  <span class="deal-original-price">原價 ${esc(formatTwd(d.originalPrice))}</span>
                  <div>
                    <span class="deal-sale-price">${esc(formatTwd(d.price))}</span>
                    ${savings > 0 ? `<span class="deal-save-badge">省 ${esc(formatTwd(savings))}</span>` : ''}
                  </div>
                </div>
                <a
                  class="sketch-btn sketch-btn--primary sketch-btn--sm"
                  href="${esc(safeUrl(d.sourceUrl))}"
                  target="_blank"
                  rel="noopener noreferrer"
                >前往活動頁 ↗</a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ========================================================================
     Rendering: Saved Favorites Tab
     ======================================================================== */

  function renderFavoritesTab() {
    const listEl = document.getElementById('favoritesList');
    const tabCountEl = document.getElementById('tabCountFavorites');
    const clearBtn = document.getElementById('clearFavoritesBtn');

    const favFlights = appData.flights
      .filter(function (f) { return state.favorites.has(f.id); })
      .map(function (f) { return evaluateFlight(f, false); });

    if (tabCountEl) tabCountEl.textContent = String(favFlights.length);
    if (clearBtn) clearBtn.classList.toggle('is-hidden', favFlights.length === 0);

    if (!listEl) return;

    if (favFlights.length === 0) {
      const art = window.TravelArt ? window.TravelArt.emptyState() : '';
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-art">${art}</div>
          <h3 class="empty-state-title">你的收藏手帳還是空白的</h3>
          <p class="empty-state-desc">在航班登機證卡片右上角點擊「♡ 收藏」，就能把心儀航班存進這本旅行手帳（自動保存在瀏覽器中）。</p>
          <button type="button" class="sketch-btn sketch-btn--accent" id="goToSearchFromFavBtn">🎫 前往比價找機票</button>
        </div>
      `;
      const btn = document.getElementById('goToSearchFromFavBtn');
      if (btn) {
        btn.addEventListener('click', function () {
          switchTab('flights');
        });
      }
      return;
    }

    listEl.innerHTML = favFlights
      .map(function (item) { return renderBoardingPassCard(item, 'favorites'); })
      .join('');
  }

  /* ========================================================================
     Rendering: Floating Compare Tray & Travel Notebook Modal
     ======================================================================== */

  function renderCompareTray() {
    const tray = document.getElementById('compareTray');
    const itemsEl = document.getElementById('compareTrayItems');
    const openBtn = document.getElementById('openCompareModalBtn');

    if (!tray || !itemsEl) return;

    const selected = state.compareIds
      .map(function (id) {
        return appData.flights.find(function (f) { return f.id === id; });
      })
      .filter(Boolean);

    tray.classList.toggle('is-visible', selected.length > 0);

    itemsEl.innerHTML =
      `<span style="font-size:0.84rem;font-weight:800;">📋 已選比較 (${selected.length}/${MAX_COMPARE_COUNT})：</span>` +
      selected
        .map(function (f) {
          const fn = getFlightNumber(f);
          return `
            <span class="compare-tray-chip">
              <span>${esc(f.airlineCode)} ${esc(fn)} (${esc(f.origin)}→${esc(f.destination)})</span>
              <button
                type="button"
                class="compare-tray-remove"
                data-remove-compare="${esc(f.id)}"
                aria-label="移除 ${esc(fn)}"
              >×</button>
            </span>
          `;
        })
        .join('');

    if (openBtn) {
      openBtn.textContent = `開始並排比較 (${selected.length})`;
    }
  }

  function renderCompareModalBody() {
    const bodyEl = document.getElementById('compareModalBody');
    if (!bodyEl) return;

    const items = state.compareIds
      .map(function (id) {
        const f = appData.flights.find(function (fl) { return fl.id === id; });
        return f ? evaluateFlight(f, false) : null;
      })
      .filter(Boolean);

    if (items.length === 0) {
      bodyEl.innerHTML = '<p>尚未選取任何航班。</p>';
      return;
    }

    const lowestTotal = Math.min.apply(
      null,
      items.map(function (it) { return it.best.finalTotal; })
    );
    const fastestDur = Math.min.apply(
      null,
      items.map(function (it) { return it.flight.durationMinutes; })
    );
    const art = window.TravelArt;

    bodyEl.innerHTML = `
      <div class="compare-grid">
        ${items
          .map(function (it) {
            const f = it.flight;
            const best = it.best;
            const fn = getFlightNumber(f);
            const isCheapest = best.finalTotal === lowestTotal;
            const isFastest = f.durationMinutes === fastestDur;
            const stampHtml = isCheapest && art
              ? art.stampBadge('本組最低', 'low')
              : (isFastest && art ? art.stampBadge('最快抵達', 'direct') : '');
            const bagDesc = f.checkedBaggageIncluded
              ? (f.baggageNote ? f.baggageNote : `免費含 ${f.checkedBaggageKg}kg 托運`)
              : `僅手提 ${f.carryOnKg}kg（20kg托運 +${formatTwd(best.rawAddonSingle)}）`;

            return `
              <div class="compare-col-card ${isCheapest ? 'is-winner' : ''}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div>
                    <div style="font-weight:900;font-size:1.02rem;">${esc(f.airline)} ${esc(fn)}</div>
                    <div style="font-size:0.8rem;color:var(--ink-soft);font-weight:700;">
                      ${esc(getAirportLabel(f.origin))} → ${esc(getAirportLabel(f.destination))}
                    </div>
                  </div>
                  ${stampHtml ? `<div style="flex-shrink:0">${stampHtml}</div>` : ''}
                </div>

                <ul class="compare-metric-list">
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">預估總價 (${state.passengers}人)</span>
                    <span class="compare-metric-val" style="color:var(--coral-deep);font-size:1.1rem;">${esc(formatTwd(best.finalTotal))}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">每人平均</span>
                    <span class="compare-metric-val">${esc(formatTwd(best.finalPerPerson))}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">最低報價通路</span>
                    <span class="compare-metric-val">${esc(best.offer.provider)}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">套用優惠折抵</span>
                    <span class="compare-metric-val">${best.discountTotal > 0 ? '-' + esc(formatTwd(best.discountTotal)) : '無'}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">起降時間</span>
                    <span class="compare-metric-val">${esc(f.departTime)} – ${esc(f.arriveTime)}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">飛行時間</span>
                    <span class="compare-metric-val">${esc(formatDuration(f.durationMinutes))}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">直飛航線</span>
                    <span class="compare-metric-val">${esc(f.stopInfo)}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">行李規定</span>
                    <span class="compare-metric-val">${esc(bagDesc)}</span>
                  </li>
                  <li class="compare-metric-row">
                    <span class="compare-metric-label">執飛機型</span>
                    <span class="compare-metric-val">${esc(f.aircraft)}</span>
                  </li>
                </ul>

                <div class="sparkline-box" style="justify-content:center;">
                  ${art ? art.sparklineSvg(f.priceHistory, best.finalPerPerson) : ''}
                </div>

                <a
                  class="sketch-btn sketch-btn--primary sketch-btn--sm"
                  href="${esc(safeUrl(best.offer.deepLink))}"
                  target="_blank"
                  rel="noopener noreferrer"
                >前往 ${esc(best.offer.provider)} 核價 ↗</a>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function openCompareModal() {
    if (state.compareIds.length === 0) {
      showToast('請先勾選 1–3 班機票再進行並排比較');
      return;
    }
    renderCompareModalBody();
    const overlay = document.getElementById('compareModalOverlay');
    if (overlay) overlay.classList.add('is-open');
  }

  function closeCompareModal() {
    const overlay = document.getElementById('compareModalOverlay');
    if (overlay) overlay.classList.remove('is-open');
  }

  /* ========================================================================
     View Switching, Origin Change & Full Render Orchestration
     ======================================================================== */

  function applyOriginChange(nextOrigin) {
    state.origin = nextOrigin;
    state.visibleLimit = DEFAULT_PAGE_LIMIT;
    state.selectedAirlines.clear();

    const reachable = getReachableDestinations(nextOrigin);
    if (
      state.destination !== 'ALL' &&
      !reachable.some(function (it) { return it.airport.code === state.destination; })
    ) {
      state.destination = 'ALL';
      showToast(`已切換至 ${getAirportCity(nextOrigin)} 出發，顯示所有可直飛航點`);
    } else if (nextOrigin !== 'ALL') {
      showToast(`已切換出發地：${getAirportLabel(nextOrigin)}`);
    }

    if (
      state.regionFilter !== 'ALL' &&
      !reachable.some(function (it) { return it.airport.region === state.regionFilter; })
    ) {
      state.regionFilter = 'ALL';
      state.japanSubRegion = 'ALL';
    } else if (state.regionFilter !== '日本') {
      state.japanSubRegion = 'ALL';
    }

    syncSearchControlsToState();
    renderAll();
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.getElementById('viewFlights').classList.toggle('is-hidden', tabName !== 'flights');
    document.getElementById('viewDeals').classList.toggle('is-hidden', tabName !== 'deals');
    document.getElementById('viewFavorites').classList.toggle('is-hidden', tabName !== 'favorites');

    if (tabName === 'deals') renderDealsTab();
    if (tabName === 'favorites') renderFavoritesTab();
    syncUrlParams();
  }

  function resetAllFilters(resetRouteToo) {
    state.includeBaggage = false;
    state.airlineTypeFilter = 'all';
    state.timeFilter = 'all';
    state.maxPrice = sliderMaxPrice;
    state.selectedAirlines.clear();
    state.selectedProviders.clear();
    state.sortBy = 'price';
    state.visibleLimit = DEFAULT_PAGE_LIMIT;
    if (resetRouteToo) {
      state.origin = 'ALL';
      state.destination = 'ALL';
      state.regionFilter = 'ALL';
      state.japanSubRegion = 'ALL';
      state.destSearchQuery = '';
      syncSearchControlsToState();
    } else {
      document.getElementById('includeBaggageToggle').checked = false;
    }
    renderAll();
    showToast('已重設所有篩選條件');
  }

  function renderAll() {
    renderOriginQuickPills();
    renderDestExplorer();
    renderDateStrip();
    renderPromoBar();
    renderSidebarFilterOptions();
    renderFlightResults();
    renderDealsTab();
    renderFavoritesTab();
    renderCompareTray();

    const modalOpen = document.getElementById('compareModalOverlay').classList.contains('is-open');
    if (modalOpen) renderCompareModalBody();

    syncUrlParams();
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */

  function handleCardDelegatedClick(e) {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const flightId = actionEl.dataset.flightId;
    if (!flightId) return;

    if (action === 'toggle-drawer') {
      if (state.expandedFlightIds.has(flightId)) {
        state.expandedFlightIds.delete(flightId);
      } else {
        state.expandedFlightIds.add(flightId);
      }
      renderFlightResults();
      renderFavoritesTab();
    } else if (action === 'toggle-fav') {
      if (state.favorites.has(flightId)) {
        state.favorites.delete(flightId);
        showToast('已從收藏清單移除');
      } else {
        state.favorites.add(flightId);
        showToast('♥ 已加入我的收藏清單');
      }
      saveFavorites();
      renderFlightResults();
      renderFavoritesTab();
    }
  }

  function handleCardDelegatedChange(e) {
    const target = e.target;
    if (!target || target.dataset.action !== 'toggle-compare') return;
    const flightId = target.dataset.flightId;
    if (!flightId) return;

    if (target.checked) {
      if (state.compareIds.length >= MAX_COMPARE_COUNT) {
        target.checked = false;
        showToast(`最多同時並排比較 ${MAX_COMPARE_COUNT} 班航班`);
        return;
      }
      if (!state.compareIds.includes(flightId)) {
        state.compareIds.push(flightId);
      }
    } else {
      state.compareIds = state.compareIds.filter(function (id) { return id !== flightId; });
    }

    renderFlightResults();
    renderFavoritesTab();
    renderCompareTray();
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.tab);
      });
    });

    // Trip type toggle
    document.querySelectorAll('.trip-type-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tripType = btn.dataset.tripType;
        syncSearchControlsToState();
        renderAll();
      });
    });

    // Origin quick pills
    document.getElementById('originQuickPills').addEventListener('click', function (e) {
      const pill = e.target.closest('[data-origin-pill]');
      if (!pill) return;
      applyOriginChange(pill.dataset.originPill);
    });

    // Search form controls
    document.getElementById('originSelect').addEventListener('change', function (e) {
      applyOriginChange(e.target.value);
    });

    document.getElementById('destSelect').addEventListener('change', function (e) {
      state.destination = e.target.value;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      state.selectedAirlines.clear();
      if (state.destination !== 'ALL') {
        const ap = airportMap.get(state.destination);
        if (ap && ap.region) {
          state.regionFilter = ap.region;
          if (ap.region !== '日本' || (state.japanSubRegion !== 'ALL' && ap.subRegion !== state.japanSubRegion)) {
            state.japanSubRegion = 'ALL';
          }
        }
      }
      renderAll();
    });

    document.getElementById('departDateInput').addEventListener('change', function (e) {
      const val = e.target.value;
      if (!val) return;
      state.departDate = val;
      if (state.returnDate <= state.departDate) {
        state.returnDate = addDays(state.departDate, 5);
        document.getElementById('returnDateInput').value = state.returnDate;
      }
      renderAll();
    });

    document.getElementById('returnDateInput').addEventListener('change', function (e) {
      if (!e.target.value) return;
      state.returnDate = e.target.value;
      renderAll();
    });

    document.getElementById('passengersSelect').addEventListener('change', function (e) {
      const val = parseInt(e.target.value, 10);
      state.passengers = Number.isFinite(val) ? Math.min(6, Math.max(1, val)) : 1;
      renderAll();
    });

    // Search form submit
    document.getElementById('searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.origin = document.getElementById('originSelect').value;
      state.destination = document.getElementById('destSelect').value;
      state.departDate = document.getElementById('departDateInput').value || DEFAULT_DEPART_DATE;
      state.returnDate = document.getElementById('returnDateInput').value || DEFAULT_RETURN_DATE;
      state.passengers = parseInt(document.getElementById('passengersSelect').value, 10) || 1;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
      showToast('已更新直飛航班比價結果');
    });

    // Region tabs inside Destination Explorer
    document.getElementById('regionTabs').addEventListener('click', function (e) {
      const tab = e.target.closest('[data-region-tab]');
      if (!tab) return;
      state.regionFilter = tab.dataset.regionTab;
      state.japanSubRegion = 'ALL';
      state.destination = 'ALL';
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      state.selectedAirlines.clear();
      syncSearchControlsToState();
      renderAll();
    });

    // Japan 9 sub-region pills
    const jpSubTabsEl = document.getElementById('japanSubRegionTabs');
    if (jpSubTabsEl) {
      jpSubTabsEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-jp-sub]');
        if (!btn) return;
        state.japanSubRegion = btn.dataset.jpSub;
        state.destination = 'ALL';
        state.visibleLimit = DEFAULT_PAGE_LIMIT;
        state.selectedAirlines.clear();
        syncSearchControlsToState();
        renderAll();
      });
    }

    // Destination keyword live search
    document.getElementById('destSearchInput').addEventListener('input', function (e) {
      state.destSearchQuery = e.target.value || '';
      state.destination = 'ALL';
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      document.getElementById('destSelect').value = 'ALL';
      renderAll();
    });

    // Destination bubble grid click
    document.getElementById('destBubbleGrid').addEventListener('click', function (e) {
      const bubble = e.target.closest('[data-dest-bubble]');
      if (!bubble) return;
      const code = bubble.dataset.destBubble;
      state.destination = state.destination === code ? 'ALL' : code;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      state.selectedAirlines.clear();
      document.getElementById('destSelect').value = state.destination;
      renderAll();
    });

    // Flagship airline quick pills
    document.getElementById('airlineQuickPills').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-quick-airline]');
      if (!chip) return;
      const code = chip.dataset.quickAirline;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      if (code === 'ALL') {
        state.selectedAirlines.clear();
      } else if (state.selectedAirlines.has(code)) {
        state.selectedAirlines.delete(code);
      } else {
        state.selectedAirlines.add(code);
      }
      renderAll();
    });

    // Load more / Show all pagination
    document.getElementById('loadMoreWrap').addEventListener('click', function (e) {
      if (e.target.closest('#loadMoreBtn')) {
        state.visibleLimit += LOAD_MORE_STEP;
        renderFlightResults();
      } else if (e.target.closest('#showAllFlightsBtn')) {
        state.visibleLimit = 9999;
        renderFlightResults();
      }
    });

    // Price calendar strip clicks
    document.getElementById('dateStrip').addEventListener('click', function (e) {
      const note = e.target.closest('[data-date]');
      if (!note) return;
      state.departDate = note.dataset.date;
      if (state.returnDate <= state.departDate) {
        state.returnDate = addDays(state.departDate, 5);
      }
      syncSearchControlsToState();
      renderAll();
      showToast(`已切換出發日期：${state.departDate}`);
    });

    // Promo chips
    document.getElementById('promoChips').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-promo-id]');
      if (!chip) return;
      const pid = chip.dataset.promoId;
      state.promoError = '';
      if (state.activePromoId === pid) {
        state.activePromoId = null;
        document.getElementById('promoCodeInput').value = '';
      } else {
        state.activePromoId = pid;
        const p = getActivePromo();
        document.getElementById('promoCodeInput').value = p && p.code ? p.code : '';
      }
      renderAll();
    });

    document.getElementById('clearPromoBtn').addEventListener('click', function () {
      state.activePromoId = null;
      state.promoError = '';
      document.getElementById('promoCodeInput').value = '';
      renderAll();
    });

    // Manual promo code input
    document.getElementById('promoCodeForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = document.getElementById('promoCodeInput');
      const code = String(input.value || '').trim().toUpperCase();
      if (!code) {
        state.activePromoId = null;
        state.promoError = '';
        renderAll();
        return;
      }
      const match = appData.promos.find(function (p) {
        return p.code && p.code.toUpperCase() === code;
      });
      if (match) {
        state.activePromoId = match.id;
        state.promoError = '';
        showToast(`✓ 已套用折扣碼 ${match.code}`);
      } else {
        state.promoError = `找不到折扣碼「${code}」，可嘗試上方優惠代碼（如 WEDFLY300、MEGA800、DBSFLY900、26HSFIT1）`;
      }
      renderAll();
    });

    // Mobile filter drawer toggle
    const sidebar = document.getElementById('filterSidebar');
    const mobileToggle = document.getElementById('mobileFilterToggle');
    const filterClose = document.getElementById('filterCloseBtn');

    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener('click', function () {
        const isOpen = sidebar.classList.toggle('is-open');
        mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }
    if (filterClose && sidebar) {
      filterClose.addEventListener('click', function () {
        sidebar.classList.remove('is-open');
        if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
      });
    }

    // Checked baggage switch
    document.getElementById('includeBaggageToggle').addEventListener('change', function (e) {
      state.includeBaggage = Boolean(e.target.checked);
      renderAll();
      showToast(state.includeBaggage ? '🧳 已切換：含 20kg 托運行李總價並重排' : '已切換：依基本含稅票價排序');
    });

    // Airline type filter (direct only)
    document.getElementById('airlineTypeFilterGroup').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-airline-type]');
      if (!btn) return;
      state.airlineTypeFilter = btn.dataset.airlineType;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
    });

    // Departure time filter
    document.getElementById('timeFilterGroup').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-time]');
      if (!btn) return;
      state.timeFilter = btn.dataset.time;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
    });

    // Max price slider
    document.getElementById('maxPriceRange').addEventListener('input', function (e) {
      state.maxPrice = parseInt(e.target.value, 10) || sliderMaxPrice;
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
    });

    // Airline checkboxes
    document.getElementById('airlineFilterList').addEventListener('change', function (e) {
      const cb = e.target;
      const code = cb && cb.dataset ? cb.dataset.filterAirline : null;
      if (!code) return;
      if (cb.checked) state.selectedAirlines.add(code);
      else state.selectedAirlines.delete(code);
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
    });

    // Provider checkboxes
    document.getElementById('providerFilterList').addEventListener('change', function (e) {
      const cb = e.target;
      const pid = cb && cb.dataset ? cb.dataset.filterProvider : null;
      if (!pid) return;
      if (cb.checked) state.selectedProviders.add(pid);
      else state.selectedProviders.delete(pid);
      state.visibleLimit = DEFAULT_PAGE_LIMIT;
      renderAll();
    });

    // Reset filters
    document.getElementById('resetFiltersBtn').addEventListener('click', function () {
      resetAllFilters(false);
    });

    // Sort pills
    document.querySelectorAll('.sort-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sortBy = btn.dataset.sort;
        renderAll();
      });
    });

    // Delegated card actions (both main list & favorites list)
    ['flightList', 'favoritesList'].forEach(function (listId) {
      const el = document.getElementById(listId);
      if (!el) return;
      el.addEventListener('click', handleCardDelegatedClick);
      el.addEventListener('change', handleCardDelegatedChange);
    });

    // Deals tab filters
    document.getElementById('dealRegionFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-deal-region]');
      if (!btn) return;
      state.dealRegion = btn.dataset.dealRegion;
      renderDealsTab();
    });

    document.getElementById('dealProviderFilters').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-deal-provider]');
      if (!btn) return;
      state.dealProvider = btn.dataset.dealProvider;
      renderDealsTab();
    });

    // Clear all favorites
    document.getElementById('clearFavoritesBtn').addEventListener('click', function () {
      state.favorites.clear();
      saveFavorites();
      renderFlightResults();
      renderFavoritesTab();
      showToast('已清空所有收藏航班');
    });

    // Compare tray controls
    document.getElementById('compareTrayItems').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove-compare]');
      if (!btn) return;
      const fid = btn.dataset.removeCompare;
      state.compareIds = state.compareIds.filter(function (id) { return id !== fid; });
      renderFlightResults();
      renderFavoritesTab();
      renderCompareTray();
    });

    document.getElementById('clearCompareBtn').addEventListener('click', function () {
      state.compareIds = [];
      renderFlightResults();
      renderFavoritesTab();
      renderCompareTray();
    });

    document.getElementById('openCompareModalBtn').addEventListener('click', openCompareModal);
    document.getElementById('closeCompareModalBtn').addEventListener('click', closeCompareModal);
    document.getElementById('compareModalOverlay').addEventListener('click', function (e) {
      if (e.target === e.currentTarget) closeCompareModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeCompareModal();
    });

    const exportBtn = document.getElementById('exportHtmlBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', exportStandaloneHtml);
    }
    const shareBtn = document.getElementById('copyShareLinkBtn');
    if (shareBtn) {
      shareBtn.addEventListener('click', copyShareLink);
    }
  }

  /* ========================================================================
     Export Standalone HTML & Shareable Filter Link
     ======================================================================== */

  async function buildStandaloneHtmlFromSource() {
    if (initialStandaloneDocHtml) {
      return initialStandaloneDocHtml;
    }

    const responses = await Promise.all([
      fetch('./index.html', { cache: 'no-store' }),
      fetch('./assets/styles.css', { cache: 'no-store' }),
      fetch('./assets/illustrations.js', { cache: 'no-store' }),
      fetch('./data/flights_data.json', { cache: 'no-store' }),
      fetch('./app.js', { cache: 'no-store' })
    ]);

    responses.forEach(function (res, i) {
      if (!res.ok) throw new Error('資源讀取失敗 (' + i + '): HTTP ' + res.status);
    });

    const texts = await Promise.all(responses.map(function (r) { return r.text(); }));
    const indexText = texts[0];
    const cssText = texts[1];
    const illustText = texts[2];
    const dataText = texts[3];
    const appText = texts[4];

    const dataObj = JSON.parse(dataText);
    const safeJson = JSON.stringify(dataObj).replace(/<\//g, '<\\/');

    const styleRegex = new RegExp('<li' + 'nk[^>]+styles\\.css[^>]*>', 'i');
    const scriptsRegex = new RegExp(
      '<scr' + 'ipt[^>]+illustrations\\.js[^>]*><\\/scr' + 'ipt>\\s*<scr' + 'ipt[^>]+app\\.js[^>]*><\\/scr' + 'ipt>',
      'i'
    );

    const styleBlock = '<' + 'style>\n' + cssText + '\n</' + 'style>';
    const bundleBlock =
      '<' + 'script>\n' + illustText + '\n</' + 'script>\n  ' +
      '<' + 'script>\nwindow.EMBEDDED_FLIGHT_DATA = ' + safeJson + ';\n</' + 'script>\n  ' +
      '<' + 'script>\n' + appText + '\n</' + 'script>';

    let outHtml = indexText.replace(styleRegex, function () { return styleBlock; });
    outHtml = outHtml.replace(scriptsRegex, function () { return bundleBlock; });
    return outHtml;
  }

  async function exportStandaloneHtml() {
    const btn = document.getElementById('exportHtmlBtn');
    const prevLabel = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ 打包中…';
    }
    try {
      const html = await buildStandaloneHtmlFromSource();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'tw-flight-compare.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(blobUrl);
      }, 4000);
      showToast('📤 已匯出獨立網頁 tw-flight-compare.html！雙擊可離線開啟，或拖曳至 Netlify Drop 即可獲得公開連結');
    } catch (err) {
      showToast('匯出失敗：' + (err && err.message ? err.message : '無法建立獨立網頁'));
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevLabel || '📤 匯出離線網頁';
      }
    }
  }

  function buildShareQueryString() {
    const params = new URLSearchParams();
    params.set('origin', state.origin);
    params.set('dest', state.destination);
    if (state.regionFilter !== 'ALL') params.set('region', state.regionFilter);
    if (state.regionFilter === '日本' && state.japanSubRegion !== 'ALL') {
      params.set('jpSub', state.japanSubRegion);
    }
    params.set('trip', state.tripType);
    params.set('depart', state.departDate);
    if (state.tripType === 'roundtrip') {
      params.set('return', state.returnDate);
    }
    params.set('pax', String(state.passengers));
    if (state.includeBaggage) params.set('bag', '1');
    if (state.sortBy !== 'price') params.set('sort', state.sortBy);
    if (state.activePromoId) params.set('promo', state.activePromoId);
    if (state.activeTab !== 'flights') params.set('tab', state.activeTab);
    return '?' + params.toString();
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  async function copyShareLink() {
    syncUrlParams();
    const loc = window.location;
    const isHttp = loc && (loc.protocol === 'http:' || loc.protocol === 'https:');
    const shareText = isHttp
      ? loc.href
      : ((loc ? loc.href.split('?')[0] : '') + buildShareQueryString());

    const copied = await copyTextSafe(shareText);
    const host = loc ? String(loc.hostname || '').toLowerCase() : '';
    const isPublicHost = isHttp && host && host !== 'localhost' && host !== '127.0.0.1' && host !== '0.0.0.0';

    if (copied) {
      if (isPublicHost) {
        showToast('🔗 已複製分享網址！朋友點開即可看到目前的航點與篩選條件');
      } else {
        showToast('🔗 已複製目前篩選參數（要分享給他人直接使用，請點「📤 匯出離線網頁」並免費託管至 Netlify Drop）');
      }
    } else {
      showToast('🔗 篩選連結：' + shareText);
    }
  }

  /* ========================================================================
     Data Loader & Bootstrap
     ======================================================================== */

  async function loadFlightData() {
    if (typeof window !== 'undefined' && window.EMBEDDED_FLIGHT_DATA) {
      return window.EMBEDDED_FLIGHT_DATA;
    }
    const resp = await fetch('./data/flights_data.json', { cache: 'no-store' });
    if (!resp.ok) {
      throw new Error('HTTP ' + resp.status);
    }
    return await resp.json();
  }

  async function init() {
    try {
      if (typeof window !== 'undefined' && window.EMBEDDED_FLIGHT_DATA && !initialStandaloneDocHtml) {
        initialStandaloneDocHtml =
          '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n' +
          document.head.innerHTML +
          '\n</head>\n<body>\n' +
          document.body.innerHTML +
          '\n</body>\n</html>\n';
      }

      appData = await loadFlightData();
      if (appData.meta) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(appData.meta.defaultDepartDate || '')) {
          DEFAULT_DEPART_DATE = appData.meta.defaultDepartDate;
          state.departDate = DEFAULT_DEPART_DATE;
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(appData.meta.defaultReturnDate || '')) {
          DEFAULT_RETURN_DATE = appData.meta.defaultReturnDate;
          state.returnDate = DEFAULT_RETURN_DATE;
        }
      }
      airportMap = new Map(
        (appData.airports || []).map(function (a) { return [a.code, a]; })
      );

      configurePriceSliderBounds();
      loadFavorites();
      readUrlParams();
      renderIllustrationsAndMeta();
      populateOriginSelect();
      syncSearchControlsToState();
      bindEvents();
      switchTab(state.activeTab);
      renderAll();
    } catch (err) {
      const listEl = document.getElementById('flightList');
      if (listEl) {
        listEl.innerHTML = `
          <div class="empty-state">
            <h3 class="empty-state-title">航班資料載入失敗</h3>
            <p class="empty-state-desc">請透過本機 HTTP 伺服器開啟此頁面，或改用獨立單檔版（flight_compare_prototype.html）。錯誤訊息：${esc(err && err.message)}</p>
          </div>
        `;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
