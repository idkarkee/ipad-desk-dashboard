(function () {
  var ROTATION_MS = 45000;       // 45 seconds per group
  var ITEM_ROTATE_MS = 120000;   // Advance story/brief every 2 minutes
  var QUOTE_ROTATE_MS = 7200000; // 2 hours per motivational quote

  var MOTIVATIONAL_QUOTES = [
    'FOCUS ON PROGRESS, NOT PERFECTION.',
    'SMALL STEPS EVERY DAY BUILD MASSIVE RESULTS.',
    'YOUR FUTURE IS CREATED BY WHAT YOU DO TODAY.',
    'DISCIPLINE BEATS MOTIVATION EVERY SINGLE DAY.',
    'CONSISTENCY TURNS AVERAGE EFFORT INTO MASTERY.',
    'DREAM BIG, START SMALL, ACT NOW.',
    'ACTION CURES FEAR; HESITATION FEEDS IT.',
    'WIN THE MORNING, WIN THE DAY.',
    'BE STRONGER THAN YOUR STRONGEST EXCUSE.',
    'MASTER THE BASICS AND THE REST WILL FOLLOW.',
    'DEEP FOCUS FOR ONE HOUR BEATS TEN DISTRACTED HOURS.',
    'EVERY EXPERT WAS ONCE A BEGINNER WHO KEPT GOING.',
    'SILENCE THE NOISE AND EXECUTE THE PLAN.',
    'BUILD HABITS YOUR FUTURE SELF WILL THANK YOU FOR.',
    'GREATNESS IS EARNED WHEN NOBODY IS WATCHING.',
    'STAY PATIENT, STAY SHARP, TRUST YOUR GRIND.',
    'CONTROL YOUR TIME OR SOMEONE ELSE WILL.',
    'SHARP MIND, STEADY HANDS, RELENTLESS EXECUTION.',
    'PUSH PAST COMFORT; THAT IS WHERE GROWTH LIVES.',
    'MAKE TODAY COUNT — YOU NEVER GET IT BACK.',
    'SIMPLIFY, PRIORITIZE, AND FINISH WHAT YOU START.',
    'MOMENTUM IS BUILT ONE COMPLETED TASK AT A TIME.',
    'STAY HUNGRY, STAY HUMBLE, OUTWORK YOUR DOUBTS.',
    'TODAY IS ANOTHER CHANCE TO LEVEL UP.'
  ];

  // ============================================================
  // DYNAMIC THEME PALETTE GENERATOR (ES5 + iOS 9.3.6 SAFE)
  // ============================================================
  var DEFAULT_THEME_HEX = '#FF9F1C';
  var currentThemeHex = DEFAULT_THEME_HEX;
  var THEME_PALETTE = {
    c100: '#ff9f1c',
    c85: '#d98718',
    c75: '#bf7715',
    c62: '#9e6311',
    c55: '#8c570f',
    c42: '#6b430c',
    c36: '#5c390a',
    c28: '#472c08',
    c20: '#332006',
    c15: '#261805',
    c11: '#1c1204',
    c08: '#140d03',
    c05: '#0d0802',
    c03: '#080501',
    onAccent: '#120a03'
  };

  function normalizeHex(raw) {
    if (!raw) return null;
    var clean = ('' + raw).replace(/^\s+|\s+$/g, '').replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      clean =
        clean.charAt(0) + clean.charAt(0) +
        clean.charAt(1) + clean.charAt(1) +
        clean.charAt(2) + clean.charAt(2);
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return '#' + clean.toUpperCase();
    }
    return null;
  }

  function shadeHex(hex, factor) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    var nr = Math.min(255, Math.max(0, Math.round(r * factor)));
    var ng = Math.min(255, Math.max(0, Math.round(g * factor)));
    var nb = Math.min(255, Math.max(0, Math.round(b * factor)));
    var hr = (nr < 16 ? '0' : '') + nr.toString(16);
    var hg = (ng < 16 ? '0' : '') + ng.toString(16);
    var hb = (nb < 16 ? '0' : '') + nb.toString(16);
    return '#' + hr + hg + hb;
  }

  function computePalette(hex) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    var c05 = shadeHex(hex, 0.055);
    return {
      c100: hex,
      c85: shadeHex(hex, 0.85),
      c75: shadeHex(hex, 0.75),
      c62: shadeHex(hex, 0.62),
      c55: shadeHex(hex, 0.55),
      c42: shadeHex(hex, 0.42),
      c36: shadeHex(hex, 0.36),
      c28: shadeHex(hex, 0.28),
      c20: shadeHex(hex, 0.20),
      c15: shadeHex(hex, 0.15),
      c11: shadeHex(hex, 0.11),
      c08: shadeHex(hex, 0.08),
      c05: c05,
      c03: shadeHex(hex, 0.035),
      onAccent: lum < 0.42 ? '#ffffff' : c05
    };
  }

  function buildThemeCss(p) {
    return [
      'html, body { background-color:' + p.c03 + '; color:' + p.c100 + '; }',
      '#app { background-color:' + p.c03 + '; background-image:-webkit-radial-gradient(' + p.c15 + ' 1px, transparent 1px); background-image:radial-gradient(' + p.c15 + ' 1px, transparent 1px); }',
      '.chassis { border-color:' + p.c20 + '; background-color:' + p.c05 + '; }',
      '.corner-mark { border-color:' + p.c42 + '; background-color:' + p.c11 + '; }',
      '.clock-console { border-color:' + p.c20 + '; background-color:' + p.c08 + '; }',
      '.console-meta-bar { border-bottom-color:' + p.c15 + '; background-color:' + p.c11 + '; }',
      '.meta-left { color:' + p.c75 + '; }',
      '.meta-center { color:' + p.c62 + '; }',
      '.led-dot { background-color:' + p.c100 + '; }',
      '.day-pip { background-color:' + p.c15 + '; }',
      '.day-pip.on { background-color:' + p.c100 + '; }',
      '.top-pill { border-color:' + p.c28 + '; background-color:' + p.c11 + '; color:' + p.c100 + '; }',
      '.top-pill.armed { background-color:' + p.c100 + '; border-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.clock-sub-row { border-bottom-color:' + p.c15 + '; background-color:' + p.c08 + '; }',
      '.date-cell, .sec-cell { border-right-color:' + p.c15 + '; }',
      '.sec-cell { background-color:' + p.c05 + '; }',
      '.ampm-badge { background-color:' + p.c100 + '; }',
      '.clock-digits-row { background-color:' + p.c05 + '; }',
      '.digit-box, .colon-box { border-right-color:' + p.c15 + '; }',
      '.quote-console { border-color:' + p.c20 + '; background-color:' + p.c08 + '; }',
      '.quote-left-tag { border-right-color:' + p.c15 + '; color:' + p.c55 + '; }',
      '.quote-center-text { color:' + p.c100 + '; }',
      '.quote-right-tag { border-left-color:' + p.c15 + '; color:' + p.c62 + '; }',
      '.big-card { background-color:' + p.c08 + '; border-color:' + p.c20 + '; }',
      '.big-card.brief-card:active { background-color:' + p.c15 + '; border-color:' + p.c100 + '; }',
      '.card-top { border-bottom-color:' + p.c15 + '; }',
      '.card-mod { color:' + p.c55 + '; }',
      '.card-kicker { color:' + p.c85 + '; }',
      '.card-main, .brief-headline { color:' + p.c100 + '; }',
      '.brief-divider { background-color:' + p.c28 + '; }',
      '.brief-summary { color:' + p.c85 + '; }',
      '.meter-track { background-color:' + p.c11 + '; border-color:' + p.c28 + '; }',
      '.meter-fill { background-color:' + p.c100 + '; }',
      '.meter-labels { color:' + p.c62 + '; }',
      '.ml-right { color:' + p.c85 + '; }',
      '.dual-box { border-color:' + p.c20 + '; background-color:' + p.c11 + '; }',
      '.dual-cell.right { border-left-color:' + p.c20 + '; }',
      '.dual-tag { color:' + p.c62 + '; }',
      '.dual-val { color:' + p.c100 + '; }',
      '.aqi-bar { border-color:' + p.c28 + '; }',
      '.aqi-seg { border-right-color:' + p.c08 + '; }',
      '.card-footer { border-top-color:' + p.c15 + '; color:' + p.c75 + '; }',
      '.gtab { background-color:' + p.c08 + '; border-color:' + p.c20 + '; color:' + p.c55 + '; }',
      '.gtab.active { background-color:' + p.c100 + '; border-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.alarm-box, .theme-box, .detail-box { border-color:' + p.c100 + '; background-color:' + p.c08 + '; }',
      '.alarm-box-header, .detail-header-bar { border-bottom-color:' + p.c20 + '; color:' + p.c100 + '; }',
      '.dh-right { color:' + p.c85 + '; }',
      '.detail-scroll-area { background-color:' + p.c05 + '; border-color:' + p.c20 + '; }',
      '.detail-full-title { color:' + p.c100 + '; }',
      '.detail-meta-strip { background-color:' + p.c11 + '; border-color:' + p.c20 + '; }',
      '.dms-left { color:' + p.c100 + '; }',
      '.dms-mid { color:' + p.c85 + '; }',
      '.dms-right { color:' + p.c62 + '; }',
      '.detail-full-body { color:' + p.c85 + '; }',
      '.detail-link-row { border-top-color:' + p.c15 + '; color:' + p.c62 + '; }',
      '.sec-head-row { color:' + p.c62 + '; }',
      '.sec-head-right { color:' + p.c100 + '; border-color:' + p.c36 + '; background-color:' + p.c11 + '; }',
      '.wheel-drum { background-color:' + p.c05 + '; border-color:' + p.c36 + '; }',
      '.wheel-drum.date-drum { border-color:' + p.c28 + '; }',
      '.wheel-tag { background-color:' + p.c11 + '; border-bottom-color:' + p.c20 + '; color:' + p.c62 + '; }',
      '.w-top, .w-bot { color:' + p.c42 + '; }',
      '.w-curr { color:' + p.c100 + '; background-color:' + p.c11 + '; border-top-color:' + p.c36 + '; border-bottom-color:' + p.c36 + '; }',
      '.time-scroll-panel, .date-panel, .hex-entry-panel { background-color:' + p.c08 + '; border-color:' + p.c20 + '; }',
      '.tsp-colon { color:' + p.c100 + '; }',
      '.cte-ampm-btn { background-color:' + p.c100 + '; border-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.cte-ampm-btn.mode24 { background-color:' + p.c11 + '; border-color:' + p.c36 + '; color:' + p.c100 + '; }',
      '.weekday-card { background-color:' + p.c05 + '; border-color:' + p.c100 + '; }',
      '.wk-top-tag { color:' + p.c62 + '; }',
      '.wk-big { color:' + p.c100 + '; }',
      '.wk-full { color:' + p.c85 + '; }',
      '.wk-date-sub { color:' + p.c62 + '; }',
      '.tone-btn { background-color:' + p.c11 + '; border-color:' + p.c28 + '; color:' + p.c75 + '; }',
      '.tone-btn.selected { background-color:' + p.c100 + '; border-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.act-btn { border-color:' + p.c100 + '; background-color:' + p.c11 + '; color:' + p.c100 + '; }',
      '.act-btn.primary { background-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.alarm-hint { color:' + p.c62 + '; }',
      '.preset-btn { background-color:' + p.c11 + '; border-color:' + p.c28 + '; color:' + p.c100 + '; }',
      '.preset-btn.active { border-color:' + p.c100 + '; background-color:' + p.c20 + '; }',
      '.hex-preview-box { border-color:' + p.c100 + '; background-color:' + p.c100 + '; }',
      '.hex-input { background-color:' + p.c05 + '; border-color:' + p.c36 + '; color:' + p.c100 + '; }',
      '.hex-input:focus { border-color:' + p.c100 + '; }',
      '.hex-apply-btn { background-color:' + p.c100 + '; border-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.ring-frame { border-color:' + p.c100 + '; background-color:' + p.c08 + '; }',
      '.ring-badge { background-color:' + p.c100 + '; color:' + p.onAccent + '; }',
      '.ring-clock-big { color:' + p.c100 + '; }',
      '.ring-sub { color:' + p.c85 + '; }',
      '.ring-btn { border-color:' + p.c100 + '; background-color:' + p.c11 + '; color:' + p.c100 + '; }',
      '.ring-btn.stop { background-color:' + p.c100 + '; color:' + p.onAccent + '; }'
    ].join('\n');
  }

  function updateThemeModalSelection() {
    var inp = document.getElementById('hex-code-input');
    var swatch = document.getElementById('hex-preview-swatch');
    if (inp) inp.value = currentThemeHex;
    if (swatch) swatch.style.backgroundColor = currentThemeHex;

    for (var i = 0; i < 8; i++) {
      var btn = document.getElementById('preset-' + i);
      if (btn) {
        var pHex = btn.getAttribute('data-hex');
        btn.className = (pHex && pHex.toUpperCase() === currentThemeHex)
          ? 'preset-btn active'
          : 'preset-btn';
      }
    }
  }

  function applyThemeHex(rawHex, shouldSave) {
    var valid = normalizeHex(rawHex);
    if (!valid) return false;
    currentThemeHex = valid;
    THEME_PALETTE = computePalette(valid);

    var styleTag = document.getElementById('dynamic-theme-style');
    if (styleTag) {
      styleTag.innerHTML = buildThemeCss(THEME_PALETTE);
    }

    if (shouldSave) {
      try {
        localStorage.setItem('nothing_theme_hex', valid);
      } catch (e) {}
    }

    updateThemeModalSelection();
    lastRenderedClockKey = '';
    lastRenderedSecKey = '';
    if (typeof updateClock === 'function') updateClock();
    if (typeof renderCards === 'function') renderCards();
    return true;
  }

  try {
    var savedTheme = localStorage.getItem('nothing_theme_hex');
    if (savedTheme && normalizeHex(savedTheme)) {
      currentThemeHex = normalizeHex(savedTheme);
    }
  } catch (e) {}

  // ============================================================
  // PIXEL GLYPH FONT & WEATHER ICONS
  // ============================================================
  var GLYPHS = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ':': ['000', '010', '010', '000', '010', '010', '000'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    ' ': ['000', '000', '000', '000', '000', '000', '000'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'D': ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100']
  };

  var DAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  var DAYS_FULL = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  var MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var TONE_NAMES = ['GLYPH CHIME', 'CASIO RETRO', 'CYBER PULSE', 'ZEN BELLS', 'RED ALERT'];

  function buildPixelSvg(text, pixelSize, gap, color, offColor, heightPx) {
    var chars = ('' + text).split('');
    var charSpacing = 2;
    var totalCols = 0;
    var i, r, c;

    for (i = 0; i < chars.length; i++) {
      var g = GLYPHS[chars[i]] || GLYPHS[' '];
      totalCols += g[0].length;
      if (i < chars.length - 1) totalCols += charSpacing;
    }

    var step = pixelSize + gap;
    var vbWidth = totalCols * step - gap;
    var vbHeight = 7 * step - gap;
    var rects = '';
    var colOffset = 0;

    for (i = 0; i < chars.length; i++) {
      var glyph = GLYPHS[chars[i]] || GLYPHS[' '];
      var cols = glyph[0].length;
      for (r = 0; r < 7; r++) {
        for (c = 0; c < cols; c++) {
          var bit = glyph[r].charAt(c);
          var fill = bit === '1' ? color : offColor;
          if (fill) {
            var x = (colOffset + c) * step;
            var y = r * step;
            rects += '<rect x="' + x + '" y="' + y + '" width="' + pixelSize + '" height="' + pixelSize + '" fill="' + fill + '"/>';
          }
        }
      }
      colOffset += cols + charSpacing;
    }

    return '<svg viewBox="0 0 ' + vbWidth + ' ' + vbHeight + '" style="height:' + heightPx + 'px; width:auto; display:inline-block; vertical-align:middle;" xmlns="http://www.w3.org/2000/svg">' + rects + '</svg>';
  }

  function buildWeatherIconSvg(conditionText) {
    var cond = (conditionText || '').toLowerCase();
    var grid;
    if (cond.indexOf('rain') !== -1 || cond.indexOf('shower') !== -1 || cond.indexOf('thunder') !== -1) {
      grid = ['00111100', '01111110', '11111111', '11111111', '00000000', '01010101', '10101010'];
    } else if (cond.indexOf('cloud') !== -1 || cond.indexOf('fog') !== -1) {
      grid = ['00011100', '00111110', '01111111', '11111111', '11111111', '01111110', '00000000'];
    } else {
      grid = ['0001000', '0101010', '0011100', '1111111', '0011100', '0101010', '0001000'];
    }
    var rects = '';
    var r, c;
    var cols = grid[0].length;
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < cols; c++) {
        if (grid[r].charAt(c) === '1') {
          rects += '<rect x="' + (c * 5) + '" y="' + (r * 5) + '" width="4" height="4" fill="' + THEME_PALETTE.c100 + '"/>';
        }
      }
    }
    return '<svg viewBox="0 0 ' + (cols * 5) + ' 35" style="height:30px; width:auto; vertical-align:middle;" xmlns="http://www.w3.org/2000/svg">' + rects + '</svg>';
  }

  var use24Hour = false;
  var nightOverride = null;
  var currentGroup = 0;
  var totalGroups = 4;
  var groupStartTime = new Date().getTime();
  var itemCycleIndex = 0;
  var disasterRegionTurn = 0;
  var lastItemRotateTime = new Date().getTime();
  var quoteIndex = Math.floor(new Date().getTime() / QUOTE_ROTATE_MS) % MOTIVATIONAL_QUOTES.length;
  var lastQuoteRotateTime = new Date().getTime();
  var burnInStep = 0;
  var apiData = null;
  var currentRenderedCards = [];
  var lastRenderedClockKey = '';
  var lastRenderedSecKey = '';

  // Detailed Briefing Reader Modal State
  var isDetailOpen = false;
  var detailState = {
    modLabel: '',
    scopeLabel: '',
    items: [],
    index: 0
  };

  // Jaipur Crime Repeat Escalation Tracking (localStorage persisted)
  var jaipurCrimeSig = '';
  var jaipurCrimeRepeatCount = 0;
  try {
    jaipurCrimeSig = localStorage.getItem('nothing_crime_jaipur_sig') || '';
    var savedRep = localStorage.getItem('nothing_crime_jaipur_repeats');
    if (savedRep !== null && !isNaN(parseInt(savedRep, 10))) {
      jaipurCrimeRepeatCount = parseInt(savedRep, 10);
    }
  } catch (e) {}

  function saveJaipurCrimeTracker() {
    try {
      localStorage.setItem('nothing_crime_jaipur_sig', jaipurCrimeSig);
      localStorage.setItem('nothing_crime_jaipur_repeats', '' + jaipurCrimeRepeatCount);
    } catch (e) {}
  }

  function updateJaipurCrimeSignature(data) {
    if (!data || !data.irl || !data.irl.crime || !data.irl.crime.jaipur) return;
    var jList = data.irl.crime.jaipur;
    var newSig = jList.length > 0 ? (jList[0].title + '|' + jList.length) : 'EMPTY';
    if (newSig !== jaipurCrimeSig) {
      jaipurCrimeSig = newSig;
      jaipurCrimeRepeatCount = 0;
      saveJaipurCrimeTracker();
    }
  }

  function pad2(num) { return num < 10 ? '0' + num : '' + num; }
  function buildIsoDate(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  function renderQuote(animate) {
    var textEl = document.getElementById('quote-text');
    var countEl = document.getElementById('quote-counter');
    if (!textEl || !countEl) return;

    var total = MOTIVATIONAL_QUOTES.length;
    var idx = quoteIndex % total;
    var label = pad2(idx + 1) + ' / ' + pad2(total);

    if (animate) {
      textEl.className = 'quote-center-text fading';
      setTimeout(function () {
        textEl.innerHTML = MOTIVATIONAL_QUOTES[idx];
        countEl.innerHTML = label;
        textEl.className = 'quote-center-text';
      }, 200);
    } else {
      textEl.innerHTML = MOTIVATIONAL_QUOTES[idx];
      countEl.innerHTML = label;
    }
  }

  var initNow = new Date();
  var alarmEnabled = false;
  var alarmHour = 7;
  var alarmMin = 30;
  var alarmIsDaily = false;
  var alarmDateStr = buildIsoDate(initNow.getFullYear(), initNow.getMonth() + 1, initNow.getDate());
  var alarmToneIdx = 0;

  var editHour = 7;
  var editMin = 30;
  var editIsDaily = false;
  var editYear = initNow.getFullYear();
  var editMonth = initNow.getMonth() + 1;
  var editDay = initNow.getDate();
  var editToneIdx = 0;

  var isRinging = false;
  var lastTriggeredMinuteKey = '';
  var ringChimeTimer = null;
  var ringSafetyTimer = null;
  var audioCtx = null;

  try {
    var savedEnabled = localStorage.getItem('nothing_alarm_enabled');
    var savedH = localStorage.getItem('nothing_alarm_hour');
    var savedM = localStorage.getItem('nothing_alarm_min');
    var savedDaily = localStorage.getItem('nothing_alarm_daily');
    var savedDate = localStorage.getItem('nothing_alarm_date');
    var savedTone = localStorage.getItem('nothing_alarm_tone');

    if (savedEnabled === '1') alarmEnabled = true;
    if (savedH !== null && !isNaN(parseInt(savedH, 10))) alarmHour = parseInt(savedH, 10);
    if (savedM !== null && !isNaN(parseInt(savedM, 10))) alarmMin = parseInt(savedM, 10);
    if (savedDaily === '1') alarmIsDaily = true;
    if (savedDate && savedDate.length === 10) alarmDateStr = savedDate;
    if (savedTone !== null && !isNaN(parseInt(savedTone, 10))) {
      alarmToneIdx = Math.max(0, Math.min(4, parseInt(savedTone, 10)));
    }
  } catch (e) {}

  function saveAlarmStorage() {
    try {
      localStorage.setItem('nothing_alarm_enabled', alarmEnabled ? '1' : '0');
      localStorage.setItem('nothing_alarm_hour', '' + alarmHour);
      localStorage.setItem('nothing_alarm_min', '' + alarmMin);
      localStorage.setItem('nothing_alarm_daily', alarmIsDaily ? '1' : '0');
      localStorage.setItem('nothing_alarm_date', alarmDateStr);
      localStorage.setItem('nothing_alarm_tone', '' + alarmToneIdx);
    } catch (e) {}
  }

  function unlockAndGetAudio() {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    return audioCtx;
  }

  function scheduleNote(ctx, freq, startOffset, duration, waveType, peakGain) {
    var now = ctx.currentTime;
    var t0 = now + startOffset;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = waveType || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(peakGain || 0.24, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playRingtoneBurst(toneIdx) {
    var ctx = unlockAndGetAudio();
    if (!ctx) return;
    var idx = typeof toneIdx === 'number' ? toneIdx : alarmToneIdx;
    if (idx === 0) {
      scheduleNote(ctx, 880.0, 0.00, 0.16, 'triangle', 0.28);
      scheduleNote(ctx, 1318.5, 0.11, 0.16, 'triangle', 0.28);
      scheduleNote(ctx, 1108.7, 0.22, 0.16, 'triangle', 0.28);
      scheduleNote(ctx, 1760.0, 0.33, 0.28, 'sine', 0.30);
      return;
    }
    if (idx === 1) {
      scheduleNote(ctx, 2048.0, 0.00, 0.07, 'square', 0.18);
      scheduleNote(ctx, 2048.0, 0.11, 0.07, 'square', 0.18);
      scheduleNote(ctx, 2048.0, 0.22, 0.07, 'square', 0.18);
      scheduleNote(ctx, 2048.0, 0.33, 0.07, 'square', 0.18);
      return;
    }
    if (idx === 2) {
      scheduleNote(ctx, 523.25, 0.00, 0.12, 'sawtooth', 0.18);
      scheduleNote(ctx, 783.99, 0.12, 0.12, 'sawtooth', 0.20);
      scheduleNote(ctx, 1046.5, 0.24, 0.14, 'sawtooth', 0.22);
      scheduleNote(ctx, 1567.98, 0.42, 0.18, 'triangle', 0.28);
      return;
    }
    if (idx === 3) {
      scheduleNote(ctx, 528.0, 0.00, 0.45, 'sine', 0.26);
      scheduleNote(ctx, 792.0, 0.18, 0.45, 'sine', 0.22);
      scheduleNote(ctx, 1056.0, 0.36, 0.55, 'sine', 0.20);
      return;
    }
    scheduleNote(ctx, 980.0, 0.00, 0.15, 'square', 0.22);
    scheduleNote(ctx, 720.0, 0.16, 0.15, 'square', 0.22);
    scheduleNote(ctx, 980.0, 0.32, 0.15, 'square', 0.22);
    scheduleNote(ctx, 720.0, 0.48, 0.15, 'square', 0.22);
  }

  function getDaysInMonth(year, month) { return new Date(year, month, 0).getDate(); }

  function clampEditDate() {
    if (editYear < 2025) editYear = 2025;
    if (editYear > 2099) editYear = 2099;
    if (editMonth < 1) editMonth = 1;
    if (editMonth > 12) editMonth = 12;
    var maxD = getDaysInMonth(editYear, editMonth);
    if (editDay < 1) editDay = 1;
    if (editDay > maxD) editDay = maxD;
  }

  function formatHumanDateFromIso(isoStr) {
    var parts = isoStr.split('-');
    if (parts.length !== 3) return isoStr;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    var dt = new Date(y, m - 1, d);
    return DAYS_SHORT[dt.getDay()] + ' ' + pad2(d) + ' ' + MONTHS_SHORT[m - 1] + ' ' + y;
  }

  function formatShortDateFromIso(isoStr) {
    var parts = isoStr.split('-');
    if (parts.length !== 3) return '';
    return pad2(parseInt(parts[2], 10)) + ' ' + MONTHS_SHORT[parseInt(parts[1], 10) - 1];
  }

  function formatAlarmClock(h24, m) {
    if (use24Hour) return pad2(h24) + ':' + pad2(m);
    var suffix = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return pad2(h12) + ':' + pad2(m) + ' ' + suffix;
  }

  function updateAlarmPill() {
    var pill = document.getElementById('alarm-pill');
    if (alarmEnabled) {
      pill.className = 'top-pill armed';
      var schedTag = alarmIsDaily ? 'DAILY' : formatShortDateFromIso(alarmDateStr);
      pill.innerHTML = 'ALARM: ' + formatAlarmClock(alarmHour, alarmMin) + ' &bull; ' + schedTag;
    } else {
      pill.className = 'top-pill';
      pill.innerHTML = 'ALARM: OFF';
    }
  }

  function renderAlarmEditor() {
    clampEditDate();
    var ampmBtn = document.getElementById('btn-ampm-toggle');
    if (use24Hour) {
      document.getElementById('wh-top').innerHTML = '&#9650; ' + pad2((editHour + 1) % 24);
      document.getElementById('wh-curr').innerHTML = pad2(editHour);
      document.getElementById('wh-bot').innerHTML = '&#9660; ' + pad2((editHour + 23) % 24);
      ampmBtn.innerHTML = '24H';
      ampmBtn.className = 'cte-ampm-btn mode24';
    } else {
      var h12 = editHour % 12;
      if (h12 === 0) h12 = 12;
      document.getElementById('wh-top').innerHTML = '&#9650; ' + pad2((h12 % 12) + 1);
      document.getElementById('wh-curr').innerHTML = pad2(h12);
      document.getElementById('wh-bot').innerHTML = '&#9660; ' + pad2(h12 === 1 ? 12 : h12 - 1);
      ampmBtn.innerHTML = editHour >= 12 ? 'PM' : 'AM';
      ampmBtn.className = 'cte-ampm-btn';
    }

    document.getElementById('wm-top').innerHTML = '&#9650; ' + pad2((editMin + 1) % 60);
    document.getElementById('wm-curr').innerHTML = pad2(editMin);
    document.getElementById('wm-bot').innerHTML = '&#9660; ' + pad2((editMin + 59) % 60);

    var maxD = getDaysInMonth(editYear, editMonth);
    document.getElementById('wd-top').innerHTML = '&#9650; ' + pad2(editDay >= maxD ? 1 : editDay + 1);
    document.getElementById('wd-curr').innerHTML = pad2(editDay);
    document.getElementById('wd-bot').innerHTML = '&#9660; ' + pad2(editDay <= 1 ? maxD : editDay - 1);

    document.getElementById('wmo-tag').innerHTML = 'MONTH (' + MONTHS_SHORT[editMonth - 1] + ')';
    document.getElementById('wmo-top').innerHTML = '&#9650; ' + pad2(editMonth >= 12 ? 1 : editMonth + 1);
    document.getElementById('wmo-curr').innerHTML = pad2(editMonth);
    document.getElementById('wmo-bot').innerHTML = '&#9660; ' + pad2(editMonth <= 1 ? 12 : editMonth - 1);

    document.getElementById('wy-top').innerHTML = '&#9650; ' + Math.min(2099, editYear + 1);
    document.getElementById('wy-curr').innerHTML = '' + editYear;
    document.getElementById('wy-bot').innerHTML = '&#9660; ' + Math.max(2025, editYear - 1);

    var dtObj = new Date(editYear, editMonth - 1, editDay);
    var dow = dtObj.getDay();
    document.getElementById('wk-short').innerHTML = DAYS_SHORT[dow];
    document.getElementById('wk-full').innerHTML = DAYS_FULL[dow];
    document.getElementById('wk-date-str').innerHTML = pad2(editDay) + ' ' + MONTHS_SHORT[editMonth - 1] + ' ' + editYear;
    document.getElementById('sched-mode-toggle').innerHTML = editIsDaily ? 'MODE: EVERY DAY' : 'MODE: SPECIFIC DATE';

    for (var i = 0; i < 5; i++) {
      document.getElementById('tone-' + i).className = i === editToneIdx ? 'tone-btn selected' : 'tone-btn';
    }
  }

  function bindScrollWheel(wheelId, topId, botId, onStep) {
    var el = document.getElementById(wheelId);
    var topEl = document.getElementById(topId);
    var botEl = document.getElementById(botId);
    var lastWheelTime = 0;
    var touchStartY = 0;

    function handleWheel(e) {
      e = e || window.event;
      if (e.preventDefault) e.preventDefault();
      var nowMs = new Date().getTime();
      if (nowMs - lastWheelTime < 45) return;
      lastWheelTime = nowMs;
      var delta = typeof e.deltaY === 'number' ? e.deltaY : (typeof e.wheelDelta === 'number' ? -e.wheelDelta : e.detail);
      if (delta < 0) onStep(1);
      else if (delta > 0) onStep(-1);
    }

    if (el.addEventListener) {
      el.addEventListener('wheel', handleWheel, false);
      el.addEventListener('mousewheel', handleWheel, false);
      el.addEventListener('DOMMouseScroll', handleWheel, false);
      el.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches.length > 0) touchStartY = e.touches[0].clientY;
      }, false);
      el.addEventListener('touchmove', function (e) {
        if (e.preventDefault) e.preventDefault();
        if (e.touches && e.touches.length > 0) {
          var currentY = e.touches[0].clientY;
          var diff = touchStartY - currentY;
          if (Math.abs(diff) >= 18) {
            touchStartY = currentY;
            onStep(diff > 0 ? 1 : -1);
          }
        }
      }, false);
    }

    topEl.onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); onStep(1); };
    botEl.onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); onStep(-1); };
  }

  function stepEditHour(delta) {
    if (use24Hour) {
      editHour = (editHour + delta + 24) % 24;
    } else {
      var isPm = editHour >= 12;
      var h12 = ((editHour % 12) + delta + 12) % 12;
      editHour = isPm ? h12 + 12 : h12;
    }
    renderAlarmEditor();
  }
  function stepEditMin(delta) { editMin = (editMin + delta + 60) % 60; renderAlarmEditor(); }
  function stepEditDay(delta) {
    editIsDaily = false;
    var maxD = getDaysInMonth(editYear, editMonth);
    editDay += delta;
    if (editDay > maxD) editDay = 1;
    if (editDay < 1) editDay = maxD;
    renderAlarmEditor();
  }
  function stepEditMonth(delta) {
    editIsDaily = false;
    editMonth += delta;
    if (editMonth > 12) editMonth = 1;
    if (editMonth < 1) editMonth = 12;
    clampEditDate();
    renderAlarmEditor();
  }
  function stepEditYear(delta) { editIsDaily = false; editYear += delta; clampEditDate(); renderAlarmEditor(); }

  function openAlarmModal() {
    editHour = alarmHour;
    editMin = alarmMin;
    editIsDaily = alarmIsDaily;
    editToneIdx = alarmToneIdx;
    var parts = alarmDateStr.split('-');
    if (parts.length === 3) {
      editYear = parseInt(parts[0], 10);
      editMonth = parseInt(parts[1], 10);
      editDay = parseInt(parts[2], 10);
    } else {
      var d = new Date();
      editYear = d.getFullYear(); editMonth = d.getMonth() + 1; editDay = d.getDate();
    }
    renderAlarmEditor();
    document.getElementById('alarm-modal').className = 'modal-backdrop open';
  }

  function closeAlarmModal() { document.getElementById('alarm-modal').className = 'modal-backdrop'; }

  function openThemeModal() {
    document.getElementById('hex-error-msg').innerHTML = '';
    updateThemeModalSelection();
    document.getElementById('theme-modal').className = 'modal-backdrop open';
  }

  function closeThemeModal() {
    document.getElementById('theme-modal').className = 'modal-backdrop';
  }

  // ============================================================
  // DETAILED BRIEFING READER MODAL LOGIC
  // ============================================================
  function renderDetailModal() {
    var list = detailState.items || [];
    var total = list.length;

    if (total === 0) {
      document.getElementById('detail-mod-header').innerHTML = detailState.modLabel + ' &bull; DETAILED BRIEFING';
      document.getElementById('detail-count-header').innerHTML = 'ITEM 00 / 00';
      document.getElementById('detail-full-title').innerHTML = 'No briefings loaded yet';
      document.getElementById('detail-source').innerHTML = 'SOURCE: LIVE FEED';
      document.getElementById('detail-scope').innerHTML = 'SCOPE: ' + detailState.scopeLabel;
      document.getElementById('detail-age').innerHTML = 'STATUS: SYNCING';
      document.getElementById('detail-full-body').innerHTML = 'Waiting for upstream telemetry feed to finish syncing. Tap BACK TO HOME SCREEN or wait a few seconds.';
      document.getElementById('detail-link-row').innerHTML = '';
      return;
    }

    var idx = ((detailState.index % total) + total) % total;
    detailState.index = idx;
    var item = list[idx];

    document.getElementById('detail-mod-header').innerHTML =
      detailState.modLabel + ' &bull; DETAILED BRIEFING';
    document.getElementById('detail-count-header').innerHTML =
      'ITEM ' + pad2(idx + 1) + ' / ' + pad2(total);

    document.getElementById('detail-full-title').innerHTML =
      item.fullTitle || item.title || '--';
    document.getElementById('detail-source').innerHTML =
      'SOURCE: ' + (item.source || 'WIRE').toUpperCase();
    document.getElementById('detail-scope').innerHTML =
      'TAG: ' + (item.regionLabel || item.tag || detailState.scopeLabel || 'BRIEF').toUpperCase();
    document.getElementById('detail-age').innerHTML =
      'UPDATED: ' + (item.age || 'LIVE');
    document.getElementById('detail-full-body').innerHTML =
      item.fullBrief || item.brief || '--';

    var linkRow = document.getElementById('detail-link-row');
    if (item.link) {
      linkRow.style.display = 'block';
      linkRow.innerHTML = 'REFERENCE URL: ' + item.link;
    } else {
      linkRow.style.display = 'none';
      linkRow.innerHTML = '';
    }

    var scrollEl = document.getElementById('detail-scroll-area');
    if (scrollEl) scrollEl.scrollTop = 0;
  }

  function openDetailModalForCard(cardObj) {
    if (!cardObj || !cardObj.isBrief) return;
    detailState.modLabel = cardObj.mod || 'BRIEFING';
    detailState.scopeLabel = cardObj.kicker || 'GLOBAL';
    detailState.items = cardObj.items || [];
    detailState.index = cardObj.activeIdx || 0;
    isDetailOpen = true;
    renderDetailModal();
    document.getElementById('detail-modal').className = 'modal-backdrop open';
  }

  function closeDetailModal() {
    isDetailOpen = false;
    groupStartTime = new Date().getTime();
    document.getElementById('detail-modal').className = 'modal-backdrop';
  }

  function startAlarmRinging() {
    if (isRinging) return;
    isRinging = true;
    document.body.className = 'alarm-active';
    document.getElementById('ring-time-text').innerHTML = formatAlarmClock(alarmHour, alarmMin);
    var schedText = alarmIsDaily ? 'DAILY SCHEDULE' : formatHumanDateFromIso(alarmDateStr);
    document.getElementById('ring-sub-text').innerHTML = schedText + ' &bull; ' + TONE_NAMES[alarmToneIdx];
    document.getElementById('ring-overlay').className = 'ring-backdrop ringing';

    if (!alarmIsDaily) {
      alarmEnabled = false;
      saveAlarmStorage();
      updateAlarmPill();
    }
    playRingtoneBurst(alarmToneIdx);
    ringChimeTimer = setInterval(function () { playRingtoneBurst(alarmToneIdx); }, 1450);
    ringSafetyTimer = setTimeout(function () {
      if (ringChimeTimer) { clearInterval(ringChimeTimer); ringChimeTimer = null; }
    }, 180000);
  }

  function stopAlarmRinging() {
    isRinging = false;
    if (ringChimeTimer) { clearInterval(ringChimeTimer); ringChimeTimer = null; }
    if (ringSafetyTimer) { clearTimeout(ringSafetyTimer); ringSafetyTimer = null; }
    document.getElementById('ring-overlay').className = 'ring-backdrop';
    updateClock();
  }

  function snoozeAlarm5Min() {
    stopAlarmRinging();
    var future = new Date(new Date().getTime() + 5 * 60000);
    alarmHour = future.getHours();
    alarmMin = future.getMinutes();
    if (!alarmIsDaily) {
      alarmDateStr = buildIsoDate(future.getFullYear(), future.getMonth() + 1, future.getDate());
    }
    alarmEnabled = true;
    lastTriggeredMinuteKey = '';
    saveAlarmStorage();
    updateAlarmPill();
  }

  function formatCommas(num) {
    var str = '' + Math.floor(num);
    var out = '';
    var count = 0;
    for (var i = str.length - 1; i >= 0; i--) {
      out = str.charAt(i) + out;
      count++;
      if (count % 3 === 0 && i !== 0 && str.charAt(i - 1) !== '-') out = ',' + out;
    }
    return out;
  }

  function updateNightMode(hour) {
    if (isRinging) return;
    var isNight;
    var btnEl = document.getElementById('night-btn');
    if (nightOverride !== null) {
      isNight = nightOverride;
      btnEl.innerHTML = isNight ? 'NIGHT: ON' : 'NIGHT: OFF';
    } else {
      isNight = (hour >= 23 || hour < 6);
      btnEl.innerHTML = isNight ? 'NIGHT: AUTO (DIM)' : 'NIGHT: AUTO';
    }
    document.body.className = isNight ? 'night-mode' : '';
  }

  function updateDayMeter(now) {
    var secToday = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    var pct = Math.min(100, Math.floor((secToday / 86400) * 100));
    var activePips = Math.round((pct / 100) * 12);
    var html = '';
    for (var i = 0; i < 12; i++) html += '<span class="day-pip' + (i < activePips ? ' on' : '') + '"></span>';
    document.getElementById('day-pips').innerHTML = html;
    document.getElementById('day-pct-label').innerHTML = 'DAY ' + pct + '%';
  }

  function updateClock() {
    var now = new Date();
    var rawHours = now.getHours();
    var mins = now.getMinutes();
    var secs = now.getSeconds();
    var hours = rawHours;
    var ampmStr = '24H';
    var todayIso = buildIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());

    updateNightMode(rawHours);

    var dateMatches = alarmIsDaily || (todayIso === alarmDateStr);
    if (alarmEnabled && !isRinging && dateMatches && rawHours === alarmHour && mins === alarmMin && secs <= 2) {
      var minKey = todayIso + '-' + rawHours + ':' + mins;
      if (minKey !== lastTriggeredMinuteKey) {
        lastTriggeredMinuteKey = minKey;
        startAlarmRinging();
      }
    }

    if (!use24Hour) {
      ampmStr = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      if (hours === 0) hours = 12;
    }

    var secStr = ':' + pad2(secs);
    if (secStr !== lastRenderedSecKey) {
      lastRenderedSecKey = secStr;
      document.getElementById('svg-sec').innerHTML = buildPixelSvg(secStr, 5, 1, THEME_PALETTE.c100, THEME_PALETTE.c15, 32);
      updateDayMeter(now);
    }

    var hmStr = pad2(hours) + pad2(mins);
    var dateStr = DAYS_SHORT[now.getDay()] + ' ' + pad2(now.getDate()) + ' ' + MONTHS_SHORT[now.getMonth()] + ' ' + now.getFullYear();
    var colonVisible = (secs % 2 === 0);
    var renderKey = hmStr + '|' + dateStr + '|' + ampmStr + '|' + (colonVisible ? '1' : '0') + '|' + currentThemeHex;
    if (renderKey === lastRenderedClockKey) return;
    lastRenderedClockKey = renderKey;

    document.getElementById('svg-date').innerHTML = buildPixelSvg(dateStr, 5, 1, THEME_PALETTE.c100, null, 32);
    document.getElementById('svg-ampm').innerHTML = buildPixelSvg(ampmStr, 5, 1, THEME_PALETTE.onAccent, null, 32);

    var dChars = hmStr.split('');
    document.getElementById('svg-d0').innerHTML = buildPixelSvg(dChars[0], 18, 2, THEME_PALETTE.c100, THEME_PALETTE.c15, 168);
    document.getElementById('svg-d1').innerHTML = buildPixelSvg(dChars[1], 18, 2, THEME_PALETTE.c100, THEME_PALETTE.c15, 168);
    document.getElementById('svg-d2').innerHTML = buildPixelSvg(dChars[2], 18, 2, THEME_PALETTE.c100, THEME_PALETTE.c15, 168);
    document.getElementById('svg-d3').innerHTML = buildPixelSvg(dChars[3], 18, 2, THEME_PALETTE.c100, THEME_PALETTE.c15, 168);
    document.getElementById('svg-colon').innerHTML = buildPixelSvg(':', 18, 2, colonVisible ? THEME_PALETTE.c100 : THEME_PALETTE.c20, null, 168);
  }

  function buildMeterHtml(pct, leftText, rightText, isGreen) {
    var safePct = Math.max(2, Math.min(100, pct));
    return '<div class="meter-track"><div class="meter-fill' + (isGreen ? ' green' : '') + '" style="width:' + safePct + '%;"></div></div>' +
      '<div class="meter-labels"><span class="ml-left">' + leftText + '</span><span class="ml-right">' + rightText + '</span><div class="clear"></div></div>';
  }

  function buildDualBoxHtml(leftTag, leftVal, rightTag, rightVal) {
    return '<div class="dual-box"><div class="dual-cell"><span class="dual-tag">' + leftTag + '</span><span class="dual-val">' + leftVal + '</span></div>' +
      '<div class="dual-cell right"><span class="dual-tag">' + rightTag + '</span><span class="dual-val">' + rightVal + '</span></div></div>';
  }

  function buildAqiBarHtml(usAqi) {
    var colors = ['#4cd964', '#ffd60a', '#ff9f0a', '#ff453a', '#bf5af2', '#ac1c3a'];
    var activeIdx = usAqi > 300 ? 5 : (usAqi > 200 ? 4 : (usAqi > 150 ? 3 : (usAqi > 100 ? 2 : (usAqi > 50 ? 1 : 0))));
    var segs = '';
    for (var i = 0; i < 6; i++) segs += '<div class="aqi-seg' + (i === activeIdx ? ' active' : '') + '" style="background-color:' + colors[i] + ';"></div>';
    return '<div class="aqi-bar">' + segs + '</div><div class="meter-labels"><span class="ml-left">0 GOOD</span><span class="ml-right">300+ HAZ</span><div class="clear"></div></div>';
  }

  function makeBriefCard(modLabel, kickerLabel, list, idxOffset, fallbackTitle, fallbackBrief, fallbackFooter) {
    if (!list || list.length === 0) {
      return {
        mod: modLabel,
        kicker: kickerLabel,
        isBrief: true,
        items: [],
        activeIdx: 0,
        headline: fallbackTitle,
        brief: fallbackBrief,
        footer: fallbackFooter
      };
    }
    var idx = (itemCycleIndex + idxOffset) % list.length;
    var item = list[idx];
    var scopeTag = item.regionLabel || item.tag || kickerLabel;
    return {
      mod: modLabel,
      kicker: scopeTag,
      isBrief: true,
      items: list,
      activeIdx: idx,
      headline: item.title,
      brief: item.brief,
      footer: (item.source || 'WIRE').toUpperCase() + ' &bull; ' + (item.age || 'LIVE') + ' &bull; ' + (idx + 1) + '/' + list.length
    };
  }

  function resolveCrimeAlertList() {
    if (!apiData || !apiData.irl || !apiData.irl.crime) {
      return { scope: 'JAIPUR', items: [] };
    }
    var c = apiData.irl.crime;
    var hasJaipur = c.jaipur && c.jaipur.length > 0;

    if (hasJaipur && jaipurCrimeRepeatCount <= 2) {
      return { scope: 'JAIPUR', items: c.jaipur };
    }
    if (c.india && c.india.length > 0 && jaipurCrimeRepeatCount <= 5) {
      return { scope: 'INDIA', items: c.india };
    }
    if (c.asia && c.asia.length > 0 && jaipurCrimeRepeatCount <= 8) {
      return { scope: 'ASIA', items: c.asia };
    }
    if (c.world && c.world.length > 0) {
      return { scope: 'WORLDWIDE', items: c.world };
    }
    if (c.india && c.india.length > 0) return { scope: 'INDIA', items: c.india };
    return { scope: 'JAIPUR', items: c.jaipur || [] };
  }

  function resolveNaturalDisasterItem() {
    if (!apiData || !apiData.irl || !apiData.irl.disasters) {
      return {
        mod: 'IRL // HAZARD',
        kicker: 'JAIPUR',
        isBrief: true,
        items: [],
        activeIdx: 0,
        headline: 'Scanning seismic & weather hazard feeds...',
        brief: 'Monitoring Jaipur, India, Asia, and global USGS/GDACS natural disaster telemetry.',
        footer: 'USGS &bull; GDACS LIVE MONITOR'
      };
    }

    var d = apiData.irl.disasters;
    var orderedPools = [];
    if (d.jaipur && d.jaipur.length > 0) orderedPools.push({ name: 'JAIPUR', list: d.jaipur });
    if (d.india && d.india.length > 0) orderedPools.push({ name: 'INDIA', list: d.india });
    if (d.asia && d.asia.length > 0) orderedPools.push({ name: 'ASIA', list: d.asia });
    if (d.world && d.world.length > 0) orderedPools.push({ name: 'WORLDWIDE', list: d.world });

    if (orderedPools.length === 0) {
      return {
        mod: 'IRL // HAZARD',
        kicker: 'CLEAR',
        isBrief: true,
        items: [],
        activeIdx: 0,
        headline: 'No severe natural disasters reported',
        brief: 'No active earthquakes, cyclones, or severe hazard alerts detected across monitored zones.',
        footer: 'USGS &bull; GDACS LIVE MONITOR'
      };
    }

    var pool = orderedPools[disasterRegionTurn % orderedPools.length];
    var itemIdx = itemCycleIndex % pool.list.length;
    var item = pool.list[itemIdx];

    return {
      mod: 'IRL // HAZARD',
      kicker: pool.name,
      isBrief: true,
      items: pool.list,
      activeIdx: itemIdx,
      headline: item.title,
      brief: item.brief,
      footer: (item.source || 'HAZARD').toUpperCase() + ' &bull; ' + (item.age || 'LIVE') + ' &bull; ZONE ' + ((disasterRegionTurn % orderedPools.length) + 1) + '/' + orderedPools.length
    };
  }

  function getGroupCards(groupIdx) {
    var city = (apiData && apiData.city) ? apiData.city : 'Jaipur';

    // GROUP 01: TECH AROUND WORLD
    if (groupIdx === 0) {
      var tList = apiData && apiData.tech ? apiData.tech.updates : [];
      var gList = apiData && apiData.tech ? apiData.tech.giveaways : [];
      var hList = apiData && apiData.tech ? apiData.tech.hackers : [];

      return [
        makeBriefCard(
          'TECH // GLOBAL',
          'Inventions & Tech',
          tList,
          0,
          'Syncing global tech & invention briefings...',
          'Fetching latest breakthroughs, scientific discoveries, AI models, and major platform updates.',
          'TAP CARD FOR FULL BRIEF &bull; 45S ROLLOUT'
        ),
        makeBriefCard(
          'FREE // CLAIM',
          'Giveaways & Perks',
          gList,
          0,
          'Scanning digital & physical freebies...',
          'Checking claimable free games, cloud/server credits, AI perks, crypto drops, and physical freebies.',
          'TAP CARD FOR FULL BRIEF &bull; FREEBIES'
        ),
        makeBriefCard(
          'CYBER // OPS',
          'Hackers & SecOps',
          hList,
          0,
          'Loading cyber threat & tool intelligence...',
          'Tracking active hacked scenarios, CISA exploited vulnerabilities, and open-source security tools.',
          'TAP CARD FOR FULL BRIEF &bull; SECOPS'
        )
      ];
    }

    // GROUP 02: JAIPUR ATMOSPHERE & SOLAR
    if (groupIdx === 1) {
      var cWeather = { mod: 'S4 // ATMOS', kicker: city + ' Weather', main: '--', graphic: buildDualBoxHtml('CONDITION', 'SYNCING', 'FEELS LIKE', '--'), footer: 'WAITING FOR OPEN-METEO FEED' };
      if (apiData && apiData.weather) {
        cWeather.main = apiData.weather.tempC + '&deg;C';
        cWeather.graphic = '<div class="dual-box"><div class="dual-cell"><span class="dual-tag">SKY STATUS</span><span class="dual-val">' + apiData.weather.condition + '</span></div>' +
          '<div class="dual-cell right" style="width:68px; text-align:center;">' + buildWeatherIconSvg(apiData.weather.condition) + '</div></div>';
        cWeather.footer = 'FEELS LIKE ' + apiData.weather.feelsC + '&deg;C &bull; WIND ' + apiData.weather.windKmh + ' KM/H';
      }
      var cAir = { mod: 'S5 // AIR', kicker: city + ' Air Quality', main: '--', graphic: buildAqiBarHtml(0), footer: 'WAITING FOR AQI SENSOR' };
      if (apiData && apiData.air) {
        cAir.main = 'AQI ' + apiData.air.usAqi;
        cAir.graphic = buildAqiBarHtml(apiData.air.usAqi);
        cAir.footer = 'STATUS: ' + apiData.air.label.toUpperCase() + ' &bull; PM2.5 ' + apiData.air.pm25 + ' &micro;g/m&sup3;';
      }
      var cSun = { mod: 'S11 // SOLAR', kicker: 'Sunrise &amp; Sunset', main: '--', graphic: buildDualBoxHtml('SUNRISE', '--:--', 'SUNSET', '--:--'), footer: 'SOLAR HORIZON CYCLE' };
      if (apiData && apiData.sun) {
        cSun.main = apiData.sun.sunrise;
        cSun.graphic = buildDualBoxHtml('DAWN RISE', apiData.sun.sunrise, 'DUSK SET', apiData.sun.sunset);
        cSun.footer = city.toUpperCase() + ' LOCAL SOLAR TIMINGS';
      }
      return [cWeather, cAir, cSun];
    }

    // GROUP 03: IRL ALERTS (CRIME/MAN-MADE, NATURAL DISASTERS, WORLD GOV ACTIONS)
    if (groupIdx === 2) {
      var crimeResolved = resolveCrimeAlertList();
      var cCrime = makeBriefCard(
        'IRL // CRIME+',
        crimeResolved.scope,
        crimeResolved.items,
        0,
        'Monitoring ' + crimeResolved.scope + ' crime & incident wire...',
        'Prioritizing new Jaipur crime and man-made incident alerts; auto-broadens to India, Asia & World.',
        'TAP CARD FOR FULL BRIEF &bull; ' + crimeResolved.scope
      );

      var cDisaster = resolveNaturalDisasterItem();

      var govList = apiData && apiData.irl ? apiData.irl.gov : [];
      var cGov = makeBriefCard(
        'GOV // WORLD',
        'Global Policy',
        govList,
        0,
        'Syncing world government statements & actions...',
        'Tracking major national decrees, treaties, sanctions, and diplomatic actions worldwide.',
        'TAP CARD FOR FULL BRIEF &bull; GOV WIRE'
      );

      return [cCrime, cDisaster, cGov];
    }

    // GROUP 04: GAMING (VALORANT, STEAM, LIVE GAMING BRIEFINGS)
    var cVal = { mod: 'RIOT // MMR', kicker: 'Valorant Comp Rank', main: '--', graphic: buildMeterHtml(0, '0 RR', '100 RR', false), footer: 'ARKEE#FTW &bull; AP SERVER' };
    if (apiData && apiData.valorant) {
      cVal.main = apiData.valorant.rank;
      var rrVal = apiData.valorant.rr || 0;
      var deltaTxt = '0 RR';
      if (typeof apiData.valorant.lastChange === 'number') {
        var dSign = apiData.valorant.lastChange >= 0 ? '+' : '';
        deltaTxt = 'LAST: ' + dSign + apiData.valorant.lastChange + ' RR';
      }
      cVal.graphic = buildMeterHtml(rrVal, rrVal + ' / 100 RR', deltaTxt, rrVal >= 50);
      cVal.footer = apiData.valorant.note ? (apiData.valorant.riotId + ' &bull; ' + apiData.valorant.note) : (apiData.valorant.riotId + (apiData.valorant.peak ? (' &bull; PEAK: ' + apiData.valorant.peak.toUpperCase()) : ''));
    }

    var cSteam = { mod: 'STEAM // LIVE', kicker: 'Most Played on Steam', main: '--', graphic: buildDualBoxHtml('#1 CONCURRENT', '--', '#2 RUNNER UP', '--'), footer: 'VALVE LIVE PLAYER TELEMETRY' };
    if (apiData && apiData.steam) {
      cSteam.main = apiData.steam.topName;
      cSteam.graphic = buildDualBoxHtml('#1 LIVE PLAYERS', formatCommas(apiData.steam.topPlayers), '#2 ' + (apiData.steam.runnerUpName || 'DOTA 2').toUpperCase(), formatCommas(apiData.steam.runnerUpPlayers));
      cSteam.footer = 'GLOBAL CONCURRENT STEAM PLAYERS ONLINE';
    }

    var gNewsList = apiData && apiData.news ? apiData.news : [];
    var cNews = makeBriefCard(
      'WIRE // GAMING',
      'Gaming Brief',
      gNewsList,
      0,
      'Syncing live gaming & esports briefings...',
      'Aggregating major game patches, tournament results, and studio announcements worldwide.',
      'TAP CARD FOR FULL BRIEF &bull; GAMING'
    );

    return [cVal, cSteam, cNews];
  }

  function renderCards() {
    var cards = getGroupCards(currentGroup);
    currentRenderedCards = cards;

    for (var i = 0; i < 3; i++) {
      var c = cards[i];
      var cardEl = document.getElementById('card-' + i);
      cardEl.className = c.isBrief ? 'big-card brief-card' : 'big-card';

      document.getElementById('mod-' + i).innerHTML = c.mod;
      document.getElementById('k-' + i).innerHTML = c.kicker;

      var hwEl = document.getElementById('hw-' + i);
      var graphicEl = document.getElementById('g-' + i);

      if (c.isBrief) {
        hwEl.className = 'card-hero-wrap brief-wrap';
        hwEl.innerHTML =
          '<div class="brief-headline">' + c.headline + '</div>' +
          '<div class="brief-divider"></div>' +
          '<div class="brief-summary">' + c.brief + '</div>';
        graphicEl.style.display = 'none';
      } else {
        hwEl.className = 'card-hero-wrap';
        hwEl.innerHTML = '<div class="card-main">' + c.main + '</div>';
        graphicEl.style.display = 'block';
        graphicEl.innerHTML = c.graphic;
      }

      document.getElementById('f-' + i).innerHTML = c.footer;
    }

    for (var t = 0; t < totalGroups; t++) {
      document.getElementById('tab-' + t).className = t === currentGroup ? 'gtab active' : 'gtab';
    }
  }

  function onEnterGroup(groupIdx) {
    if (groupIdx === 2) {
      if (apiData && apiData.irl && apiData.irl.crime && apiData.irl.crime.jaipur && apiData.irl.crime.jaipur.length > 0) {
        jaipurCrimeRepeatCount++;
        saveJaipurCrimeTracker();
      }
      disasterRegionTurn++;
    }
  }

  function switchToGroup(targetIdx) {
    var rowEl = document.getElementById('cards-row');
    rowEl.className = 'cards-row fading';
    setTimeout(function () {
      currentGroup = targetIdx % totalGroups;
      groupStartTime = new Date().getTime();
      onEnterGroup(currentGroup);
      renderCards();
      rowEl.className = 'cards-row';
    }, 200);
  }

  function handleCardClick(cardSlotIdx, e) {
    if (e && e.stopPropagation) e.stopPropagation();
    var cardObj = currentRenderedCards[cardSlotIdx];
    if (cardObj && cardObj.isBrief) {
      openDetailModalForCard(cardObj);
    } else {
      switchToGroup(currentGroup + 1);
    }
  }

  function fetchStats() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/stats?t=' + new Date().getTime(), true);
    xhr.timeout = 10000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            apiData = JSON.parse(xhr.responseText);
            updateJaipurCrimeSignature(apiData);
            var now = new Date();
            document.getElementById('sync-led').className = 'led-dot live';
            document.getElementById('sync-label').innerHTML = 'ONLINE &bull; ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
            renderCards();
          } catch (e) {
            document.getElementById('sync-label').innerHTML = 'PARSE RETRY';
          }
        } else {
          document.getElementById('sync-led').className = 'led-dot';
          document.getElementById('sync-label').innerHTML = 'OFFLINE &bull; LOCAL LIVE';
        }
      }
    };
    xhr.onerror = function () {
      document.getElementById('sync-led').className = 'led-dot';
      document.getElementById('sync-label').innerHTML = 'OFFLINE &bull; LOCAL LIVE';
    };
    xhr.send();
  }

  function shiftPixels() {
    var offsets = [[0, 0], [1, 1], [2, 0], [1, -1], [-1, -1], [-2, 0], [-1, 1]];
    burnInStep = (burnInStep + 1) % offsets.length;
    var appEl = document.getElementById('app');
    appEl.style.left = offsets[burnInStep][0] + 'px';
    appEl.style.top = offsets[burnInStep][1] + 'px';
  }

  // Card Click Handlers (Opens Detailed Briefing Reader for Briefing Cards)
  document.getElementById('card-0').onclick = function (e) { handleCardClick(0, e); };
  document.getElementById('card-1').onclick = function (e) { handleCardClick(1, e); };
  document.getElementById('card-2').onclick = function (e) { handleCardClick(2, e); };

  // Detailed Briefing Reader Modal Controls
  document.getElementById('detail-modal').onclick = function () { closeDetailModal(); };
  document.getElementById('detail-modal-box').onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); };
  document.getElementById('btn-detail-home').onclick = function () { closeDetailModal(); };
  document.getElementById('btn-detail-prev').onclick = function () {
    if (detailState.items && detailState.items.length > 0) {
      detailState.index = (detailState.index - 1 + detailState.items.length) % detailState.items.length;
      renderDetailModal();
    }
  };
  document.getElementById('btn-detail-next').onclick = function () {
    if (detailState.items && detailState.items.length > 0) {
      detailState.index = (detailState.index + 1) % detailState.items.length;
      renderDetailModal();
    }
  };

  // Group Tabs & Clock Controls
  document.getElementById('tab-0').onclick = function () { switchToGroup(0); };
  document.getElementById('tab-1').onclick = function () { switchToGroup(1); };
  document.getElementById('tab-2').onclick = function () { switchToGroup(2); };
  document.getElementById('tab-3').onclick = function () { switchToGroup(3); };

  document.getElementById('quote-console').onclick = function () {
    quoteIndex = (quoteIndex + 1) % MOTIVATIONAL_QUOTES.length;
    lastQuoteRotateTime = new Date().getTime();
    renderQuote(true);
  };

  document.getElementById('clock-console').onclick = function () {
    use24Hour = !use24Hour;
    lastRenderedClockKey = '';
    updateClock();
    updateAlarmPill();
  };

  document.getElementById('night-btn').onclick = function (e) {
    if (e && e.stopPropagation) e.stopPropagation();
    nightOverride = nightOverride === null ? true : (nightOverride === true ? false : null);
    updateClock();
  };

  // Theme Modal Controls
  document.getElementById('theme-pill').onclick = function (e) {
    if (e && e.stopPropagation) e.stopPropagation();
    openThemeModal();
  };
  document.getElementById('theme-modal').onclick = function () { closeThemeModal(); };
  document.getElementById('theme-modal-box').onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); };

  for (var pIdx = 0; pIdx < 8; pIdx++) {
    (function (btnEl) {
      if (!btnEl) return;
      btnEl.onclick = function () {
        var chosenHex = btnEl.getAttribute('data-hex');
        document.getElementById('hex-error-msg').innerHTML = '';
        applyThemeHex(chosenHex, true);
      };
    })(document.getElementById('preset-' + pIdx));
  }

  document.getElementById('hex-code-input').oninput = function () {
    var norm = normalizeHex(this.value);
    if (norm) {
      document.getElementById('hex-preview-swatch').style.backgroundColor = norm;
      document.getElementById('hex-error-msg').innerHTML = '';
    }
  };

  document.getElementById('hex-code-input').onkeydown = function (e) {
    e = e || window.event;
    if (e.keyCode === 13) {
      if (e.preventDefault) e.preventDefault();
      document.getElementById('btn-apply-hex').onclick();
    }
  };

  document.getElementById('btn-apply-hex').onclick = function () {
    var val = document.getElementById('hex-code-input').value;
    var ok = applyThemeHex(val, true);
    if (!ok) {
      document.getElementById('hex-error-msg').innerHTML = 'INVALID HEX CODE — USE #RRGGBB (E.G. #00E5FF)';
    } else {
      document.getElementById('hex-error-msg').innerHTML = '';
    }
  };

  document.getElementById('btn-theme-reset').onclick = function () {
    document.getElementById('hex-error-msg').innerHTML = '';
    applyThemeHex(DEFAULT_THEME_HEX, true);
  };

  document.getElementById('btn-theme-close').onclick = function () {
    closeThemeModal();
  };

  // Alarm Modal Controls
  document.getElementById('alarm-pill').onclick = function (e) {
    if (e && e.stopPropagation) e.stopPropagation();
    openAlarmModal();
  };
  document.getElementById('alarm-modal').onclick = function () { closeAlarmModal(); };
  document.getElementById('alarm-modal-box').onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); };

  bindScrollWheel('wheel-hour', 'wh-top', 'wh-bot', stepEditHour);
  bindScrollWheel('wheel-min', 'wm-top', 'wm-bot', stepEditMin);
  bindScrollWheel('wheel-day', 'wd-top', 'wd-bot', stepEditDay);
  bindScrollWheel('wheel-month', 'wmo-top', 'wmo-bot', stepEditMonth);
  bindScrollWheel('wheel-year', 'wy-top', 'wy-bot', stepEditYear);

  document.getElementById('btn-ampm-toggle').onclick = function () {
    if (use24Hour) {
      use24Hour = false;
      lastRenderedClockKey = '';
      updateClock();
      updateAlarmPill();
    } else {
      editHour = (editHour + 12) % 24;
    }
    renderAlarmEditor();
  };

  document.getElementById('sched-mode-toggle').onclick = function () {
    editIsDaily = !editIsDaily;
    renderAlarmEditor();
  };

  function selectTone(idx) { editToneIdx = idx; renderAlarmEditor(); playRingtoneBurst(idx); }
  document.getElementById('tone-0').onclick = function () { selectTone(0); };
  document.getElementById('tone-1').onclick = function () { selectTone(1); };
  document.getElementById('tone-2').onclick = function () { selectTone(2); };
  document.getElementById('tone-3').onclick = function () { selectTone(3); };
  document.getElementById('tone-4').onclick = function () { selectTone(4); };

  document.getElementById('btn-alarm-save').onclick = function () {
    unlockAndGetAudio();
    alarmHour = editHour;
    alarmMin = editMin;
    alarmIsDaily = editIsDaily;
    alarmDateStr = buildIsoDate(editYear, editMonth, editDay);
    alarmToneIdx = editToneIdx;
    alarmEnabled = true;
    lastTriggeredMinuteKey = '';
    saveAlarmStorage();
    updateAlarmPill();
    closeAlarmModal();
  };

  document.getElementById('btn-alarm-off').onclick = function () {
    alarmEnabled = false;
    saveAlarmStorage();
    updateAlarmPill();
    closeAlarmModal();
  };

  document.getElementById('btn-alarm-test').onclick = function () { playRingtoneBurst(editToneIdx); };
  document.getElementById('btn-snooze').onclick = function () { snoozeAlarm5Min(); };
  document.getElementById('btn-dismiss').onclick = function () { stopAlarmRinging(); };

  // Main 250ms tick loop (pauses group auto-rotation while reading a detailed brief)
  setInterval(function () {
    var nowMs = new Date().getTime();
    if (!isDetailOpen) {
      if (nowMs - groupStartTime >= ROTATION_MS) {
        switchToGroup(currentGroup + 1);
      }
      if (nowMs - lastItemRotateTime >= ITEM_ROTATE_MS) {
        lastItemRotateTime = nowMs;
        itemCycleIndex++;
        disasterRegionTurn++;
        renderCards();
      }
    }
    if (nowMs - lastQuoteRotateTime >= QUOTE_ROTATE_MS) {
      lastQuoteRotateTime = nowMs;
      quoteIndex = (quoteIndex + 1) % MOTIVATIONAL_QUOTES.length;
      renderQuote(true);
    }
    updateClock();
  }, 250);

  setInterval(fetchStats, 60000);
  setInterval(shiftPixels, 180000);

  applyThemeHex(currentThemeHex, false);
  renderQuote(false);
  updateAlarmPill();
  updateClock();
  renderCards();
  fetchStats();
})();