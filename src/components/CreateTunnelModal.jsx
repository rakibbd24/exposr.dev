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

export default function CreateTunnelModal({ onClose, onCreate, domain }) {
  const [name,         setName]         = useState('');
  const [localService, setLocalService] = useState('http://localhost:3000');
  const [protocol,     setProtocol]     = useState('auto');
  const [logLevel,     setLogLevel]     = useState('info');
  const [error,        setError]        = useState('');
  const [busy,         setBusy]         = useState(false);

  const hostname = name.trim() ? `${name.trim()}.${domain || 'exposr.dev'}` : `<name>.${domain || 'exposr.dev'}`;

  async function handleCreate() {
    setError('');
    if (!name.trim())         return setError('Tunnel name is required.');
    if (!localService.trim()) return setError('Local service URL is required.');
    if (!/^[a-z0-9-]+$/.test(name.trim())) return setError('Name must be lowercase letters, numbers and hyphens only.');

    setBusy(true);
    const result = await window.electronAPI.createTunnel({
      name: name.trim(), localService: localService.trim(), protocol, logLevel,
    });
    setBusy(false);

    if (!result.ok) { setError(result.error); return; }
    onCreate(result.tunnel, result.dnsWarning);
    onClose();
  }

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
    >
      <div style={{ background: '#161616', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 16, padding: 32, width: 460, maxWidth: '95vw' }}>

        <div style={{ fontSize: 16, fontWeight: 700, color: '#f0f0f0', marginBottom: 6 }}>Create tunnel</div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444', marginBottom: 24 }}>
          Creates a real Cloudflare tunnel + DNS record on your account
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, padding: '9px 14px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#ef4444', marginBottom: 18 }}>
            {error}
          </div>
        )}

        {/* Tunnel name */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>Tunnel name</label>
          <input style={inp} value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} placeholder="my-app" />
        </div>

        {/* Preview URL */}
        <div style={{ marginBottom: 18, background: 'rgba(246,130,31,0.06)', border: '1px solid rgba(246,130,31,0.20)', borderRadius: 8, padding: '10px 14px' }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#F6821F', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.8px' }}>Public URL</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: name.trim() ? '#f0f0f0' : '#555' }}>
            https://{hostname}
          </div>
        </div>

        {/* Local service */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>Local service</label>
          <input style={inp} value={localService} onChange={(e) => setLocalService(e.target.value)} placeholder="http://localhost:3000" />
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

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button onClick={onClose} style={{ padding: '9px 18px', background: 'none', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, color: '#666', cursor: 'pointer' }}>Cancel</button>
          <button
            onClick={handleCreate} disabled={busy}
            style={{ padding: '9px 20px', background: busy ? '#8a4a12' : '#F6821F', border: 'none', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: 'white', cursor: busy ? 'wait' : 'pointer' }}
          >
            {busy ? 'Creating...' : 'Create tunnel'}
          </button>
        </div>
      </div>
    </div>
  );
}
