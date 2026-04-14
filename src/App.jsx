import React, { useState, useEffect } from 'react';
import Titlebar from './components/Titlebar';
import Sidebar from './components/Sidebar';
import TunnelCard from './components/TunnelCard';
import LogPanel from './components/LogPanel';
import CreateTunnelModal from './components/CreateTunnelModal';
import EditTunnelModal from './components/EditTunnelModal';
import SettingsModal from './components/SettingsModal';
import { useTunnels } from './hooks/useTunnels';

export default function App() {
  const { tunnels, loading, refresh, remove, start, stop, restart } = useTunnels();
  const [filter,       setFilter]       = useState('all');
  const [search,       setSearch]       = useState('');
  const [selectedId,   setSelectedId]   = useState(null);
  const [showCreate,   setShowCreate]   = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editTunnel,   setEditTunnel]   = useState(null);
  const [version,      setVersion]      = useState('');
  const [daemonOk,     setDaemonOk]     = useState(false);
  const [domain,       setDomain]       = useState('exposr.dev');
  const [hasConfig,    setHasConfig]    = useState(false);
  const [toast,        setToast]        = useState(null);

  useEffect(() => {
    window.electronAPI.getVersion().then((v) => {
      setVersion(v); setDaemonOk(v !== 'unknown');
    });
    window.electronAPI.getSettings().then((s) => {
      setDomain(s.domain || 'exposr.dev');
      setHasConfig(!!(s.apiToken && s.accountId));
    });
  }, []);

  function showToast(msg, type = 'info') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  async function handleStart(tunnel) {
    try { await start(tunnel); showToast(`${tunnel.name} is running → https://${tunnel.hostname}`, 'ok'); }
    catch (e) { showToast(e.message, 'error'); }
  }

  async function handleStop(id) {
    try { await stop(id); showToast('Tunnel stopped', 'warn'); }
    catch (e) { showToast(e.message, 'error'); }
  }

  async function handleRestart(tunnel) {
    try { await restart(tunnel); showToast(`${tunnel.name} restarted`, 'ok'); }
    catch (e) { showToast(e.message, 'error'); }
  }

  async function handleDelete(id) {
    try { await remove(id); if (selectedId === id) setSelectedId(null); showToast('Tunnel deleted from Cloudflare', 'warn'); }
    catch (e) { showToast(e.message, 'error'); }
  }

  function handleSettingsSaved() {
    window.electronAPI.getSettings().then((s) => {
      setDomain(s.domain || 'exposr.dev');
      setHasConfig(!!(s.apiToken && s.accountId));
    });
    showToast('Settings saved', 'ok');
  }

  const filtered = tunnels.filter((t) => {
    const matchFilter = filter === 'all' || t.status === filter;
    const q = search.toLowerCase();
    const matchSearch = !q || t.name.toLowerCase().includes(q) || t.hostname?.includes(q) || t.localService?.includes(q);
    return matchFilter && matchSearch;
  });

  const selectedTunnel = tunnels.find((t) => t.cfTunnelId === selectedId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#111' }}>
      <Titlebar version={version} daemonOk={daemonOk} onSettings={() => setShowSettings(true)} hasConfig={hasConfig} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar tunnels={tunnels} filter={filter} onFilter={setFilter} onSettings={() => setShowSettings(true)} />

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 24, gap: 18 }}>

          {/* No config banner */}
          {!hasConfig && (
            <div style={{ background: 'rgba(246,130,31,0.08)', border: '1px solid rgba(246,130,31,0.25)', borderRadius: 10, padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#F6821F' }}>
                ⚠ Configure your Cloudflare API token to create tunnels
              </span>
              <button onClick={() => setShowSettings(true)} style={{ padding: '6px 14px', background: '#F6821F', border: 'none', borderRadius: 6, fontFamily: "'Syne', sans-serif", fontSize: 12, fontWeight: 700, color: 'white', cursor: 'pointer' }}>
                Open Settings
              </button>
            </div>
          )}

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div>
              <span style={{ fontSize: 18, fontWeight: 700, color: '#f0f0f0' }}>Tunnels</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444', marginLeft: 10 }}>{domain}</span>
            </div>
            <button
              onClick={() => hasConfig ? setShowCreate(true) : setShowSettings(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: '#F6821F', border: 'none', borderRadius: 8, fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: 'white', cursor: 'pointer' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="white"><path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              New Tunnel
            </button>
          </div>

          {/* Search */}
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="search by name, hostname, local port..." style={{ flexShrink: 0 }} />

          {/* Tunnel list */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {loading ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333', fontFamily: "'JetBrains Mono', monospace" }}>Loading...</div>
            ) : filtered.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#333', fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}>
                <div style={{ fontSize: 32 }}>⬡</div>
                <span>No tunnels yet.</span>
                <span style={{ color: '#222', fontSize: 11 }}>Click "New Tunnel" to create one on {domain}</span>
              </div>
            ) : (
              filtered.map((t) => (
                <TunnelCard
                  key={t.cfTunnelId}
                  tunnel={t}
                  selected={selectedId === t.cfTunnelId}
                  onSelect={() => setSelectedId(selectedId === t.cfTunnelId ? null : t.cfTunnelId)}
                  onStart={handleStart}
                  onStop={handleStop}
                  onRestart={handleRestart}
                  onDelete={handleDelete}
                  onViewLogs={() => setSelectedId(t.cfTunnelId)}
                  onEdit={(t) => setEditTunnel(t)}
                />
              ))
            )}
          </div>

          {/* Log panel */}
          <LogPanel tunnelId={selectedId} tunnelName={selectedTunnel?.name} />
        </div>
      </div>

      {showCreate   && <CreateTunnelModal onClose={() => setShowCreate(false)}   onCreate={(t, warn) => { refresh(); if (warn) showToast(warn, 'warn'); else showToast(`Tunnel created → https://${t.hostname}`, 'ok'); }} domain={domain} />}
      {showSettings && <SettingsModal     onClose={() => setShowSettings(false)} onSaved={handleSettingsSaved} />}
      {editTunnel   && <EditTunnelModal   tunnel={editTunnel} onClose={() => setEditTunnel(null)} onSaved={(wasStopped) => { refresh(); showToast(wasStopped ? 'Tunnel updated — press start to apply changes' : 'Tunnel updated', wasStopped ? 'warn' : 'ok'); setEditTunnel(null); }} />}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          background: '#1a1a1a',
          border: `1px solid ${{ ok:'#22c55e',warn:'#f59e0b',error:'#ef4444',info:'#60a5fa' }[toast.type]}35`,
          borderLeft: `3px solid ${{ ok:'#22c55e',warn:'#f59e0b',error:'#ef4444',info:'#60a5fa' }[toast.type]}`,
          borderRadius: 10, padding: '10px 16px',
          fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#ccc',
          zIndex: 2000, maxWidth: 380,
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
