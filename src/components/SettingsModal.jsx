import React, { useState, useEffect, useRef } from 'react';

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

const hint = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 10, color: '#444', marginTop: 5, lineHeight: 1.5,
};

export default function SettingsModal({ onClose, onSaved }) {
  const [form, setForm]           = useState({ apiToken: '', accountId: '', zoneId: '', domain: 'exposr.dev' });
  const [accounts, setAccounts]   = useState([]);
  const [zones, setZones]         = useState([]);
  const [fetching, setFetching]   = useState(false);
  const [fetchErr, setFetchErr]   = useState('');
  const [status, setStatus]       = useState(null);
  const [errMsg, setErrMsg]       = useState('');
  const [saving, setSaving]       = useState(false);
  const debounceRef               = useRef(null);

  useEffect(() => {
    window.electronAPI.getSettings().then((s) => {
      setForm(s);
      if (s.apiToken) fetchFromToken(s.apiToken);
    });
  }, []);

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function fetchFromToken(token) {
    if (!token || token.length < 20) return;
    setFetching(true);
    setFetchErr('');
    setAccounts([]);
    setZones([]);

    const [accRes, zoneRes] = await Promise.all([
      window.electronAPI.fetchAccounts(token),
      window.electronAPI.fetchZones(token),
    ]);

    setFetching(false);

    if (!accRes.ok && !zoneRes.ok) {
      setFetchErr('Could not fetch accounts/zones — check your token permissions.');
      return;
    }

    const accs  = accRes.ok  ? accRes.accounts : [];
    const zns   = zoneRes.ok ? zoneRes.zones   : [];
    setAccounts(accs);
    setZones(zns);

    // Auto-select if only one option
    setForm((f) => ({
      ...f,
      accountId: accs.length === 1 && !f.accountId ? accs[0].id   : f.accountId,
      zoneId:    zns.length  === 1 && !f.zoneId    ? zns[0].id    : f.zoneId,
      domain:    zns.length  === 1 && !f.domain    ? zns[0].name  : f.domain,
    }));
  }

  function handleTokenChange(val) {
    set('apiToken', val);
    // Debounce fetch so we don't call on every keystroke
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchFromToken(val), 800);
  }

  function handleZoneChange(zoneId) {
    set('zoneId', zoneId);
    const zone = zones.find((z) => z.id === zoneId);
    if (zone) set('domain', zone.name);
  }

  async function handleVerify() {
    setStatus('verifying'); setErrMsg('');
    await window.electronAPI.saveSettings(form);
    const res = await window.electronAPI.verifySettings();
    if (res.ok) setStatus('ok');
    else { setStatus('error'); setErrMsg(res.error); }
  }

  async function handleSave() {
    setSaving(true);
    await window.electronAPI.saveSettings(form);
    setSaving(false);
    onSaved?.();
    onClose();
  }

  const statusColors = { verifying: '#f59e0b', ok: '#22c55e', error: '#ef4444' };
  const statusLabels = { verifying: 'Verifying...', ok: '✓ Connected', error: '✗ ' + errMsg };

  const isReady = form.apiToken && form.accountId && form.zoneId;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
    >
      <div style={{ background: '#161616', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 16, padding: 32, width: 520, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ width: 36, height: 36, background: '#F6821F', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f0f0f0' }}>Cloudflare Settings</div>
            <div style={{ fontSize: 12, color: '#555', fontFamily: "'JetBrains Mono', monospace" }}>
              Paste your API token — everything else loads automatically
            </div>
          </div>
        </div>

        {/* API Token */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>
            API Token
            {fetching && <span style={{ color: '#f59e0b', marginLeft: 8, fontWeight: 400 }}>loading...</span>}
            {!fetching && accounts.length > 0 && <span style={{ color: '#22c55e', marginLeft: 8, fontWeight: 400 }}>✓ token valid</span>}
          </label>
          <input
            style={inp} type="password"
            value={form.apiToken}
            onChange={(e) => handleTokenChange(e.target.value)}
            placeholder="Paste your Cloudflare API token"
          />
          <div style={hint}>
            Go to <span style={{ color: '#F6821F' }}>dash.cloudflare.com → My Profile → API Tokens</span><br />
            Permissions needed: <span style={{ color: '#aaa' }}>Zone:DNS:Edit + Account:Cloudflare Tunnel:Edit</span>
          </div>
        </div>

        {fetchErr && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.20)', borderRadius: 8, padding: '9px 14px', fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#ef4444', marginBottom: 18 }}>
            {fetchErr}
          </div>
        )}

        {/* Account dropdown */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>Account</label>
          {accounts.length > 0 ? (
            <select style={inp} value={form.accountId} onChange={(e) => set('accountId', e.target.value)}>
              <option value="">— select account —</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          ) : (
            <input
              style={{ ...inp, color: fetching ? '#555' : '#f0f0f0' }}
              value={form.accountId}
              onChange={(e) => set('accountId', e.target.value)}
              placeholder={fetching ? 'Loading accounts...' : '32-character account ID'}
              readOnly={fetching}
            />
          )}
          <div style={hint}>Auto-loaded from your token — or paste manually</div>
        </div>

        {/* Zone dropdown */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>Zone (Domain)</label>
          {zones.length > 0 ? (
            <select style={inp} value={form.zoneId} onChange={(e) => handleZoneChange(e.target.value)}>
              <option value="">— select zone —</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          ) : (
            <input
              style={{ ...inp, color: fetching ? '#555' : '#f0f0f0' }}
              value={form.zoneId}
              onChange={(e) => set('zoneId', e.target.value)}
              placeholder={fetching ? 'Loading zones...' : 'Zone ID for your domain'}
              readOnly={fetching}
            />
          )}
          <div style={hint}>Selecting a zone auto-fills the tunnel domain below</div>
        </div>

        {/* Tunnel Domain */}
        <div style={{ marginBottom: 24 }}>
          <label style={lbl}>Tunnel Domain</label>
          <input
            style={inp}
            value={form.domain}
            onChange={(e) => set('domain', e.target.value)}
            placeholder="exposr.dev"
          />
          <div style={hint}>Tunnels will be created as <span style={{ color: '#F6821F' }}>{`tunnelname.${form.domain || 'yourdomain.com'}`}</span></div>
        </div>

        {/* Verify status */}
        {status && (
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: `1px solid ${statusColors[status]}40`,
            borderLeft: `3px solid ${statusColors[status]}`,
            borderRadius: 8, padding: '10px 14px', marginBottom: 20,
            fontFamily: "'JetBrains Mono', monospace", fontSize: 12,
            color: statusColors[status],
          }}>
            {statusLabels[status]}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            onClick={handleVerify}
            disabled={!isReady || status === 'verifying'}
            style={{ padding: '9px 16px', background: 'none', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, color: isReady ? '#aaa' : '#444', cursor: isReady ? 'pointer' : 'not-allowed' }}
          >
            {status === 'verifying' ? 'Verifying...' : 'Test connection'}
          </button>
          <button onClick={onClose} style={{ padding: '9px 16px', background: 'none', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, color: '#666', cursor: 'pointer' }}>
            Cancel
          </button>
          <button
            onClick={handleSave} disabled={saving || !isReady}
            style={{ padding: '9px 20px', background: isReady ? '#F6821F' : '#5a3010', border: 'none', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: 'white', cursor: isReady ? 'pointer' : 'not-allowed' }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
