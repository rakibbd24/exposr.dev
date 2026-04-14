# Cloudflared Manager

A desktop GUI for managing Cloudflare tunnels (cloudflared) on macOS and Windows.
Built with Electron + React. Bundles the cloudflared binary — no system installation needed.

---

## Features

- Create named tunnels, quick tunnels, or config-file tunnels
- Start / stop / restart tunnels with one click
- Live streaming logs per tunnel (color-coded)
- System tray icon with status and quick access
- Persisted tunnel config (survives restarts)
- macOS (arm64 + x64) and Windows (x64) support

---

## Project Structure

```
cloudflared-manager/
├── electron/
│   ├── main.js          # Main process — IPC, process management, tray
│   └── preload.js       # Secure contextBridge API
├── src/
│   ├── App.jsx          # Root React component
│   ├── index.js         # React entry point
│   ├── index.css        # Global design tokens & resets
│   ├── components/
│   │   ├── Titlebar.jsx          # Custom drag region + status
│   │   ├── Sidebar.jsx           # Stats, filters, daemon actions
│   │   ├── TunnelCard.jsx        # Per-tunnel card with controls
│   │   ├── LogPanel.jsx          # Streaming log viewer
│   │   └── CreateTunnelModal.jsx # New tunnel form (3 modes)
│   └── hooks/
│       ├── useTunnels.js  # All tunnel CRUD + IPC state
│       └── useLogs.js     # Log streaming per tunnel
├── scripts/
│   └── download-binaries.js  # Downloads cloudflared for all platforms
├── resources/
│   └── bin/             # Bundled cloudflared binaries go here
└── public/
    └── index.html
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Download cloudflared binaries

```bash
node scripts/download-binaries.js
```

This downloads cloudflared binaries for macOS (x64 + arm64), Windows, and Linux
into `resources/bin/`. The correct binary is bundled per platform at build time.

### 3. Add app icons

Place these in `resources/`:
- `icon.icns` — macOS
- `icon.ico`  — Windows
- `icon.png`  — Linux / fallback (512×512)
- `tray-icon.png` — System tray (16×16 or 32×32 @2x)

You can generate `.icns` from a PNG with:
```bash
# macOS only
mkdir icon.iconset
sips -z 16 16 icon.png --out icon.iconset/icon_16x16.png
# ... (add all sizes)
iconutil -c icns icon.iconset
```

---

## Development

Run Electron + React in hot-reload mode:

```bash
npm run dev
```

This starts React on `localhost:3000` and Electron pointing at it.

---

## Building

### macOS (Universal DMG)

```bash
npm run build
```

Output in `dist/`. Produces a `.dmg` installer and `.zip` for auto-update.

### Windows (NSIS installer)

On Windows or via a CI runner:

```bash
npm run build
```

Produces `dist/Cloudflared Manager Setup.exe`.

### Cross-compile from macOS → Windows

Install Wine and the Windows target for electron-builder:
```bash
brew install --cask wine-stable
npm run build -- --win
```

---

## How It Works

### IPC flow

```
React UI  →  preload.js (contextBridge)  →  main.js (IPC handler)  →  cloudflared binary
                                                    ↓
React UI  ←  tunnel:log:{id} / tunnel:status events pushed from main
```

### Tunnel storage

Tunnel configs are stored with `electron-store` (JSON in the OS app data folder):
- macOS: `~/Library/Application Support/cloudflared-manager/config.json`
- Windows: `%APPDATA%\cloudflared-manager\config.json`

### Binary resolution

In development: falls back to `cloudflared` on your system PATH.
In production: uses the bundled binary from `process.resourcesPath/bin/cloudflared`.

---

## Adding Auto-Update

Install `electron-updater`:

```bash
npm install electron-updater
```

Then in `main.js`:

```js
const { autoUpdater } = require('electron-updater');
app.whenReady().then(() => {
  autoUpdater.checkForUpdatesAndNotify();
});
```

Configure a `publish` field in `package.json` (GitHub Releases, S3, etc.).

---

## License

MIT
