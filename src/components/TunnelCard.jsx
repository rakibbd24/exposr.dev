import React, { useState, useRef } from 'react';

const STATUS_COLOR = { running: '#22c55e', stopped: '#6b7280', error: '#ef4444', starting: '#f59e0b' };
const STATUS_BG    = { running: 'rgba(34,197,94,0.10)', stopped: 'rgba(107,114,128,0.12)', error: 'rgba(239,68,68,0.10)', starting: 'rgba(245,158,11,0.10)' };

export default function TunnelCard({ tunnel, selected, onSelect, onStart, onStop, onRestart, onDelete, onViewLogs, onEdit }) {
  const [busy,    setBusy]    = useState(false);
  const [copied,  setCopied]  = useState(false);
  const copyTimer             = useRef(null);

  async function handle(fn) {
    setBusy(true);
    try { await fn(); } catch (e) { console.error(e); }
    setBusy(false);
  }

  const isRunning  = tunnel.status === 'running';
  const isStarting = tunnel.status === 'starting';

  const fullUrl = tunnel.hostname ? `https://${tunnel.hostname}` : null;

  function handleOpenUrl(e) {
    e.stopPropagation();
    if (fullUrl) window.electronAPI.openExternal(fullUrl);
  }

  function handleCopy(e) {
    e.stopPropagation();
    if (!fullUrl) return;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  }

  const btn = (v) => {
    const m = {
      default: ['#666',    'rgba(255,255,255,0.10)'],
      edit:    isRunning ? ['#38bdf8','rgba(56,189,248,0.22)'] : ['#666','rgba(255,255,255,0.10)'],
      start:   ['#22c55e', 'rgba(34,197,94,0.25)'],
      stop:    ['#f59e0b', 'rgba(245,158,11,0.25)'],
      delete:  ['#ef4444', 'rgba(239,68,68,0.25)'],
    }[v] || ['#666','rgba(255,255,255,0.10)'];
    return { padding: '4px 10px', background: 'transparent', border: `1px solid ${m[1]}`, borderRadius: 6, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, fontWeight: 500, cursor: busy ? 'not-allowed' : 'pointer', color: m[0], opacity: busy ? 0.5 : 1 };
  };

  return (
    <div
      onClick={onSelect}
      style={{ background: selected ? 'rgba(246,130,31,0.05)' : '#1a1a1a', border: `1px solid ${selected ? 'rgba(246,130,31,0.35)' : 'rgba(255,255,255,0.07)'}`, borderRadius: 12, padding: '14px 18px', cursor: 'pointer' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_COLOR[tunnel.status] || '#6b7280', flexShrink: 0 }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: '#f0f0f0', flex: 1 }}>{tunnel.name}</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#444' }}>{tunnel.cfTunnelId?.slice(0, 8)}</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 500, padding: '2px 8px', borderRadius: 10, background: STATUS_BG[tunnel.status], color: STATUS_COLOR[tunnel.status], textTransform: 'uppercase' }}>
          {tunnel.status}
        </span>
      </div>

      {/* Hostname + local service */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {fullUrl && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: "'JetBrains Mono', monospace", fontSize: 11, background: 'rgba(246,130,31,0.08)', border: '1px solid rgba(246,130,31,0.20)', borderRadius: 6, padding: '3px 8px', color: '#F6821F' }}>
            <span onClick={handleOpenUrl} title="Open in browser" style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: 3 }}>
              {fullUrl}
            </span>
            <span onClick={handleCopy} title={copied ? 'Copied!' : 'Copy URL'} style={{ cursor: 'pointer', color: copied ? '#22c55e' : '#a35010', flexShrink: 0, lineHeight: 1 }}>
              {copied
                ? <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                : <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
              }
            </span>
          </span>
        )}
        {tunnel.localService && (
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '3px 8px', color: '#666' }}>
            → {tunnel.localService}
          </span>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444' }}>📅 {tunnel.createdAt?.slice(0, 10) || '—'}</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444' }}>⚡ {tunnel.protocol || 'auto'}</span>

        <div style={{ display: 'flex', gap: 5, marginLeft: 'auto' }} onClick={(e) => e.stopPropagation()}>
          <button style={btn('default')} onClick={onViewLogs} disabled={busy}>logs</button>
          <button style={btn('edit')} onClick={() => onEdit(tunnel)} disabled={busy}>edit</button>
          <button style={btn('default')} onClick={() => handle(() => onRestart(tunnel))} disabled={busy || isStarting}>restart</button>
          {isRunning || isStarting
            ? <button style={btn('stop')} onClick={() => handle(() => onStop(tunnel.cfTunnelId))} disabled={busy || isStarting}>{isStarting ? '...' : 'stop'}</button>
            : <button style={btn('start')} onClick={() => handle(() => onStart(tunnel))} disabled={busy}>start</button>
          }
          <button style={btn('delete')} onClick={() => handle(() => onDelete(tunnel.cfTunnelId))} disabled={busy || isRunning} title={isRunning ? 'Stop first' : 'Delete'}>del</button>
        </div>
      </div>
    </div>
  );
}
