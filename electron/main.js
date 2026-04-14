const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path  = require('path');
const https = require('https');
const fs    = require('fs');
const { execFile, spawn } = require('child_process');
const crypto = require('crypto');
const Store  = require('electron-store');


const store  = new Store();
const isDev  = process.env.NODE_ENV === 'development';

// cfTunnelId -> { proc, logs: [{ts, msg}] }
const processes = new Map();
let mainWindow  = null;

// ── Window ─────────────────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 700,
    minWidth: 820,
    minHeight: 520,
    frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    backgroundColor: '#111111',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  if (isDev) {
    mainWindow.loadURL('http://localhost:4727');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  for (const entry of processes.values()) {
    try { entry.proc.kill(); } catch (_) {}
  }
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ── Helpers ────────────────────────────────────────────────────────────────

function getCloudflaredPath() {
  const binDir = isDev
    ? path.join(__dirname, '..', 'resources', 'bin')
    : path.join(process.resourcesPath, 'bin');

  if (process.platform === 'win32') return path.join(binDir, isDev ? 'cloudflared-win.exe' : 'cloudflared.exe');
  if (process.platform === 'darwin') return path.join(binDir, isDev ? 'cloudflared-mac-arm64' : 'cloudflared');
  return path.join(binDir, isDev ? 'cloudflared-linux' : 'cloudflared');
}

function cfRequest(method, endpoint, body, apiToken) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: 'api.cloudflare.com',
      path: `/client/v4${endpoint}`,
      method,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); }
        catch { reject(new Error('Invalid JSON from Cloudflare API')); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function getSettings() {
  return store.get('settings', { apiToken: '', accountId: '', zoneId: '', domain: 'exposr.dev' });
}

function getTunnels() {
  return store.get('tunnels', []);
}

function saveTunnels(tunnels) {
  store.set('tunnels', tunnels);
}

function safeSend(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function emitStatus(tunnelId, status) {
  saveTunnels(getTunnels().map((t) => t.cfTunnelId === tunnelId ? { ...t, status } : t));
  safeSend('tunnel-status', { id: tunnelId, status });
}

function emitLog(tunnelId, msg) {
  safeSend('tunnel-log', { tunnelId, ts: new Date().toISOString(), msg });
}

// ── IPC Handlers ───────────────────────────────────────────────────────────

ipcMain.handle('get-version', () =>
  new Promise((resolve) => {
    const bin = getCloudflaredPath();
    if (!fs.existsSync(bin)) return resolve('unknown');
    execFile(bin, ['--version'], { timeout: 5000 }, (err, stdout) => {
      resolve(err ? 'unknown' : stdout.trim().split('\n')[0]);
    });
  })
);


ipcMain.handle('open-external',    (_, url) => shell.openExternal(url));
ipcMain.handle('window-minimize',  ()       => mainWindow?.minimize());
ipcMain.handle('window-maximize',  ()       => { if (mainWindow?.isMaximized()) mainWindow.unmaximize(); else mainWindow?.maximize(); });
ipcMain.handle('window-close',     ()       => mainWindow?.close());
ipcMain.handle('window-is-maximized', ()    => mainWindow?.isMaximized() ?? false);

ipcMain.handle('update-tunnel', async (_, { cfTunnelId, localService, protocol, logLevel }) => {
  const s = getSettings();
  const tunnels = getTunnels();
  const tunnel  = tunnels.find((t) => t.cfTunnelId === cfTunnelId);
  if (!tunnel) return { ok: false, error: 'Tunnel not found in local store.' };

  // Cloudflare rejects trailing slashes on service URLs
  localService = localService.replace(/\/+$/, '');

  // Push updated ingress config to Cloudflare
  if (s.apiToken && s.accountId) {
    try {
      const res = await cfRequest('PUT', `/accounts/${s.accountId}/cfd_tunnel/${cfTunnelId}/configurations`, {
        config: {
          ingress: [
            { hostname: tunnel.hostname, service: localService },
            { service: 'http_status:404' },
          ],
        },
      }, s.apiToken);
      if (!res.success) {
        return { ok: false, error: res.errors?.[0]?.message || 'Failed to update tunnel config on Cloudflare' };
      }
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // Update local store
  const updated = { ...tunnel, localService, protocol, logLevel };
  saveTunnels(tunnels.map((t) => t.cfTunnelId === cfTunnelId ? updated : t));

  // Stop if running — user can restart to pick up new config
  const wasStopped = processes.has(cfTunnelId);
  if (wasStopped) {
    try { processes.get(cfTunnelId).proc.kill(); } catch (_) {}
    processes.delete(cfTunnelId);
    emitStatus(cfTunnelId, 'stopped');
  }

  return { ok: true, tunnel: updated, wasStopped };
});

ipcMain.handle('get-settings', () => getSettings());

ipcMain.handle('save-settings', (_, settings) => {
  store.set('settings', settings);
  return { ok: true };
});

ipcMain.handle('fetch-accounts', async (_, apiToken) => {
  try {
    const res = await cfRequest('GET', '/accounts?per_page=50', null, apiToken);
    if (!res.success) return { ok: false, error: res.errors?.[0]?.message || 'Failed to fetch accounts' };
    return { ok: true, accounts: res.result.map((a) => ({ id: a.id, name: a.name })) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('fetch-zones', async (_, apiToken) => {
  try {
    const res = await cfRequest('GET', '/zones?per_page=50', null, apiToken);
    if (!res.success) return { ok: false, error: res.errors?.[0]?.message || 'Failed to fetch zones' };
    return { ok: true, zones: res.result.map((z) => ({ id: z.id, name: z.name })) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('verify-settings', async () => {
  const s = getSettings();
  if (!s.apiToken) return { ok: false, error: 'API token is required.' };
  try {
    // /user/tokens/verify works with any valid token regardless of permissions
    const tokenRes = await cfRequest('GET', '/user/tokens/verify', null, s.apiToken);
    if (!tokenRes.success) {
      return { ok: false, error: tokenRes.errors?.[0]?.message || 'Invalid API token' };
    }
    // Also check tunnel permission by listing tunnels (requires Cloudflare Tunnel:Read)
    if (s.accountId) {
      const tunnelRes = await cfRequest('GET', `/accounts/${s.accountId}/cfd_tunnel?per_page=1`, null, s.apiToken);
      if (!tunnelRes.success) {
        const msg = tunnelRes.errors?.[0]?.message || 'Missing tunnel permission';
        return { ok: false, error: `Token valid but missing permission — ${msg}. Add Account:Cloudflare Tunnel:Edit` };
      }
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('list-tunnels', () => {
  return getTunnels().map((t) => ({
    ...t,
    status: processes.has(t.cfTunnelId) ? 'running' : (t.status === 'running' ? 'stopped' : (t.status || 'stopped')),
  }));
});

ipcMain.handle('create-tunnel', async (_, { name, localService, protocol, logLevel }) => {
  const s = getSettings();
  if (!s.apiToken || !s.accountId) return { ok: false, error: 'Configure Cloudflare credentials in Settings first.' };

  // Cloudflare rejects trailing slashes on service URLs
  localService = localService.replace(/\/+$/, '');

  try {
    const secret = crypto.randomBytes(32).toString('base64');

    const createRes = await cfRequest('POST', `/accounts/${s.accountId}/cfd_tunnel`, {
      name,
      tunnel_secret: secret,
      config_src: 'cloudflare',
    }, s.apiToken);

    if (!createRes.success) {
      return { ok: false, error: createRes.errors?.[0]?.message || 'Failed to create tunnel on Cloudflare' };
    }

    const cfTunnelId = createRes.result.id;
    const domain     = s.domain || 'exposr.dev';
    const hostname   = `${name}.${domain}`;

    // Create CNAME DNS record
    if (!s.zoneId) {
      // Tunnel created but no DNS record — caller will see dnsWarning
      const tunnel = {
        cfTunnelId, name, hostname, localService,
        protocol: protocol || 'auto', logLevel: logLevel || 'info',
        status: 'stopped', createdAt: new Date().toISOString(), secret,
      };
      // Still configure ingress
      await cfRequest('PUT', `/accounts/${s.accountId}/cfd_tunnel/${cfTunnelId}/configurations`, {
        config: { ingress: [{ hostname, service: localService }, { service: 'http_status:404' }] },
      }, s.apiToken);
      const tunnels = getTunnels(); tunnels.push(tunnel); saveTunnels(tunnels);
      return { ok: true, tunnel, dnsWarning: 'Zone ID not set in Settings — DNS record was NOT created. Add it manually in the Cloudflare dashboard.' };
    }

    const dnsRes = await cfRequest('POST', `/zones/${s.zoneId}/dns_records`, {
      type: 'CNAME',
      name: hostname,
      content: `${cfTunnelId}.cfargotunnel.com`,
      proxied: true,
      ttl: 1,
    }, s.apiToken);

    if (!dnsRes.success) {
      // Tunnel exists but DNS failed — save tunnel and warn
      const tunnel = {
        cfTunnelId, name, hostname, localService,
        protocol: protocol || 'auto', logLevel: logLevel || 'info',
        status: 'stopped', createdAt: new Date().toISOString(), secret,
      };
      await cfRequest('PUT', `/accounts/${s.accountId}/cfd_tunnel/${cfTunnelId}/configurations`, {
        config: { ingress: [{ hostname, service: localService }, { service: 'http_status:404' }] },
      }, s.apiToken);
      const tunnels = getTunnels(); tunnels.push(tunnel); saveTunnels(tunnels);
      const dnsErr = dnsRes.errors?.[0]?.message || 'DNS record creation failed';
      return { ok: true, tunnel, dnsWarning: `Tunnel created but DNS failed: ${dnsErr}. Add the CNAME manually.` };
    }

    // Configure tunnel ingress via CF API
    await cfRequest('PUT', `/accounts/${s.accountId}/cfd_tunnel/${cfTunnelId}/configurations`, {
      config: {
        ingress: [
          { hostname, service: localService },
          { service: 'http_status:404' },
        ],
      },
    }, s.apiToken);

    const tunnel = {
      cfTunnelId, name, hostname, localService,
      protocol: protocol || 'auto', logLevel: logLevel || 'info',
      status: 'stopped', createdAt: new Date().toISOString(), secret,
    };

    const tunnels = getTunnels();
    tunnels.push(tunnel);
    saveTunnels(tunnels);

    return { ok: true, tunnel };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('delete-tunnel', async (_, id) => {
  const s = getSettings();

  // Kill process if running
  if (processes.has(id)) {
    try { processes.get(id).proc.kill(); } catch (_) {}
    processes.delete(id);
  }

  // Delete credentials file if it exists
  const credPath = path.join(app.getPath('userData'), `${id}.json`);
  try { fs.unlinkSync(credPath); } catch (_) {}

  if (s.apiToken && s.accountId) {
    // 1. Delete DNS record first (find by hostname)
    const tunnel = getTunnels().find((t) => t.cfTunnelId === id);
    if (tunnel?.hostname && s.zoneId) {
      try {
        const dnsRes = await cfRequest('GET', `/zones/${s.zoneId}/dns_records?name=${tunnel.hostname}&per_page=5`, null, s.apiToken);
        if (dnsRes.success && dnsRes.result?.length > 0) {
          for (const record of dnsRes.result) {
            await cfRequest('DELETE', `/zones/${s.zoneId}/dns_records/${record.id}`, null, s.apiToken);
          }
        }
      } catch (_) {}
    }

    // 2. Delete the tunnel from Cloudflare (cascade=true force-deletes active connections)
    try {
      const res = await cfRequest('DELETE', `/accounts/${s.accountId}/cfd_tunnel/${id}?cascade=true`, null, s.apiToken);
      if (!res.success) {
        const errMsg = res.errors?.[0]?.message || 'Cloudflare delete failed';
        saveTunnels(getTunnels().filter((t) => t.cfTunnelId !== id));
        return { ok: false, error: `Removed locally but Cloudflare error: ${errMsg}` };
      }
    } catch (e) {
      saveTunnels(getTunnels().filter((t) => t.cfTunnelId !== id));
      return { ok: false, error: `Removed locally but network error: ${e.message}` };
    }
  }

  saveTunnels(getTunnels().filter((t) => t.cfTunnelId !== id));
  return { ok: true };
});

ipcMain.handle('start-tunnel', async (_, tunnel) => {
  if (processes.has(tunnel.cfTunnelId)) return { ok: true };

  const bin = getCloudflaredPath();
  if (!fs.existsSync(bin)) {
    return { ok: false, error: `cloudflared binary not found at ${bin}. Run: npm run download-binaries` };
  }

  const s        = getSettings();
  const stored   = getTunnels().find((t) => t.cfTunnelId === tunnel.cfTunnelId);
  const credPath = path.join(app.getPath('userData'), `${tunnel.cfTunnelId}.json`);

  if (!stored?.secret) {
    return { ok: false, error: 'Tunnel credentials missing. Please delete and recreate this tunnel.' };
  }

  try {
    fs.writeFileSync(credPath, JSON.stringify({
      AccountTag:   s.accountId,
      TunnelSecret: stored.secret,
      TunnelID:     tunnel.cfTunnelId,
    }));
  } catch (e) {
    return { ok: false, error: `Failed to write credentials: ${e.message}` };
  }

  const args = [
    'tunnel',
    '--no-autoupdate',
    '--loglevel', tunnel.logLevel || 'info',
    ...(tunnel.protocol && tunnel.protocol !== 'auto' ? ['--protocol', tunnel.protocol] : []),
    'run',
    '--credentials-file', credPath,
    tunnel.cfTunnelId,
  ];

  try {
    const proc  = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const entry = { proc, logs: [] };
    processes.set(tunnel.cfTunnelId, entry);

    emitStatus(tunnel.cfTunnelId, 'starting');

    const handleOutput = (data) => {
      const lines = data.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        entry.logs.push({ ts: new Date().toISOString(), msg: line });
        if (entry.logs.length > 500) entry.logs.shift();
        emitLog(tunnel.cfTunnelId, line);

        const lower = line.toLowerCase();
        if (lower.includes('registered') || lower.includes('connection established') || lower.includes('connected to')) {
          emitStatus(tunnel.cfTunnelId, 'running');
        }
        if (lower.includes('failed to serve') || lower.includes('unable to connect')) {
          emitStatus(tunnel.cfTunnelId, 'error');
        }
      }
    };

    proc.stdout.on('data', handleOutput);
    proc.stderr.on('data', handleOutput);

    proc.on('exit', (code) => {
      processes.delete(tunnel.cfTunnelId);
      emitStatus(tunnel.cfTunnelId, code === 0 ? 'stopped' : 'error');
      try { fs.unlinkSync(credPath); } catch (_) {}
    });

    proc.on('error', (err) => {
      processes.delete(tunnel.cfTunnelId);
      emitStatus(tunnel.cfTunnelId, 'error');
      emitLog(tunnel.cfTunnelId, `Process error: ${err.message}`);
    });

    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('stop-tunnel', async (_, id) => {
  const entry = processes.get(id);
  if (entry) {
    try { entry.proc.kill(); } catch (_) {}
    processes.delete(id);
    emitStatus(id, 'stopped');
  }
  return { ok: true };
});

ipcMain.handle('get-tunnel-logs', (_, tunnelId) => {
  return processes.get(tunnelId)?.logs || [];
});
