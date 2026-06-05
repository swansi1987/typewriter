# 🖨 TypeWriter Sim

> A beautiful, realistic **typewriter simulator** — paste any text and watch it come to life with authentic mechanical sounds and smooth character-by-character animation.

![TypeWriter Sim Banner](https://img.shields.io/badge/TypeWriter-Sim-d97706?style=for-the-badge&logo=github)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D16.0.0-339933?style=for-the-badge&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.18-000000?style=for-the-badge&logo=express)
![Tests](https://img.shields.io/badge/Tests-27%2F27%20Passing-22c55e?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎹 **Mechanical Sounds** | Web Audio API synthesised key-click, carriage-return ding & thud — no external audio files |
| ⚡ **Speed Control** | Real-time 0.25× – 4× speed multiplier slider |
| ⏸ **Pause / Resume** | Pause mid-text and continue where you left off |
| 🌙 **Dark / Light Theme** | Classic dark shell or warm paper light theme |
| 📊 **Live Stats** | Words, characters, lines, and live WPM counter |
| 📋 **Copy Output** | One-click copy of already-typed text |
| 🔌 **REST API** | Clean `/api/process` endpoint for programmatic access |
| 🛡️ **Offline Fallback** | Continues working even if the API is unavailable (client-side fallback) |
| ♿ **Accessible** | ARIA labels, live regions, keyboard shortcut (`Ctrl+Enter`) |

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) **v16 or newer**
- npm (comes with Node.js)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/swansi1987/typewriter.git
cd typewriter

# 2. Install dependencies
npm install

# 3. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

### Development (auto-reload)

```bash
npm run dev
```

---

## 📁 Project Structure

```
typewriter/
├── server.js          # Express server & API routes
├── test.js            # Integration test suite (no frameworks needed)
├── package.json       # Project metadata & scripts
├── .gitignore
└── public/
    ├── index.html     # Main page (semantic HTML5, ARIA)
    ├── style.css      # Premium CSS — dark/light themes, animations
    └── app.js         # Client-side logic (Audio Engine, typing loop, controls)
```

---

## 🔌 REST API

The server exposes two endpoints:

### `GET /api/health`

Health-check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-06-05T06:54:00.000Z"
}
```

---

### `POST /api/process`

Processes a text string into an ordered array of character descriptors, each with organic timing information.

**Request body:**
```json
{
  "text": "Hello, World!"
}
```

**Response:**
```json
{
  "total": 13,
  "chars": [
    { "char": "H", "type": "letter",      "delay": 75,  "index": 0 },
    { "char": "e", "type": "letter",      "delay": 88,  "index": 1 },
    { "char": ",", "type": "punctuation", "delay": 170, "index": 5 },
    { "char": " ", "type": "space",       "delay": 55,  "index": 6 },
    { "char": "\n","type": "newline",     "delay": 210, "index": 13 }
  ]
}
```

**Character types & base delays:**

| Type | Characters | Base Delay |
|---|---|---|
| `letter` | a-z, A-Z, 0-9 | 80 ms |
| `space` | ` ` | 60 ms |
| `newline` | `\n` | 200 ms |
| `punctuation` | `. , ! ? ; :` | 180 ms |

> Delays include +-20 ms random jitter to mimic human typing rhythm.

**Error responses:**

| Code | Reason |
|---|---|
| `400` | Missing or empty `text` field |
| `500` | Internal server error |

---

## 🧪 Running Tests

```bash
# Make sure the server is running first
npm start

# In another terminal:
node test.js
```

Expected output:
```
🧪 TypeWriter Sim – API Tests
────────────────────────────────────────

Test 1: GET /api/health
  ✅ PASS: Status 200
  ✅ PASS: Body status is "ok"
  ✅ PASS: Timestamp present

...

────────────────────────────────────────
Results: 27 passed, 0 failed
🎉 All tests passed!
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Enter` | Start typing |

---

## 🎨 Design Highlights

- **Font pairing:** `Special Elite` (brand) + `Courier Prime` (typewriter output) + `Outfit` (UI)
- **Amber accent palette** — warm, vintage typewriter feel
- **Ruled paper** output area with red left-margin line
- **Grain texture overlay** for analog depth
- **Key-flash** full-screen glow on each keystroke
- **Ambient top glow** that pulses softly

---

## ⚙️ Configuration

| Environment Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port the server listens on |

```bash
PORT=8080 npm start
```

---

## 🗺️ Roadmap

- [ ] Downloadable typed text as `.txt`
- [ ] Multiple typewriter sound profiles (vintage, electric, silent)
- [ ] Shareable session URLs
- [ ] Custom font size & line height controls
- [ ] Typing history / saved sessions

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for more information.

---

Made with love by swansi1987
