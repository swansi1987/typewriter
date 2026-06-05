/**
 * Typewriter Simulator – Express Server
 * Serves the static frontend and exposes a simple API
 * for text processing / session management.
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────────────────────────

/**
 * POST /api/process
 * Body: { text: string }
 * Returns each character with its delay and type (letter | space | newline | punctuation).
 */
app.post('/api/process', (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'A "text" string is required.' });
  }

  const chars = text.split('').map((ch, index) => {
    let type  = 'letter';
    let delay = 80; // ms per character (base)

    if (ch === ' ')  { type = 'space';     delay = 60;  }
    if (ch === '\n') { type = 'newline';   delay = 200; }
    if (/[.,!?;:]/.test(ch)) { type = 'punctuation'; delay = 180; }

    // Add slight randomness to feel organic
    const jitter = Math.floor(Math.random() * 40) - 20;
    return { char: ch, type, delay: Math.max(20, delay + jitter), index };
  });

  res.json({ chars, total: chars.length });
});

/**
 * GET /api/health
 * Simple health-check endpoint.
 */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Catch-all → SPA ──────────────────────────────────────────────────────────
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🖨  Typewriter Simulator running at http://localhost:${PORT}\n`);
});

module.exports = app; // exported for testing
