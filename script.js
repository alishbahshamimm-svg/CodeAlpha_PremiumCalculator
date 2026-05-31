/* ============================================================
   NOVA CALCULATOR PRO — script.js
   Full-featured vanilla JS calculator engine
   ============================================================ */

'use strict';

/* ──────────────────────────────────────────
   STATE
────────────────────────────────────────── */
const state = {
  display:       '0',
  expression:    '',
  operator:      null,
  prevValue:     null,
  newInput:      true,
  memory:        0,
  history:       [],
  theme:         'dark',
  colorTheme:    'purple',
  mode:          'standard',  // 'standard' | 'scientific' | 'converter'
  convMode:      'currency',
  pendingPow:    false,
  pendingMod:    false,
  sciPad:        false,
};

/* ──────────────────────────────────────────
   DOM REFS
────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const DOM = {
  displayMain:    $('display-main'),
  displayExpr:    $('display-expr'),
  displayPreview: $('display-preview'),
  memDisplay:     $('mem-display'),
  standardGrid:   $('standard-grid'),
  sciGrid:        $('sci-grid'),
  convPanel:      $('converter-panel'),
  historyPanel:   $('history-panel'),
  historyList:    $('history-list'),
  btnHistory:     $('btn-history'),
  btnClearHist:   $('btn-clear-history'),
  themeToggle:    $('theme-toggle'),
  themeIcon:      $('theme-icon'),
  bgCanvas:       $('bg-canvas'),
  btnVoice:       $('btn-voice'),
  btnTts:         $('btn-tts'),
  calcWrapper:    $('calc-wrapper'),
  dragHandle:     $('drag-handle'),
};

/* ──────────────────────────────────────────
   LOCAL STORAGE
────────────────────────────────────────── */
function save() {
  try {
    localStorage.setItem('nova_history',  JSON.stringify(state.history.slice(-50)));
    localStorage.setItem('nova_memory',   state.memory);
    localStorage.setItem('nova_theme',    state.theme);
    localStorage.setItem('nova_color',    state.colorTheme);
  } catch(e) {}
}

function loadStorage() {
  try {
    const h  = localStorage.getItem('nova_history');
    const m  = localStorage.getItem('nova_memory');
    const t  = localStorage.getItem('nova_theme');
    const c  = localStorage.getItem('nova_color');
    if (h) state.history  = JSON.parse(h) || [];
    if (m) state.memory   = parseFloat(m) || 0;
    if (t) state.theme    = t;
    if (c) state.colorTheme = c;
  } catch(e) {}
}

/* ──────────────────────────────────────────
   DISPLAY HELPERS
────────────────────────────────────────── */
function formatNumber(n) {
  if (typeof n !== 'number' || isNaN(n)) return 'Error';
  if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
  // Avoid floating-point noise
  const s = parseFloat(n.toPrecision(12)).toString();
  return s;
}

function updateDisplay() {
  DOM.displayMain.textContent = state.display;
  DOM.displayExpr.textContent = state.expression || '\u00a0';

  // Live preview
  const preview = getLivePreview();
  DOM.displayPreview.textContent = preview !== null ? '= ' + formatNumber(preview) : '\u00a0';
}

function flashDisplay() {
  DOM.displayMain.classList.remove('pop');
  void DOM.displayMain.offsetWidth; // reflow
  DOM.displayMain.classList.add('pop');
}

function getLivePreview() {
  if (!state.operator || !state.prevValue) return null;
  const cur = parseFloat(state.display);
  if (isNaN(cur)) return null;
  return compute(state.prevValue, cur, state.operator);
}

/* ──────────────────────────────────────────
   CORE COMPUTATION
────────────────────────────────────────── */
function compute(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? NaN : a / b;
    case 'pow': return Math.pow(a, b);
    case 'mod': return a % b;
    default:   return b;
  }
}

/* ──────────────────────────────────────────
   INPUT HANDLERS
────────────────────────────────────────── */
function inputDigit(d) {
  if (state.newInput) {
    state.display = d === '.' ? '0.' : d;
    state.newInput = false;
  } else {
    if (d === '.' && state.display.includes('.')) return;
    if (state.display === '0' && d !== '.') {
      state.display = d;
    } else {
      if (state.display.replace('-','').length >= 16) return;
      state.display += d;
    }
  }
  updateDisplay();
}

function inputOperator(op) {
  const cur = parseFloat(state.display);

  if (state.operator && !state.newInput) {
    const result = compute(state.prevValue, cur, state.operator);
    if (isNaN(result)) { handleError(); return; }
    state.display    = formatNumber(result);
    state.prevValue  = result;
    state.expression = formatNumber(result) + ' ' + opSymbol(op);
  } else {
    state.prevValue  = cur;
    state.expression = formatNumber(cur) + ' ' + opSymbol(op);
  }

  state.operator  = op;
  state.newInput  = true;
  updateDisplay();
}

function opSymbol(op) {
  return { '+':'+', '−':'−', '×':'×', '÷':'÷', 'pow':'^', 'mod':'mod' }[op] || op;
}

function calculate() {
  if (!state.operator || state.prevValue === null) return;
  const cur    = parseFloat(state.display);
  const result = compute(state.prevValue, cur, state.operator);

  if (isNaN(result) || !isFinite(result)) { handleError(); return; }

  const expr = `${formatNumber(state.prevValue)} ${opSymbol(state.operator)} ${formatNumber(cur)}`;
  addHistory(expr, result);

  state.expression = expr + ' =';
  state.display    = formatNumber(result);
  state.operator   = null;
  state.prevValue  = null;
  state.newInput   = true;
  flashDisplay();
  updateDisplay();
}

function handleError() {
  state.display    = 'Error';
  state.expression = '';
  state.operator   = null;
  state.prevValue  = null;
  state.newInput   = true;
  updateDisplay();
}

function clearAll() {
  state.display    = '0';
  state.expression = '';
  state.operator   = null;
  state.prevValue  = null;
  state.newInput   = true;
  updateDisplay();
}

function backspace() {
  if (state.newInput || state.display === 'Error') {
    state.display = '0';
    state.newInput = false;
  } else if (state.display.length === 1 || (state.display.length === 2 && state.display[0] === '-')) {
    state.display = '0';
  } else {
    state.display = state.display.slice(0,-1);
  }
  updateDisplay();
}

function toggleSign() {
  const n = parseFloat(state.display);
  if (!isNaN(n)) {
    state.display = formatNumber(-n);
    updateDisplay();
  }
}

function percentage() {
  const n = parseFloat(state.display);
  if (!isNaN(n)) {
    if (state.operator && state.prevValue !== null) {
      state.display = formatNumber(state.prevValue * n / 100);
    } else {
      state.display = formatNumber(n / 100);
    }
    state.newInput = false;
    updateDisplay();
  }
}

/* ──────────────────────────────────────────
   SCIENTIFIC FUNCTIONS
────────────────────────────────────────── */
function sciFunc(action) {
  const n = parseFloat(state.display);
  if (isNaN(n)) return;
  let result, expr;

  const rad = n * Math.PI / 180;

  switch(action) {
    case 'sin':  result = Math.sin(rad);            expr = `sin(${n}°)`; break;
    case 'cos':  result = Math.cos(rad);            expr = `cos(${n}°)`; break;
    case 'tan':  result = Math.tan(rad);            expr = `tan(${n}°)`; break;
    case 'log':  result = Math.log10(n);            expr = `log(${n})`; break;
    case 'ln':   result = Math.log(n);              expr = `ln(${n})`; break;
    case 'sqrt': result = Math.sqrt(n);             expr = `√${n}`; break;
    case 'sq':   result = n * n;                    expr = `${n}²`; break;
    case 'cube': result = n * n * n;                expr = `${n}³`; break;
    case 'inv':  result = n === 0 ? NaN : 1 / n;   expr = `1/${n}`; break;
    case 'abs':  result = Math.abs(n);              expr = `|${n}|`; break;
    case 'fact':
      if (n < 0 || !Number.isInteger(n) || n > 170) { handleError(); return; }
      result = factorial(n); expr = `${n}!`; break;
    case 'pi':
      state.display = formatNumber(Math.PI);
      state.newInput = false;
      updateDisplay(); return;
    case 'e':
      state.display = formatNumber(Math.E);
      state.newInput = false;
      updateDisplay(); return;
    case 'pow':
      state.expression = formatNumber(n) + ' ^';
      state.prevValue  = n;
      state.operator   = 'pow';
      state.newInput   = true;
      updateDisplay(); return;
    case 'mod':
      state.expression = formatNumber(n) + ' mod';
      state.prevValue  = n;
      state.operator   = 'mod';
      state.newInput   = true;
      updateDisplay(); return;
    case '(':
      // simple parenthesis note — advanced parsing not in scope
      if (!state.expression) state.expression = '(';
      return;
    default: return;
  }

  if (isNaN(result) || !isFinite(result)) { handleError(); return; }
  addHistory(expr, result);
  state.expression = expr + ' =';
  state.display    = formatNumber(result);
  state.newInput   = true;
  flashDisplay();
  updateDisplay();
}

function factorial(n) {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/* ──────────────────────────────────────────
   MEMORY
────────────────────────────────────────── */
function memoryAction(action) {
  const cur = parseFloat(state.display);
  switch(action) {
    case 'mc':
      state.memory = 0;
      break;
    case 'mr':
      state.display = formatNumber(state.memory);
      state.newInput = true;
      updateDisplay();
      break;
    case 'mplus':
      state.memory += isNaN(cur) ? 0 : cur;
      break;
    case 'mminus':
      state.memory -= isNaN(cur) ? 0 : cur;
      break;
  }
  DOM.memDisplay.textContent = formatNumber(state.memory);
  save();
}

/* ──────────────────────────────────────────
   HISTORY
────────────────────────────────────────── */
function addHistory(expr, result) {
  state.history.unshift({ expr, result: formatNumber(result), ts: Date.now() });
  if (state.history.length > 50) state.history.pop();
  renderHistory();
  save();
}

function renderHistory() {
  const list = DOM.historyList;
  if (state.history.length === 0) {
    list.innerHTML = '<li class="history-empty">No calculations yet.</li>';
    return;
  }
  list.innerHTML = '';
  state.history.forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <div class="history-item-content">
        <div class="history-expr">${item.expr}</div>
        <div class="history-result">${item.result}</div>
      </div>
      <button class="history-del" data-idx="${idx}" aria-label="Delete history item">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    // Click to reuse
    li.querySelector('.history-item-content').addEventListener('click', () => {
      state.display = item.result;
      state.newInput = true;
      flashDisplay();
      updateDisplay();
    });
    // Delete button
    li.querySelector('.history-del').addEventListener('click', e => {
      e.stopPropagation();
      state.history.splice(idx, 1);
      renderHistory();
      save();
    });
    list.appendChild(li);
  });
}

/* ──────────────────────────────────────────
   BUTTON CLICK ROUTER
────────────────────────────────────────── */
function handleAction(action) {
  if (['0','1','2','3','4','5','6','7','8','9','.'].includes(action)) {
    inputDigit(action);
  } else if (['+','−','×','÷'].includes(action)) {
    inputOperator(action);
  } else {
    switch(action) {
      case '=':         calculate();    break;
      case 'clear':     clearAll();     break;
      case 'backspace': backspace();    break;
      case 'sign':      toggleSign();   break;
      case 'percent':   percentage();   break;
      default:
        sciFunc(action);
    }
  }
}

/* ──────────────────────────────────────────
   RIPPLE EFFECT
────────────────────────────────────────── */
function addRipple(btn, e) {
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 550);
}

/* Button event delegation */
document.querySelectorAll('.calc-btn').forEach(btn => {
  btn.addEventListener('click', e => {
    addRipple(btn, e);
    handleAction(btn.dataset.action);
  });
});

document.querySelectorAll('.mem-btn').forEach(btn => {
  btn.addEventListener('click', () => memoryAction(btn.dataset.mem));
});

/* ──────────────────────────────────────────
   KEYBOARD SUPPORT
────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const key = e.key;

  if (key >= '0' && key <= '9') { e.preventDefault(); handleAction(key); }
  else if (key === '.')         { e.preventDefault(); handleAction('.'); }
  else if (key === '+')         { e.preventDefault(); handleAction('+'); }
  else if (key === '-')         { e.preventDefault(); handleAction('−'); }
  else if (key === '*')         { e.preventDefault(); handleAction('×'); }
  else if (key === '/')         { e.preventDefault(); handleAction('÷'); }
  else if (key === '%')         { e.preventDefault(); handleAction('percent'); }
  else if (key === 'Enter' || key === '=') { e.preventDefault(); handleAction('='); }
  else if (key === 'Backspace') { e.preventDefault(); handleAction('backspace'); }
  else if (key === 'Escape')    { e.preventDefault(); clearAll(); }
  else if (key === 'Delete')    { e.preventDefault(); clearAll(); }
});

/* ──────────────────────────────────────────
   MODE SWITCHING
────────────────────────────────────────── */
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const mode = tab.dataset.mode;
    state.mode = mode;

    DOM.standardGrid.classList.add('hidden');
    DOM.sciGrid.classList.add('hidden');
    DOM.convPanel.classList.add('hidden');

    if (mode === 'standard')   DOM.standardGrid.classList.remove('hidden');
    if (mode === 'scientific') DOM.sciGrid.classList.remove('hidden');
    if (mode === 'converter')  DOM.convPanel.classList.remove('hidden');
  });
});

/* ──────────────────────────────────────────
   HISTORY PANEL TOGGLE
────────────────────────────────────────── */
DOM.btnHistory.addEventListener('click', () => {
  const hp = DOM.historyPanel;
  hp.style.display = (hp.style.display === 'none' || !hp.style.display) ? 'flex' : 'none';
});

DOM.btnClearHist.addEventListener('click', () => {
  state.history = [];
  renderHistory();
  save();
});

/* ──────────────────────────────────────────
   THEME TOGGLE
────────────────────────────────────────── */
DOM.themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  DOM.themeIcon.className = state.theme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
  save();
});

/* Color Swatches */
document.querySelectorAll('.swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    state.colorTheme = sw.dataset.color;
    document.documentElement.setAttribute('data-color', state.colorTheme);
    save();
  });
});

/* ──────────────────────────────────────────
   CONVERTER — CURRENCY
────────────────────────────────────────── */
const RATES = {
  // All relative to USD
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  PKR: 278.5,
  AED: 3.67,
  JPY: 149.5,
};

function convertCurrency() {
  const from = $('curr-from-unit').value;
  const to   = $('curr-to-unit').value;
  const val  = parseFloat($('curr-from-val').value);
  if (isNaN(val)) { $('curr-to-val').value = ''; return; }
  const usd    = val / RATES[from];
  const result = usd * RATES[to];
  $('curr-to-val').value = parseFloat(result.toFixed(4));
  $('curr-rate-note').textContent = `1 ${from} ≈ ${parseFloat((RATES[to]/RATES[from]).toFixed(4))} ${to}  (offline rates)`;
}
['curr-from-val','curr-from-unit','curr-to-unit'].forEach(id => {
  $(id).addEventListener('input', convertCurrency);
});
$('curr-swap').addEventListener('click', () => {
  const a = $('curr-from-unit').value;
  const b = $('curr-to-unit').value;
  $('curr-from-unit').value = b;
  $('curr-to-unit').value = a;
  convertCurrency();
});

/* ──────────────────────────────────────────
   CONVERTER — LENGTH
────────────────────────────────────────── */
const LEN_TO_M = { m:1, km:1000, cm:0.01, mm:0.001, mi:1609.344, ft:0.3048, in:0.0254, yd:0.9144 };
function convertLength() {
  const v   = parseFloat($('len-from-val').value);
  const fr  = $('len-from-unit').value;
  const to  = $('len-to-unit').value;
  if (isNaN(v)) return;
  $('len-to-val').value = parseFloat(((v * LEN_TO_M[fr]) / LEN_TO_M[to]).toFixed(6));
}
['len-from-val','len-from-unit','len-to-unit'].forEach(id => $(id).addEventListener('input', convertLength));
$('len-swap').addEventListener('click', () => {
  const a = $('len-from-unit').value, b = $('len-to-unit').value;
  $('len-from-unit').value = b; $('len-to-unit').value = a; convertLength();
});

/* ──────────────────────────────────────────
   CONVERTER — WEIGHT
────────────────────────────────────────── */
const WT_TO_KG = { kg:1, g:0.001, lb:0.453592, oz:0.0283495, t:1000 };
function convertWeight() {
  const v  = parseFloat($('wt-from-val').value);
  const fr = $('wt-from-unit').value;
  const to = $('wt-to-unit').value;
  if (isNaN(v)) return;
  $('wt-to-val').value = parseFloat(((v * WT_TO_KG[fr]) / WT_TO_KG[to]).toFixed(6));
}
['wt-from-val','wt-from-unit','wt-to-unit'].forEach(id => $(id).addEventListener('input', convertWeight));
$('wt-swap').addEventListener('click', () => {
  const a = $('wt-from-unit').value, b = $('wt-to-unit').value;
  $('wt-from-unit').value = b; $('wt-to-unit').value = a; convertWeight();
});

/* ──────────────────────────────────────────
   CONVERTER — TEMPERATURE
────────────────────────────────────────── */
function convertTemp() {
  const v  = parseFloat($('temp-from-val').value);
  const fr = $('temp-from-unit').value;
  const to = $('temp-to-unit').value;
  if (isNaN(v)) return;
  let c;
  if (fr === 'C')      c = v;
  else if (fr === 'F') c = (v - 32) * 5/9;
  else                 c = v - 273.15;

  let result;
  if (to === 'C')      result = c;
  else if (to === 'F') result = c * 9/5 + 32;
  else                 result = c + 273.15;
  $('temp-to-val').value = parseFloat(result.toFixed(4));
}
['temp-from-val','temp-from-unit','temp-to-unit'].forEach(id => $(id).addEventListener('input', convertTemp));
$('temp-swap').addEventListener('click', () => {
  const a = $('temp-from-unit').value, b = $('temp-to-unit').value;
  $('temp-from-unit').value = b; $('temp-to-unit').value = a; convertTemp();
});

/* ──────────────────────────────────────────
   CONVERTER — SPEED
────────────────────────────────────────── */
const SPD_TO_MPS = { mps:1, kph:1/3.6, mph:0.44704, knot:0.514444 };
function convertSpeed() {
  const v  = parseFloat($('spd-from-val').value);
  const fr = $('spd-from-unit').value;
  const to = $('spd-to-unit').value;
  if (isNaN(v)) return;
  $('spd-to-val').value = parseFloat(((v * SPD_TO_MPS[fr]) / SPD_TO_MPS[to]).toFixed(6));
}
['spd-from-val','spd-from-unit','spd-to-unit'].forEach(id => $(id).addEventListener('input', convertSpeed));
$('spd-swap').addEventListener('click', () => {
  const a = $('spd-from-unit').value, b = $('spd-to-unit').value;
  $('spd-from-unit').value = b; $('spd-to-unit').value = a; convertSpeed();
});

/* Converter tabs */
document.querySelectorAll('.conv-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.conv-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const mode = tab.dataset.conv;
    document.querySelectorAll('.conv-section').forEach(s => s.classList.remove('active'));
    $('conv-' + mode).classList.add('active');
    state.convMode = mode;
  });
});

/* ──────────────────────────────────────────
   VOICE INPUT
────────────────────────────────────────── */
(function initVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    DOM.btnVoice.title = 'Voice not supported';
    DOM.btnVoice.style.opacity = '0.4';
    return;
  }

  const rec = new SpeechRecognition();
  rec.continuous = false;
  rec.lang = 'en-US';

  DOM.btnVoice.addEventListener('click', () => {
    if (DOM.btnVoice.classList.contains('listening')) {
      rec.stop();
      DOM.btnVoice.classList.remove('listening');
    } else {
      rec.start();
      DOM.btnVoice.classList.add('listening');
    }
  });

  rec.onresult = e => {
    const t = e.results[0][0].transcript.toLowerCase()
      .replace(/plus/g,'+').replace(/minus/g,'-').replace(/times/g,'×')
      .replace(/divided by/g,'÷').replace(/equals?/g,'=').replace(/\s/g,'');

    DOM.btnVoice.classList.remove('listening');
    // Feed digits/operators
    [...t].forEach(ch => {
      if ('0123456789.'.includes(ch))        handleAction(ch);
      else if (ch === '+')                   handleAction('+');
      else if (ch === '-')                   handleAction('−');
      else if (ch === '×' || ch === '*')     handleAction('×');
      else if (ch === '÷' || ch === '/')     handleAction('÷');
      else if (ch === '=')                   handleAction('=');
    });
  };

  rec.onerror = () => DOM.btnVoice.classList.remove('listening');
  rec.onend   = () => DOM.btnVoice.classList.remove('listening');
})();

/* ──────────────────────────────────────────
   TEXT TO SPEECH
────────────────────────────────────────── */
DOM.btnTts.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) return;
  const utt = new SpeechSynthesisUtterance(state.display);
  utt.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utt);
});

/* ──────────────────────────────────────────
   DRAGGABLE CALCULATOR
────────────────────────────────────────── */
(function initDraggable() {
  const el     = DOM.calcWrapper;
  const handle = DOM.dragHandle;
  let dragging = false, ox = 0, oy = 0;

  handle.addEventListener('mousedown', e => {
    dragging = true;
    const rect = el.getBoundingClientRect();
    ox = e.clientX - rect.left;
    oy = e.clientY - rect.top;
    el.style.position  = 'fixed';
    el.style.zIndex    = '500';
    el.style.animation = 'none';
    e.preventDefault();
  });

  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    el.style.left = (e.clientX - ox) + 'px';
    el.style.top  = (e.clientY - oy) + 'px';
    el.style.margin = '0';
  });

  document.addEventListener('mouseup', () => { dragging = false; });

  // Touch support
  handle.addEventListener('touchstart', e => {
    dragging = true;
    const t = e.touches[0];
    const rect = el.getBoundingClientRect();
    ox = t.clientX - rect.left;
    oy = t.clientY - rect.top;
    el.style.position = 'fixed';
    el.style.animation = 'none';
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!dragging) return;
    const t = e.touches[0];
    el.style.left   = (t.clientX - ox) + 'px';
    el.style.top    = (t.clientY - oy) + 'px';
    el.style.margin = '0';
  }, { passive: true });

  document.addEventListener('touchend', () => { dragging = false; });
})();

/* ──────────────────────────────────────────
   ANIMATED BACKGROUND PARTICLES
────────────────────────────────────────── */
(function initParticles() {
  const canvas = DOM.bgCanvas;
  const ctx    = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function Particle() {
    this.x  = Math.random() * W;
    this.y  = Math.random() * H;
    this.r  = Math.random() * 1.2 + 0.3;
    this.vx = (Math.random() - 0.5) * 0.25;
    this.vy = (Math.random() - 0.5) * 0.25;
    this.life = Math.random() * Math.PI * 2;
    const cols = ['rgba(139,92,246,','rgba(6,182,212,','rgba(236,72,153,'];
    this.col = cols[Math.floor(Math.random()*cols.length)];
  }
  Particle.prototype.update = function() {
    this.x += this.vx; this.y += this.vy; this.life += 0.02;
    if (this.x < 0 || this.x > W) this.vx *= -1;
    if (this.y < 0 || this.y > H) this.vy *= -1;
  };
  Particle.prototype.draw = function() {
    const a = 0.3 + Math.sin(this.life) * 0.25;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI*2);
    ctx.fillStyle = this.col + a + ')';
    ctx.fill();
  };

  resize();
  for (let i = 0; i < 60; i++) particles.push(new Particle());

  function frame() {
    ctx.clearRect(0,0,W,H);

    // Draw faint connecting lines
    particles.forEach((p, i) => {
      particles.slice(i+1).forEach(q => {
        const dx = p.x-q.x, dy = p.y-q.y;
        const d  = Math.sqrt(dx*dx+dy*dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(139,92,246,${0.08*(1-d/100)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      });
      p.update(); p.draw();
    });
    requestAnimationFrame(frame);
  }
  frame();
  window.addEventListener('resize', resize);
})();

/* ──────────────────────────────────────────
   INIT
────────────────────────────────────────── */
function init() {
  loadStorage();

  // Apply saved theme
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-color', state.colorTheme);
  DOM.themeIcon.className = state.theme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';

  // Mark active swatch
  document.querySelectorAll('.swatch').forEach(sw => {
    sw.classList.toggle('active', sw.dataset.color === state.colorTheme);
  });

  // Memory display
  DOM.memDisplay.textContent = formatNumber(state.memory);

  // Render history
  renderHistory();

  // Initial display
  updateDisplay();

  // Run conversions once
  convertCurrency();
  convertLength();
  convertWeight();
  convertTemp();
  convertSpeed();
}

init();
