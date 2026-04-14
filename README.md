# exposr.dev

A desktop app for managing Cloudflare tunnels — create, start, stop, edit, and delete tunnels without touching the CLI or Cloudflare dashboard.

Built with Electron + React. Works on Windows, macOS, and Linux.

---

## Features

- **Create tunnels** — creates a real Cloudflare Named Tunnel and DNS CNAME record automatically
- **Start / stop / restart** — manages the `cloudflared` process per tunnel with one click
- **Edit tunnels** — update local service URL, protocol, and log level without recreating
- **Delete tunnels** — removes tunnel and DNS record from Cloudflare in one click
- **Live logs** — streams real-time `cloudflared` output per tunnel with color-coded severity
- **Status filters** — filter by running / stopped / error
- **Search** — find tunnels by name, hostname, or local port
- **Auto-setup** — paste your API token once, accounts and zones load automatically into dropdowns
- **Custom window** — frameless window with native-style minimize / maximize / close controls

---

## Requirements

- [Node.js](https://nodejs.org) v18 or later
- A [Cloudflare](https://cloudflare.com) account
- A domain added to your Cloudflare account
- A Cloudflare API token (see setup below)

---

## Installation

```bash
git clone https://github.com/yourname/exposr
cd exposr
npm install
npm run download-binaries
npm run dev
```

`download-binaries` fetches the `cloudflared` binary for all platforms into `resources/bin/`. Run it once after cloning.

---

## Building for production

```bash
npm run build
```

Output goes to `dist/`:
- **Windows** — `.exe` NSIS installer + portable
- **macOS** — `.dmg` + `.zip`
- **Linux** — `.AppImage` + `.deb`

---

## First-time setup

### 1. Create a Cloudflare API token

Go to **dash.cloudflare.com → My Profile → API Tokens → Create Token**

Add these two permissions:

| Resource | Permission |
|---|---|
| Account — Cloudflare Tunnel | Edit |
| Zone — DNS | Edit |

Set the zone resource to your domain (or All zones). Save the token.

### 2. Configure the app

Open the app and click **⚙ Setup** in the top-right corner.

1. Paste your **API Token** — accounts and zones load into dropdowns automatically
2. Select your **Account** from the dropdown
3. Select your **Zone** (domain) — tunnel domain is auto-filled
4. Click **Test connection** to verify
5. Click **Save**

---

## Usage

### Create a tunnel

1. Click **+ New Tunnel**
2. Enter a name — e.g. `myapp` → public URL will be `https://myapp.yourdomain.com`
3. Enter the local service URL — e.g. `http://localhost:8080`
4. Choose protocol and log level
5. Click **Create tunnel**

The tunnel and DNS record are created on Cloudflare automatically.

### Start a tunnel

Click **start** on any stopped tunnel. `cloudflared` launches locally and connects to Cloudflare's edge network. Select the tunnel to view live logs in the panel below.

### Edit a tunnel

Click **edit** to change the local service URL, protocol, or log level. The updated ingress config is pushed to Cloudflare immediately. If the tunnel was running it stops — press **start** to relaunch with the new config.

The edit button turns **blue** when the tunnel is running as a reminder that saving will stop it.

### Copy or open a tunnel URL

On any tunnel card, click the URL to open it in your browser, or click the copy icon to copy it to clipboard.

### Delete a tunnel

Click **del** (only available when stopped). Removes the tunnel and its DNS CNAME record from Cloudflare and clears it from local storage.

---

## Tunnel statuses

| Status | Meaning |
|---|---|
| `running` | cloudflared is connected and serving traffic |
| `starting` | process is launching, waiting for connection |
| `stopped` | process is not running |
| `error` | process exited unexpectedly |

---

## Project structure

```
exposr/
├── electron/
│   ├── main.js          # Main process — IPC, Cloudflare API calls, cloudflared process management
│   └── preload.js       # Context bridge — exposes electronAPI to the renderer securely
├── src/
│   ├── App.jsx          # Root component — layout, state, toast notifications
│   ├── components/
│   │   ├── Titlebar.jsx          # Custom title bar with window controls (Win/Linux)
│   │   ├── Sidebar.jsx           # Tunnel counts and status filters
│   │   ├── TunnelCard.jsx        # Individual tunnel row with action buttons
│   │   ├── LogPanel.jsx          # Live log viewer with severity coloring
│   │   ├── CreateTunnelModal.jsx # New tunnel form
│   │   ├── EditTunnelModal.jsx   # Edit existing tunnel
│   │   └── SettingsModal.jsx     # Cloudflare credentials + auto-populate
│   └── hooks/
│       ├── useTunnels.js         # Tunnel list, CRUD, status updates
│       └── useLogs.js            # Per-tunnel log streaming (500 line cap)
├── scripts/
│   └── download-binaries.js     # Downloads cloudflared for mac/win/linux
└── resources/
    └── bin/                     # cloudflared binaries (not committed to git)
```

---

## Development notes

- Dev server runs on port **4727** — intentionally non-standard so it never conflicts with apps you're exposing through tunnels
- Changes to `electron/main.js` or `electron/preload.js` require a full restart (`Ctrl+C` → `npm run dev`) — React hot reload only applies to `src/`
- Never point a tunnel at `localhost:4727` — that's the exposr dev server itself
- Tunnel credentials are written to `%APPDATA%/cloudflared-manager/` on Windows, `~/Library/Application Support/cloudflared-manager/` on macOS
- App settings (token, account ID, zone ID) are stored via `electron-store`

---

## Troubleshooting

**"cloudflared not found" in titlebar**
Run `npm run download-binaries` to fetch the binary for your platform.

**"Authentication error" when creating tunnels**
Your API token is missing the `Account: Cloudflare Tunnel: Edit` permission. Edit the token in the Cloudflare dashboard and add it.

**DNS record not created**
Make sure the Zone ID is set in Settings. The app skips DNS creation if Zone ID is empty and shows a warning toast.

**Tunnel created but URL doesn't resolve**
DNS propagation can take a few minutes. If it never resolves, check the Cloudflare DNS dashboard to confirm the CNAME record was created for your tunnel.

**"You already have a tunnel with this name"**
A previous tunnel with that name still exists on Cloudflare. Go to **Cloudflare dashboard → Zero Trust → Networks → Tunnels** and delete it there, then try again.

---

## License

MIT
