# JARVIS — Voice-Controlled Browser Assistant

> *"I am JARVIS. Just A Rather Very Intelligent System — your personal browser assistant."*

A website-style AI assistant (like Alexa/Siri, but for your browser) that you **talk to**,
and it **controls your complete browser** — open websites, open incognito, play songs on
YouTube/Spotify, manage tabs, take screenshots, read pages aloud and more.

It is built as two parts that work together:

| Part | What it is | What it does |
|---|---|---|
| 🗣️ **JARVIS interface** (`extension/index.html`) | A futuristic website-style HUD | Voice in (speech recognition), voice out (British male AI TTS), chat log, settings |
| 🦾 **Chrome extension** (`extension/`) | The "hands" | Executes commands: tabs, incognito, navigation, YouTube/Spotify playback, screenshots |

Why both? A plain website is **sandboxed by the browser** and physically cannot open
tabs/incognito or drive other pages. The extension provides those powers; the interface
provides the voice and personality.

---

## ✨ What you can say

| Command | What JARVIS does |
|---|---|
| `open [website]` | Opens any site — "open youtube", "open github", "open flipkart" |
| `open incognito` / `open incognito and go to youtube` | Opens a private window, optionally with a site |
| `play [song] on youtube` / `youtube music` / `spotify` | Searches and starts playback automatically |
| `play [song]` | Plays on YouTube by default |
| `pause` / `resume` / `next` / `previous` | Controls whatever is playing |
| `close tab` / `close all tabs` / `close window` | Tab & window management (it never closes itself) |
| `next tab` / `previous tab` | Switch tabs |
| `go back` / `go forward` / `reload` / `scroll up/down` | Page navigation |
| `mute` / `unmute` / `fullscreen` / `bookmark` | Tab extras |
| `screenshot` | Saves a screenshot to `Downloads/jarvis-screenshots/` |
| `read this page` | Reads the current page aloud |
| `tell me about [topic]` / `who is [X]` / `what is [X]` | Wikipedia summary, spoken aloud |
| `search for [anything]` / `google [anything]` | Google search |
| `what time is it` / `what is the date` | Time & date |
| `help` | Full command list |

Wake word: say **"Hey Jarvis, play afsos on spotify"** — or just speak naturally
(wake word can be turned off in settings). Type commands too if you prefer.

---

## 🚀 Install (free, 2 minutes)

Works on **Chrome, Edge, Brave, Opera, Vivaldi** — anything Chromium-based.

1. Download/clone this repo.
2. Open your browser and go to `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `jarvis/extension` folder.
5. Click the JARVIS icon in the toolbar (or press **Alt+J**) — the console opens and greets you.
6. Click the 🎙️ microphone once (the browser asks for mic permission — allow it) and talk.

### One extra step for incognito
Right-click the JARVIS icon → **Manage extension** → turn on **"Allow in incognito"**.
Now `open incognito` works.

### For YouTube & Spotify autoplay
The first time, click anywhere on the opened video page if the browser muted autoplay —
JARVIS shows a small toast when that happens. After that it's smooth.

---

## 🌐 Website / demo mode

The interface is a real web page. Open `extension/index.html` in any browser (or host the
`extension/` folder as a website — its root serves the JARVIS console directly) — voice
recognition, TTS and chat all work there. Browser-control commands run in **demo mode**
(simulated with nice explanations) until the extension is installed.

---

## 🎙️ The voice

JARVIS speaks with the best British male voice your browser has (e.g. "Google UK English
Male" / "Daniel") at a calm 0.95 rate and 0.9 pitch for that measured JARVIS feel. Pick any
installed system voice in **Settings (⚙)** — voice, speed and pitch are all adjustable.

> Honest note: this is an original AI voice *inspired* by the JARVIS character — it does not
> use Paul Bettany's actual voice (that would require rights we don't have).

---

## 🧠 How it thinks

- **`nlu.js`** — the brain. Turns "play lofi beats on spotify" into a structured intent
  `{action: 'play', query: 'lofi beats', platform: 'spotify'}`. Pure rules — fast, private,
  100% offline, no API keys, no cost. Easily extensible (see below).
- **`background.js`** — the hands. Executes intents with browser APIs.
- **`content/youtube.js`, `content/spotify.js`** — playback drivers: click the first search
  result, pause/resume/skip, handle the autoplay-unmute quirk.
- **`ui/`** — the face. Web Speech API for listening, `speechSynthesis` for talking.

Everything runs locally in your browser. Nothing is sent anywhere except your voice to the
browser's built-in speech service (Chrome uses Google's speech API) and Wikipedia lookups.

### Adding new commands
1. Add a regex pattern in `nlu.js` → returns a new `action`.
2. Handle that `action` in `background.js` (browser side) or in `ui/jarvis.js`
   `respondLocal()` (talking side).
3. Done. Add a test case in `tests/nlu.test.js` and run `node jarvis/tests/nlu.test.js`.

---

## 📁 Structure

```
jarvis/
├── README.md
├── tests/
│   └── nlu.test.js          # unit tests for the command parser (node)
└── extension/               # ← load THIS folder in chrome://extensions
    ├── manifest.json
    ├── background.js        # command executor (tabs, incognito, screenshots…)
    ├── nlu.js               # speech/text → intent parser
    ├── index.html           # the JARVIS console (also the website entry point)
    ├── jarvis.css           # HUD theme
    ├── jarvis.js            # voice I/O + routing
    ├── demo.js              # website/demo-mode shim
    ├── icons/icon128.png
    └── content/
        ├── youtube.js       # YouTube / YouTube Music playback driver
        └── spotify.js       # Spotify web player driver
```

---

## ⚙️ Known limits (being honest)

- **Speech recognition needs internet** (browser speech services) and works best in
  Chrome/Edge. Firefox has no web speech recognition — use the text input there.
- **Spotify free tier** may show ads / shuffle limits on the web player — JARVIS controls
  the player, not your subscription.
- Some sites change their layout often; the YouTube/Spotify drivers use resilient fallback
  selectors but may occasionally need an update.
- "Close window" politely refuses to close the window that JARVIS itself lives in. 😄

## 🗺️ Roadmap

- Optional LLM brain (bring your own API key) for free-form conversation
- Custom wake word ("Hey Jarvis" offline via a tiny local model)
- Gmail / Calendar / Notion voice commands
- Firefox build (mostly portable already)

---

MIT — see `LICENSE` at the repo root. *Sometimes you gotta run before you can walk.*
