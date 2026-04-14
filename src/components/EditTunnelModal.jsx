import React, { useState } from 'react';

const inp = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 13, color: '#f0f0f0',
  background: '#1a1a1a',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 8, padding: '9px 12px', width: '100%', outline: 'none',
};

const lbl = {
  display: 'block',
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 10, fontWeight: 600, color: '#555',
  textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 6,
};

const PROTOCOLS  = ['auto', 'quic', 'http2', 'h2mux'];
const LOG_LEVELS = ['info', 'debug', 'warn', 'error'];

export default function EditTunnelModal({ tunnel, onClose, onSaved }) {
  const [localService, setLocalService] = useState(tunnel.localService || '');
  const [protocol,     setProtocol]     = useState(tunnel.protocol     || 'auto');
  const [logLevel,     setLogLevel]     = useState(tunnel.logLevel     || 'info');
  const [error,        setError]        = useState('');
  const [busy,         setBusy]         = useState(false);

  async function handleSave() {
    setError('');
    if (!localService.trim()) return setError('Local service URL is required.');

    setBusy(true);
    const result = await window.electronAPI.updateTunnel({
      cfTunnelId: tunnel.cfTunnelId,
      localService: localService.trim(),
      protocol,
      logLevel,
    });
    setBusy(false);

    if (!result.ok) { setError(result.error); return; }
    onSaved(result.wasStopped);
    onClose();
  }

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
    >
      <div style={{ background: '#161616', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 16, padding: 32, width: 460, maxWidth: '95vw' }}>

        <div style={{ fontSize: 16, fontWeight: 700, color: '#f0f0f0', marginBottom: 4 }}>Edit tunnel</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444', marginBottom: 24 }}>
          {tunnel.name} → <span style={{ color: '#F6821F' }}>https://{tunnel.hostname}</span>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, padding: '9px 14px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#ef4444', marginBottom: 18 }}>
            {error}
          </div>
        )}

        {/* Local service */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>Local service</label>
          <input
            style={inp}
            value={localService}
            onChange={(e) => setLocalService(e.target.value)}
            placeholder="http://localhost:3000"
            autoFocus
          />
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#444', marginTop: 5 }}>
            The local URL cloudflared will forward traffic to
          </div>
        </div>

        {/* Protocol + Log level */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <div>
            <label style={lbl}>Protocol</label>
            <select style={inp} value={protocol} onChange={(e) => setProtocol(e.target.value)}>
              {PROTOCOLS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label style={lbl}>Log level</label>
            <select style={inp} value={logLevel} onChange={(e) => setLogLevel(e.target.value)}>
              {LOG_LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button onClick={onClose} style={{ padding: '9px 18px', background: 'none', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, color: '#666', cursor: 'pointer' }}>
            Cancel
          </button>
          <button
            onClick={handleSave} disabled={busy}
            style={{ padding: '9px 20px', background: busy ? '#8a4a12' : '#F6821F', border: 'none', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: 'white', cursor: busy ? 'wait' : 'pointer' }}
          >
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
