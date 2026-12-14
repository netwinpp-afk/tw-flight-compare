/* ==========================================================================
   手繪卡通旅行 SVG 插畫庫 (window.TravelArt)
   Zero external assets — crisp hand-drawn cartoon ink SVGs
   ========================================================================== */

(function (global) {
  'use strict';

  const INK = '#2B241D';

  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * 1. Panoramic cartoon hand-drawn travel scene for Hero Banner
   * Features: chunky smiling airplane, looping dashed flight trail, puffy clouds,
   * Mt. Fuji, Tokyo Tower, Taipei 101 hint, sun with hand-drawn rays,
   * vintage travel suitcase with stickers, and compass.
   */
  function heroScene() {
    return `
<svg viewBox="0 0 640 230" width="640" height="230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="卡通手繪旅行場景：小飛機飛越富士山、東京鐵塔與手繪行李箱">
  <defs>
    <clipPath id="heroGroundClip">
      <rect x="0" y="0" width="640" height="230" rx="14" />
    </clipPath>
  </defs>

  <g clip-path="url(#heroGroundClip)" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <!-- Cheerful Hand-Drawn Sun -->
    <g transform="translate(556, 46)">
      <circle cx="0" cy="0" r="24" fill="#FFD166" stroke-width="3" />
      <circle cx="-6" cy="-5" r="5" fill="#FFF3C7" stroke="none" />
      <path d="M0 -34 V-42 M0 34 V42 M-34 0 H-42 M34 0 H42 M-24 -24 L-30 -30 M24 -24 L30 -30 M-24 24 L-30 30 M24 24 L30 30" stroke="${INK}" stroke-width="2.8" />
    </g>

    <!-- Drifting Puffy Clouds -->
    <g class="anim-cloud">
      <path d="M46 66 C40 66 36 58 42 52 C40 42 52 34 62 40 C68 30 88 30 92 42 C104 42 108 56 98 64 C96 66 90 66 86 66 Z" fill="#FFFFFF" stroke-width="2.8" />
      <path d="M52 60 Q72 63 92 59" fill="none" stroke="#B8E0FA" stroke-width="3" />
    </g>

    <g class="anim-cloud-slow">
      <path d="M372 52 C366 52 363 45 369 40 C368 31 380 25 388 31 C395 22 414 23 417 34 C428 34 432 47 422 52 Z" fill="#FFFFFF" stroke-width="2.6" />
      <path d="M376 47 Q397 50 417 46" fill="none" stroke="#B8E0FA" stroke-width="2.8" />
    </g>

    <g class="anim-cloud">
      <path d="M236 106 C231 106 228 100 233 96 C233 88 244 84 251 89 C257 82 272 84 274 93 C283 93 285 103 277 106 Z" fill="#FFFFFF" stroke-width="2.4" />
    </g>

    <!-- Rolling Pastel Hills & Horizon -->
    <path d="M-10 202 Q115 154 248 186 T510 184 Q585 168 652 192 L652 240 L-10 240 Z" fill="#B5E5CF" stroke-width="3" />
    <path d="M-10 218 Q180 184 358 205 T652 204 L652 240 L-10 240 Z" fill="#F4DFB6" stroke-width="3" />

    <!-- Hand-Drawn Mt. Fuji -->
    <g transform="translate(155, 118)">
      <path d="M0 66 Q38 42 58 6 Q70 2 82 6 Q102 42 142 66 Z" fill="#6BB6E8" stroke-width="3" />
      <path d="M58 6 Q70 2 82 6 Q88 18 96 28 L84 22 L76 31 L68 22 L58 30 L48 24 Q53 16 58 6 Z" fill="#FFFFFF" stroke-width="2.6" />
      <!-- Cute cherry blossom puffs near Fuji -->
      <circle cx="14" cy="60" r="10" fill="#FFB5C2" stroke-width="2.4" />
      <circle cx="28" cy="64" r="8" fill="#FFD1DC" stroke-width="2.2" />
    </g>

    <!-- Hand-Drawn Tokyo Tower -->
    <g transform="translate(332, 92)">
      <path d="M22 0 L26 24 L36 74 L46 92 L32 92 L28 78 L16 78 L12 92 L-2 92 L8 74 L18 24 Z" fill="#FF6B57" stroke-width="2.8" />
      <path d="M16 32 H28 M12 50 H32 M9 66 H35" stroke="#FFFFFF" stroke-width="4" />
      <path d="M16 32 H28 M12 50 H32 M9 66 H35" stroke="${INK}" stroke-width="2" />
      <rect x="13" y="42" width="18" height="8" rx="2" fill="#FFFFFF" stroke-width="2.2" />
      <line x1="22" y1="-12" x2="22" y2="2" stroke-width="2.6" />
    </g>

    <!-- Taipei 101 Inspired Silhouette on Left -->
    <g transform="translate(64, 108)">
      <path d="M14 0 L14 14 M8 14 H20 L23 28 H5 Z M5 28 H23 L25 44 H3 Z M3 44 H25 L27 60 H1 Z M1 60 H27 L29 76 H-1 Z" fill="#5FC2A4" stroke-width="2.5" />
      <circle cx="14" cy="36" r="3.5" fill="#FFD166" stroke-width="1.8" />
    </g>

    <!-- Looping Dashed Flight Trail -->
    <path d="M84 134 C128 86 176 150 226 106 C272 64 236 30 202 52 C176 68 206 104 268 78 C312 60 342 54 368 62"
          fill="none" stroke="${INK}" stroke-width="2.8" stroke-dasharray="7 7" />

    <!-- Little Sparkle Stars along Flight Path -->
    <path d="M150 96 L153 89 L156 96 L163 99 L156 102 L153 109 L150 102 L143 99 Z" fill="#FFD166" stroke-width="2" />
    <path d="M306 42 L308 37 L310 42 L315 44 L310 46 L308 51 L306 46 L301 44 Z" fill="#FF6B57" stroke-width="1.8" />

    <!-- Cute Chunky Cartoon Airplane -->
    <g class="anim-plane" transform="translate(362, 34) rotate(-8)">
      <!-- Far Wing -->
      <path d="M58 24 L82 6 L96 10 L74 30 Z" fill="#3B8AC4" stroke-width="2.8" />
      <!-- Tail Fin -->
      <path d="M8 26 L2 6 L20 10 L28 24 Z" fill="#FF6B57" stroke-width="2.8" />
      <!-- Fuselage -->
      <path d="M12 36 C10 26 24 20 56 20 C84 20 112 27 116 39 C119 48 102 53 68 53 C34 53 14 47 12 36 Z" fill="#FFFEFA" stroke-width="3" />
      <!-- Fuselage Stripe -->
      <path d="M16 40 Q62 44 111 40" fill="none" stroke="#4AA9E6" stroke-width="4.5" />
      <path d="M16 40 Q62 44 111 40" fill="none" stroke="${INK}" stroke-width="1.8" />
      <!-- Cockpit & Passenger Windows -->
      <path d="M90 25 C100 26 108 30 110 35 L90 35 Z" fill="#DAF0FF" stroke-width="2.4" />
      <circle cx="42" cy="31" r="4.5" fill="#DAF0FF" stroke-width="2.2" />
      <circle cx="56" cy="31" r="4.5" fill="#DAF0FF" stroke-width="2.2" />
      <circle cx="70" cy="31" r="4.5" fill="#DAF0FF" stroke-width="2.2" />
      <!-- Near Wing -->
      <path d="M46 42 L26 62 L44 65 L72 44 Z" fill="#FFD166" stroke-width="2.8" />
      <!-- Cute Cloud Puff Behind Tail -->
      <circle cx="-6" cy="37" r="5" fill="#FFFFFF" stroke-width="2" />
      <circle cx="-17" cy="40" r="3.5" fill="#FFFFFF" stroke-width="2" />
    </g>

    <!-- Vintage Cartoon Suitcase with Travel Stickers -->
    <g transform="translate(476, 128) rotate(4)">
      <!-- Telescoping Handle -->
      <path d="M24 0 V-16 C24 -20 52 -20 52 -16 V0" fill="none" stroke-width="3.2" />
      <rect x="28" y="-21" width="20" height="7" rx="3" fill="#264653" stroke-width="2.4" />
      <!-- Wheels -->
      <circle cx="16" cy="80" r="6" fill="#264653" stroke-width="2.4" />
      <circle cx="62" cy="80" r="6" fill="#264653" stroke-width="2.4" />
      <!-- Suitcase Body -->
      <rect x="4" y="0" width="70" height="76" rx="14" fill="#FF6B57" stroke-width="3" />
      <!-- Leather Straps -->
      <rect x="15" y="0" width="9" height="76" fill="#FFD166" stroke-width="2.2" />
      <rect x="54" y="0" width="9" height="76" fill="#FFD166" stroke-width="2.2" />
      <!-- Travel Stickers -->
      <rect x="24" y="16" width="30" height="17" rx="4" transform="rotate(-7 39 24)" fill="#FFFEFA" stroke-width="2" />
      <text x="39" y="28" text-anchor="middle" font-size="10" font-weight="900" fill="${INK}" stroke="none" transform="rotate(-7 39 24)">TPE</text>
      <circle cx="38" cy="54" r="11" fill="#4AA9E6" stroke-width="2" />
      <path d="M38 47 L40 52 L45 52 L41 55 L42 60 L38 57 L34 60 L35 55 L31 52 L36 52 Z" fill="#FFD166" stroke-width="1.4" />
    </g>

    <!-- Cute Cartoon Compass Next to Suitcase -->
    <g transform="translate(572, 174) rotate(-8)">
      <circle cx="0" cy="0" r="24" fill="#FFFEFA" stroke-width="3" />
      <circle cx="0" cy="0" r="18" fill="#FFF3C7" stroke-width="2" />
      <polygon points="0,-13 5,0 0,3 -5,0" fill="#FF6B57" stroke-width="1.8" />
      <polygon points="0,13 5,0 0,-3 -5,0" fill="#264653" stroke-width="1.8" />
      <circle cx="0" cy="0" r="3" fill="#FFFEFA" stroke-width="1.8" />
    </g>
  </g>
</svg>`.trim();
  }

  /**
   * 2. Compact cute cartoon airplane logo icon
   */
  function logoPlane() {
    return `
<svg viewBox="0 0 48 48" width="38" height="38" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="機票比價小飛機圖示">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 34 Q14 34 20 30" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="3 4" />
    <path d="M12 22 L8 12 L17 15 L21 21 Z" fill="#FF6B57" stroke-width="2.4" />
    <path d="M10 27 C10 21 18 17 29 16 C37 15 43 18 44 23 C45 27 38 30 28 31 C18 32 10 31 10 27 Z" fill="#4AA9E6" stroke-width="2.6" />
    <path d="M33 18 C37 18 40 20 41 22 L33 23 Z" fill="#FFFEFA" stroke-width="2" />
    <circle cx="22" cy="23" r="2.2" fill="#FFFEFA" stroke-width="1.6" />
    <circle cx="28" cy="22.5" r="2.2" fill="#FFFEFA" stroke-width="1.6" />
    <path d="M23 28 L16 39 L24 38 L32 28 Z" fill="#FF6B57" stroke-width="2.4" />
  </g>
</svg>`.trim();
  }

  /**
   * 3. Cute cartoon suitcase icon (included checked baggage vs carry-on only)
   * @param {boolean} included
   */
  function luggageIcon(included) {
    if (included) {
      return `
<svg viewBox="0 0 36 36" width="24" height="24" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="含免費托運行李">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 10 V6 C13 4.8 21 4.8 21 6 V10" fill="none" stroke-width="2.2" />
    <rect x="7" y="10" width="20" height="20" rx="5" fill="#4AA9E6" stroke-width="2.2" />
    <line x1="12" y1="10" x2="12" y2="30" stroke="#FFD166" stroke-width="3" />
    <line x1="22" y1="10" x2="22" y2="30" stroke="#FFD166" stroke-width="3" />
    <rect x="7" y="10" width="20" height="20" rx="5" fill="none" stroke-width="2.2" />
    <circle cx="11" cy="32" r="2" fill="${INK}" stroke="none" />
    <circle cx="23" cy="32" r="2" fill="${INK}" stroke="none" />
    <circle cx="27" cy="26" r="7" fill="#38B088" stroke-width="2" />
    <path d="M24 26 L26.2 28.2 L30.2 23.8" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
  </g>
</svg>`.trim();
    }

    return `
<svg viewBox="0 0 36 36" width="24" height="24" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="僅含手提行李，托運需另加購">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 12 V8.5 C13 7 21 7 21 8.5 V12" fill="none" stroke-width="2.2" />
    <rect x="8" y="12" width="18" height="17" rx="6" fill="#FFD166" stroke-width="2.2" />
    <path d="M12 19 H22" stroke-width="2" />
    <rect x="13" y="21" width="8" height="5" rx="2" fill="#FFF3C7" stroke-width="1.8" />
    <circle cx="27" cy="26" r="7" fill="#FF6B57" stroke-width="2" />
    <path d="M27 22.5 V29.5 M23.5 26 H30.5" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
  </g>
</svg>`.trim();
  }

  /**
   * 4. Hand-drawn SVG passport ink stamp badge
   * @param {string} text
   * @param {'low'|'mid'|'high'|'direct'|'deal'|'baggage'|string} variant
   */
  function stampBadge(text, variant) {
    const palettes = {
      low: { stroke: '#1B7557', bg: '#D6F5E9', text: '#1B7557', tilt: -3 },
      mid: { stroke: '#A66E00', bg: '#FFF3C7', text: '#8C5B00', tilt: 2 },
      high: { stroke: '#C93D2B', bg: '#FFE3DE', text: '#C93D2B', tilt: -2 },
      direct: { stroke: '#1E6FA6', bg: '#DAF0FF', text: '#1E6FA6', tilt: 2.5 },
      deal: { stroke: '#B42333', bg: '#FFE5E8', text: '#B42333', tilt: -3.5 },
      baggage: { stroke: '#264653', bg: '#DAE7EC', text: '#264653', tilt: 1.5 },
      default: { stroke: INK, bg: '#FDF3DC', text: INK, tilt: -2 }
    };
    const p = palettes[variant] || palettes.default;
    const safeText = escXml(text || 'PASSPORT');

    return `
<svg viewBox="0 0 116 44" width="104" height="40" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safeText}">
  <g transform="rotate(${p.tilt} 58 22)">
    <rect x="4" y="5" width="108" height="34" rx="10" fill="${p.bg}" stroke="${p.stroke}" stroke-width="2.6" />
    <rect x="8" y="9" width="100" height="26" rx="7" fill="none" stroke="${p.stroke}" stroke-width="1.3" stroke-dasharray="4 3" />
    <circle cx="17" cy="22" r="2.2" fill="${p.stroke}" />
    <circle cx="99" cy="22" r="2.2" fill="${p.stroke}" />
    <text x="58" y="26.5" text-anchor="middle" font-size="13.5" font-weight="900" fill="${p.text}" letter-spacing="0.8">${safeText}</text>
  </g>
</svg>`.trim();
  }

  /**
   * 5. Cute cartoon compass & folded travel map for Empty States
   */
  function emptyState() {
    return `
<svg viewBox="0 0 260 176" width="220" height="150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="手繪指南針與旅行地圖，尚無符合航班">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <!-- Floating Cloud -->
    <path d="M36 42 C30 42 28 35 33 31 C33 24 43 20 49 25 C54 18 68 20 70 29 C78 29 80 39 73 42 Z" fill="#FFFFFF" stroke-width="2.4" />
    <!-- Folded Travel Map -->
    <path d="M34 74 L92 58 L146 76 L204 58 L204 146 L146 162 L92 144 L34 160 Z" fill="#FFF3C7" stroke-width="3" />
    <path d="M92 58 V144 M146 76 V162" stroke-width="2.2" stroke-dasharray="5 4" />
    <!-- Dashed Map Route -->
    <path d="M52 132 C74 114 96 124 118 106 C138 90 156 108 178 90" fill="none" stroke="#FF6B57" stroke-width="3" stroke-dasharray="6 5" />
    <circle cx="52" cy="132" r="5" fill="#4AA9E6" stroke-width="2.2" />
    <!-- X Mark -->
    <path d="M174 84 L186 96 M186 84 L174 96" stroke="#FF6B57" stroke-width="3.2" />
    <!-- Cartoon Compass -->
    <g transform="translate(186, 126) rotate(10)">
      <circle cx="0" cy="0" r="28" fill="#FFFEFA" stroke-width="3" />
      <circle cx="0" cy="0" r="21" fill="#DAF0FF" stroke-width="2" />
      <polygon points="0,-16 6,0 0,4 -6,0" fill="#FF6B57" stroke-width="2" />
      <polygon points="0,16 6,0 0,-4 -6,0" fill="#264653" stroke-width="2" />
      <circle cx="0" cy="0" r="3.5" fill="#FFD166" stroke-width="1.8" />
    </g>
    <!-- Little Paper Airplane -->
    <g transform="translate(154, 24) rotate(-12)">
      <path d="M0 18 L42 6 L16 26 L12 36 L10 24 Z" fill="#FFFEFA" stroke-width="2.5" />
      <path d="M10 24 L42 6" stroke-width="2" />
    </g>
    <!-- Question Mark Bubble -->
    <g transform="translate(114, 34)">
      <circle cx="0" cy="0" r="14" fill="#FFD166" stroke-width="2.4" />
      <text x="0" y="5" text-anchor="middle" font-size="16" font-weight="900" fill="${INK}" stroke="none">?</text>
    </g>
  </g>
</svg>`.trim();
  }

  /**
   * 6. Hand-drawn starburst sticker / luggage tag for Deal Cards
   * @param {string} [label='超值特惠']
   */
  function dealRibbon(label) {
    const safeLabel = escXml(label || '特惠');
    return `
<svg viewBox="0 0 88 88" width="68" height="68" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safeLabel}">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <polygon
      points="44,4 53,16 68,12 69,27 83,33 75,46 82,60 67,64 64,79 50,74 39,84 31,71 16,74 16,59 4,51 14,39 9,24 24,22 29,8 41,15"
      fill="#FF6B57"
      stroke-width="2.8"
    />
    <circle cx="44" cy="44" r="24" fill="#FFD166" stroke-width="2.2" stroke-dasharray="4 3" />
    <text x="44" y="48.5" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}" stroke="none">${safeLabel}</text>
  </g>
</svg>`.trim();
  }

  /**
   * 7. Hand-drawn style SVG price trend sparkline with min/max labels
   * @param {number[]} prices
   * @param {number} [currentPrice]
   */
  function sparklineSvg(prices, currentPrice) {
    const clean = Array.isArray(prices)
      ? prices.map(Number).filter(function (n) { return Number.isFinite(n) && n > 0; })
      : [];

    if (clean.length === 0) {
      return `
<svg viewBox="0 0 156 54" width="136" height="46" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="尚無歷史票價趨勢">
  <text x="78" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#7D6E60">暫無趨勢資料</text>
</svg>`.trim();
    }

    const pts = clean.length === 1 ? [clean[0], clean[0]] : clean;
    const minVal = Math.min.apply(null, pts);
    const maxVal = Math.max.apply(null, pts);
    const span = maxVal - minVal || 1;

    const padLeft = 10;
    const padRight = 10;
    const padTop = 14;
    const padBottom = 16;
    const width = 156;
    const height = 54;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const coords = pts.map(function (val, idx) {
      const x = padLeft + (plotW * idx) / (pts.length - 1);
      const y = padTop + plotH - ((val - minVal) / span) * plotH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), val: val };
    });

    const lineD = coords
      .map(function (c, i) { return (i === 0 ? 'M' : 'L') + c.x + ' ' + c.y; })
      .join(' ');
    const areaD =
      lineD +
      ' L' + coords[coords.length - 1].x + ' ' + (height - padBottom) +
      ' L' + coords[0].x + ' ' + (height - padBottom) + ' Z';

    const minPoint = coords.reduce(function (best, cur) {
      return cur.val < best.val ? cur : best;
    }, coords[0]);

    const lastPoint = coords[coords.length - 1];
    const displayCurrent = Number.isFinite(Number(currentPrice)) ? Number(currentPrice) : lastPoint.val;
    const fmt = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };

    return `
<svg viewBox="0 0 156 54" width="136" height="46" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="近七日票價走勢：最低 ${fmt(minVal)}，最高 ${fmt(maxVal)}，目前 ${fmt(displayCurrent)}">
  <g stroke-linecap="round" stroke-linejoin="round">
    <!-- Dashed Min Reference Line -->
    <line x1="${padLeft}" y1="${minPoint.y}" x2="${width - padRight}" y2="${minPoint.y}" stroke="#38B088" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7" />
    <!-- Soft Sketch Area Fill -->
    <path d="${areaD}" fill="#FFD166" opacity="0.34" />
    <!-- Hand-Drawn Price Polyline -->
    <path d="${lineD}" fill="none" stroke="${INK}" stroke-width="2.2" />
    <!-- Min Price Dot (Mint) -->
    <circle cx="${minPoint.x}" cy="${minPoint.y}" r="3.6" fill="#38B088" stroke="${INK}" stroke-width="1.5" />
    <!-- Latest Price Dot (Coral) -->
    <circle cx="${lastPoint.x}" cy="${lastPoint.y}" r="4" fill="#FF6B57" stroke="${INK}" stroke-width="1.6" />
    <!-- Min & Max Compact Labels -->
    <text x="${padLeft}" y="10" font-size="9.5" font-weight="800" fill="#7D6E60">高 ${fmt(maxVal)}</text>
    <text x="${width - padRight}" y="51" text-anchor="end" font-size="9.5" font-weight="900" fill="#1B7557">低 ${fmt(minVal)}</text>
    <text x="${padLeft}" y="51" font-size="9.5" font-weight="800" fill="#54473B">7日走勢</text>
  </g>
</svg>`.trim();
  }

  /**
   * 8. Optional helper: Hand-drawn dashed flight path arc with mini airplane & stop dot
   * @param {number} [stops=0]
   */
  function planeRouteSvg(stops) {
    const hasStop = Number(stops) > 0;
    return `
<svg viewBox="0 0 140 28" width="130" height="26" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="8" cy="18" r="3.5" fill="#4AA9E6" stroke-width="2" />
    <circle cx="132" cy="18" r="3.5" fill="#FF6B57" stroke-width="2" />
    <path d="M13 18 Q70 2 127 18" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4" />
    ${hasStop ? '<circle cx="70" cy="10" r="4" fill="#FFD166" stroke-width="2" />' : ''}
    <path d="M64 10 L76 7 L71 14 L69 11 Z" fill="#FFFEFA" stroke-width="1.8" transform="translate(${hasStop ? '22,-2' : '0,-3'})" />
  </g>
</svg>`.trim();
  }

  global.TravelArt = {
    heroScene: heroScene,
    logoPlane: logoPlane,
    luggageIcon: luggageIcon,
    stampBadge: stampBadge,
    emptyState: emptyState,
    dealRibbon: dealRibbon,
    sparklineSvg: sparklineSvg,
    planeRouteSvg: planeRouteSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);
