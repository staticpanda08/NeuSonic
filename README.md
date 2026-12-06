# NeuSonic

A frosted-glass, touch-first **Navidrome / Subsonic** music streaming Progressive Web App (PWA) built with React, Tailwind CSS, Framer Motion, and the Web Audio API.

**Live Deployment:** [https://neusonic.vercel.app](https://neusonic.vercel.app)

---

## Features

### Server & Library Management
- **Multi-Server Support:** Connect to multiple Subsonic/Navidrome servers and switch between them from Settings.
- **Smart Network Mode:** Configure LAN, WAN, or Auto URL routing per server.
- **Full Library Browsing:** Browse Home recommendations, All Songs (with local search & fast-scroll rail), Artists, Albums, Playlists, and Listening History.
- **Playlist Management:** Create, rename, delete, and upload custom cover art for playlists, plus add or remove tracks.
- **Starring & Search:** Star/unstar albums and artists, and search across songs, artists, and albums.

### Audio Engine & Playback
- **Dual Audio Architecture:**
  - **Native Mode:** Standard HTML5 audio playback that preserves Android/system-level EQs and effects, with **ReplayGain** normalization.
  - **Advanced Audio Engine:** Web Audio API DSP pipeline featuring a **10-Band Equalizer** (`31Hz`–`16kHz`), **Preamp Gain**, **Dynamics Limiter**, and RMS-based **Gapless Playback** (silence skipping).
- **Crossfade & Gradual Play/Pause:** Configurable crossfade duration and smooth volume ramping on desktop.
- **Playback Controls:** Sleep Timer, Stop After This Track, Shuffle, and Repeat (`none`, `all`, `one`).
- **Media Session Integration:** Full OS notification panel, lock-screen, and browser media navigator controls (`play`, `pause`, `stop`, `previoustrack`, `nexttrack`, `seekto`) with metadata artwork and position state sync.

### Discovery, Lyrics & Queue
- **Multi-Engine Infinite Queue:** Automatically extends the queue using **Last.fm**, **Spotify** (Client ID/Secret), or **YouTube Music** (via Vercel Serverless Function at `/api/ytmusic`), matched against your Subsonic library with artist/random fallbacks.
- **Last.fm Scrobbling:** Optional native Subsonic scrobbling (`>50%` or 4 minutes) and local date-grouped playback history.
- **Synced Lyrics:** Time-synced and plain lyrics with auto-scrolling, tap-to-seek lines, and manual scroll override.
- **Drag-and-Drop Queue:** Reorder upcoming tracks with `@dnd-kit`, plus Play Next and Add to Queue actions.

### Touch-First UI & PWA
- **Installable PWA:** Offline-ready service worker and web manifest via `vite-plugin-pwa`.
- **7 Built-in Themes:** Default Teal, Hot Pink, Sunset Orange, Ocean Green, Wine Red, Navy Blue, and Vinyl Mood.
- **Touch Ripple & Page Transitions:** Global light touch ripple across cards and controls, paired with context-aware `framer-motion` transitions (horizontal tab slides, directional detail navigation, and vertical player/lyrics/queue sheets that preserve underlying scroll position).
- **Responsive Layout:** Mobile mini-player + bottom navigation bar, and desktop sidebar + collapsible floating mini-player + split-pane Full Player.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS 3
- **Animations & DnD:** Framer Motion, `@dnd-kit/core` & `@dnd-kit/sortable`
- **Icons & Crypto:** Lucide React, `md5` (Subsonic token auth)
- **Audio:** HTML5 Audio + Web Audio API (`BiquadFilterNode`, `DynamicsCompressorNode`, `GainNode`, `AnalyserNode`)
- **Recommendations & Serverless:** `ytmusic-api` (Vercel Serverless Function), Spotify Web API, Last.fm API
- **PWA & Hosting:** `vite-plugin-pwa`, Vercel

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Credits

- **Creator & Maintainer:** [staticpanda08](https://github.com/staticpanda08)
- **AI Pair Programmer:** Antigravity (Google DeepMind)
