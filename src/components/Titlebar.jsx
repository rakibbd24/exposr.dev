import React, { useState, useEffect } from 'react';

export default function Titlebar({ version, daemonOk, onSettings, hasConfig }) {
  const isMac      = window.electronAPI?.platform === 'darwin';
  const [isMax, setIsMax] = useState(false);

  useEffect(() => {
    window.electronAPI?.windowIsMaximized().then(setIsMax);
  }, []);

  async function handleMaximize() {
    await window.electronAPI?.windowMaximize();
    const next = await window.electronAPI?.windowIsMaximized();
    setIsMax(next);
  }

  return (
    <div style={{
      height: 40,
      background: '#111',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      alignItems: 'center',
      paddingLeft: isMac ? 80 : 16,
      paddingRight: isMac ? 16 : 0,
      WebkitAppRegion: 'drag',
      flexShrink: 0,
      gap: 12,
      userSelect: 'none',
    }}>

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, WebkitAppRegion: 'no-drag' }}>
        <div style={{ width: 22, height: 22, background: '#F6821F', borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M3 17h18v2H3v-2zm0-7h18v2H3v-2zm0-7h18v2H3V3z"/></svg>
        </div>
        <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: '#f0f0f0' }}>
          exposr<span style={{ color: '#F6821F' }}>.dev</span>
        </span>
      </div>

      <div style={{ flex: 1 }} />

      {/* Status + settings */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, WebkitAppRegion: 'no-drag' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: daemonOk ? '#22c55e' : '#ef4444' }} />
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#444' }}>
            {daemonOk ? version || 'daemon ready' : 'cloudflared not found'}
          </span>
        </div>
        <button
          onClick={onSettings}
          style={{ padding: '4px 10px', background: hasConfig ? 'rgba(34,197,94,0.08)' : 'rgba(246,130,31,0.08)', border: `1px solid ${hasConfig ? 'rgba(34,197,94,0.20)' : 'rgba(246,130,31,0.25)'}`, borderRadius: 6, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 600, color: hasConfig ? '#22c55e' : '#F6821F', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.5px' }}
        >
          {hasConfig ? '✓ CF Connected' : '⚙ Setup'}
        </button>
      </div>

      {/* Window controls — Windows/Linux only */}
      {!isMac && (
        <div style={{ display: 'flex', WebkitAppRegion: 'no-drag', height: 40, marginLeft: 8 }}>
          <WinBtn onClick={() => window.electronAPI?.windowMinimize()} title="Minimize">
            <svg width="10" height="1" viewBox="0 0 10 1"><rect width="10" height="1" fill="currentColor"/></svg>
          </WinBtn>
          <WinBtn onClick={handleMaximize} title={isMax ? 'Restore' : 'Maximize'}>
            {isMax
              ? <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1"><rect x="2" y="0" width="8" height="8"/><rect x="0" y="2" width="8" height="8" fill="#111"/><rect x="0" y="2" width="8" height="8"/></svg>
              : <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1"><rect x="0.5" y="0.5" width="9" height="9"/></svg>
            }
          </WinBtn>
          <WinBtn onClick={() => window.electronAPI?.windowClose()} title="Close" close>
            <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.2"><line x1="0" y1="0" x2="10" y2="10"/><line x1="10" y1="0" x2="0" y2="10"/></svg>
          </WinBtn>
        </div>
      )}
    </div>
  );
}

function WinBtn({ children, onClick, title, close }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 46, height: 40,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: hover ? (close ? '#e81123' : 'rgba(255,255,255,0.10)') : 'transparent',
        border: 'none',
        color: hover && close ? 'white' : '#888',
        cursor: 'pointer',
        transition: 'background 0.12s, color 0.12s',
      }}
    >
      {children}
    </button>
  );
}
