/**
 * TypeWriter Sim – app.js
 * Handles all frontend logic: Web Audio API sounds, typing animation,
 * speed control, theme toggle, copy, stats, and server API calls.
 */

/* ── Audio Engine (Web Audio API – no external files needed) ──────────────── */
const AudioEngine = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  /**
   * Synthesises a short percussive click that resembles a mechanical key.
   * @param {'key'|'ding'|'return'} type
   */
  function play(type = 'key') {
    if (!enabled) return;
    try {
      const ac  = getCtx();
      const buf = ac.createBuffer(1, ac.sampleRate * 0.06, ac.sampleRate);
      const data = buf.getChannelData(0);

      if (type === 'key') {
        // Short noise burst + quick decay
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4);
        }
      } else if (type === 'ding') {
        // Bell-like tone (carriage return ding)
        const freq = 880;
        for (let i = 0; i < data.length; i++) {
          const t = i / ac.sampleRate;
          data[i] = Math.sin(2 * Math.PI * freq * t) * Math.pow(1 - t / 0.06, 2) * 0.4;
        }
      } else if (type === 'return') {
        // Lower thud
        const freq = 220;
        for (let i = 0; i < data.length; i++) {
          const t = i / ac.sampleRate;
          data[i] = Math.sin(2 * Math.PI * freq * t) * Math.pow(1 - t / 0.06, 3) * 0.55;
        }
      }

      const src    = ac.createBufferSource();
      const gainNd = ac.createGain();
      src.buffer   = buf;
      gainNd.gain.value = 0.6;
      src.connect(gainNd);
      gainNd.connect(ac.destination);
      src.start();
    } catch (_) { /* silently ignore AudioContext errors */ }
  }

  return {
    playKey:    () => play('key'),
    playDing:   () => play('ding'),
    playReturn: () => play('return'),
    toggle:     () => { enabled = !enabled; return enabled; },
    isEnabled:  () => enabled,
  };
})();

/* ── DOM Refs ────────────────────────────────────────────────────────────── */
const inputText    = document.getElementById('inputText');
const startBtn     = document.getElementById('startBtn');
const pauseBtn     = document.getElementById('pauseBtn');
const resetBtn     = document.getElementById('resetBtn');
const copyBtn      = document.getElementById('copyBtn');
const speedSlider  = document.getElementById('speedSlider');
const speedValue   = document.getElementById('speedValue');
const soundToggle  = document.getElementById('soundToggle');
const themeToggle  = document.getElementById('themeToggle');
const output       = document.getElementById('output');
const cursor       = document.getElementById('cursor');
const progressBar  = document.getElementById('progressBar');
const progressLabel= document.getElementById('progressLabel');
const statusDot    = document.getElementById('statusDot');
const keyFlash     = document.getElementById('keyFlash');

const statWords    = document.getElementById('statWords');
const statChars    = document.getElementById('statChars');
const statLines    = document.getElementById('statLines');
const statWPM      = document.getElementById('statWPM');

/* ── State ───────────────────────────────────────────────────────────────── */
let chars      = [];      // Array of { char, type, delay } from server
let charIndex  = 0;
let isPaused   = false;
let isRunning  = false;
let startTime  = null;
let timeoutId  = null;
let speedMult  = 1;

/* ── Utilities ───────────────────────────────────────────────────────────── */
function setStatus(state) {
  statusDot.className = `status-dot ${state}`;
  statusDot.title = state.charAt(0).toUpperCase() + state.slice(1);
}

function updateStats() {
  const typed = chars.slice(0, charIndex).map(c => c.char).join('');
  const words = typed.trim() ? typed.trim().split(/\s+/).length : 0;
  const lines = typed.split('\n').length;
  statChars.textContent = charIndex;
  statWords.textContent = words;
  statLines.textContent = lines;

  if (startTime && charIndex > 0) {
    const elapsedMin = (Date.now() - startTime) / 60000;
    const wpm = Math.round(words / elapsedMin);
    statWPM.textContent = isFinite(wpm) ? wpm : '—';
  }
}

function flashKey() {
  keyFlash.classList.add('flash');
  setTimeout(() => keyFlash.classList.remove('flash'), 60);
}

function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

/* ── Core Typing Loop ────────────────────────────────────────────────────── */
function typeNext() {
  if (isPaused || !isRunning) return;
  if (charIndex >= chars.length) {
    // Done!
    cursor.classList.add('hidden');
    setStatus('done');
    isRunning = false;
    startBtn.disabled  = false;
    pauseBtn.disabled  = true;
    AudioEngine.playDing();
    updateStats();
    showToast('✅ Done! Typewriter finished.');
    return;
  }

  const { char, type, delay } = chars[charIndex];
  const scaledDelay = delay / speedMult;

  // Render the character
  if (type === 'newline') {
    const br = document.createElement('span');
    br.className = 'char newline';
    output.appendChild(br);
    AudioEngine.playReturn();
  } else {
    const span = document.createElement('span');
    span.className = `char ${type}`;
    span.textContent = char;
    output.appendChild(span);
    if (type !== 'space') AudioEngine.playKey();
  }

  flashKey();
  charIndex++;

  // Progress
  const pct = Math.round((charIndex / chars.length) * 100);
  progressBar.style.width = pct + '%';
  progressLabel.textContent = `${charIndex} / ${chars.length} chars`;

  // Auto-scroll
  output.parentElement.scrollTop = output.parentElement.scrollHeight;

  updateStats();

  timeoutId = setTimeout(typeNext, scaledDelay);
}

/* ── Fetch chars from server API ─────────────────────────────────────────── */
async function fetchChars(text) {
  try {
    const res  = await fetch('/api/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    const data = await res.json();
    return data.chars;
  } catch (err) {
    // Fallback: generate chars locally if server is unavailable
    console.warn('Server unavailable, using local fallback:', err.message);
    return text.split('').map((ch, index) => {
      let type  = 'letter';
      let delay = 80;
      if (ch === ' ')  { type = 'space';       delay = 60; }
      if (ch === '\n') { type = 'newline';      delay = 200; }
      if (/[.,!?;:]/.test(ch)) { type = 'punctuation'; delay = 180; }
      const jitter = Math.floor(Math.random() * 40) - 20;
      return { char: ch, type, delay: Math.max(20, delay + jitter), index };
    });
  }
}

/* ── Button Handlers ─────────────────────────────────────────────────────── */
startBtn.addEventListener('click', async () => {
  const text = inputText.value.trim();
  if (!text) { showToast('⚠️ Please enter some text first.'); return; }

  // Clear previous
  output.innerHTML = '';
  cursor.classList.remove('hidden');
  charIndex = 0;
  isPaused  = false;
  isRunning = true;

  startBtn.disabled  = true;
  pauseBtn.disabled  = false;
  pauseBtn.textContent = '⏸ Pause';
  setStatus('typing');

  chars     = await fetchChars(text);
  startTime = Date.now();

  progressBar.style.width  = '0%';
  progressLabel.textContent = `0 / ${chars.length} chars`;

  updateStats();
  typeNext();
});

pauseBtn.addEventListener('click', () => {
  if (!isRunning && !isPaused) return;

  if (isPaused) {
    // Resume
    isPaused = false;
    pauseBtn.textContent = '⏸ Pause';
    setStatus('typing');
    typeNext();
  } else {
    // Pause
    isPaused = true;
    clearTimeout(timeoutId);
    pauseBtn.textContent = '▶ Resume';
    setStatus('paused');
  }
});

resetBtn.addEventListener('click', () => {
  clearTimeout(timeoutId);
  isRunning = false; isPaused = false;
  chars = []; charIndex = 0;
  output.innerHTML = '';
  cursor.classList.remove('hidden');
  progressBar.style.width = '0%';
  progressLabel.textContent = '0 / 0 chars';
  startBtn.disabled  = false;
  pauseBtn.disabled  = true;
  pauseBtn.textContent = '⏸ Pause';
  setStatus('idle');
  statWords.textContent = '0';
  statChars.textContent = '0';
  statLines.textContent = '0';
  statWPM.textContent   = '—';
});

copyBtn.addEventListener('click', async () => {
  const text = chars.slice(0, charIndex).map(c => c.char).join('');
  if (!text) { showToast('Nothing typed yet.'); return; }
  try {
    await navigator.clipboard.writeText(text);
    showToast('📋 Copied to clipboard!');
  } catch (_) {
    showToast('⚠️ Could not copy.');
  }
});

speedSlider.addEventListener('input', () => {
  speedMult = parseFloat(speedSlider.value);
  speedValue.textContent = speedMult + '×';
});

soundToggle.addEventListener('click', () => {
  const on = AudioEngine.toggle();
  soundToggle.textContent = on ? '🔊' : '🔇';
  soundToggle.classList.toggle('active', on);
  soundToggle.setAttribute('aria-pressed', String(on));
});

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('theme-light');
  const light = document.body.classList.contains('theme-light');
  themeToggle.textContent = light ? '☀️' : '🌙';
  themeToggle.classList.toggle('active', light);
  themeToggle.setAttribute('aria-pressed', String(light));
});

/* ── Allow Ctrl+Enter to start ───────────────────────────────────────────── */
inputText.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') startBtn.click();
});

/* ── Init ─────────────────────────────────────────────────────────────────── */
setStatus('idle');
console.log('🖨 TypeWriter Sim loaded. Ctrl+Enter to start.');
