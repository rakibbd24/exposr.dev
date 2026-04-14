import React, { useEffect, useRef } from 'react';
import { useLogs } from '../hooks/useLogs';

function classify(msg) {
  if (!msg) return 'default';
  const m = msg.toLowerCase();
  if (m.includes('error') || m.includes('failed') || m.includes('fatal')) return 'error';
  if (m.includes('warn')) return 'warn';
  if (m.includes('registered') || m.includes('connected') || m.includes('established') || m.includes('ready')) return 'ok';
  return 'default';
}

const MSG_COLOR = {
  error:   '#ef4444',
  warn:    '#f59e0b',
  ok:      '#22c55e',
  default: '#a0a0a0',
};

export default function LogPanel({ tunnelId, tunnelName }) {
  const { logs, clear } = useLogs(tunnelId);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div style={{
      background: '#111',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 12,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      height: 220,
      flexShrink: 0,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 14px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0,
      }}>
        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 11, fontWeight: 600, color: '#555',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
          {tunnelName ? `logs — ${tunnelName}` : 'select a tunnel to view logs'}
        </span>
        {logs.length > 0 && (
          <button onClick={clear} style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10, background: 'none',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 5, padding: '2px 8px',
            color: '#444', cursor: 'pointer',
          }}>clear</button>
        )}
      </div>

      {/* Body */}
      <div style={{
        flex: 1, overflowY: 'auto',
        padding: '10px 14px',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11, lineHeight: 1.6,
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#333', padding: '20px 0', textAlign: 'center' }}>no logs yet</div>
        ) : (
          logs.map((entry, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 1 }}>
              <span style={{ color: '#333', flexShrink: 0 }}>{entry.ts?.slice(11, 19)}</span>
              <span style={{ color: MSG_COLOR[classify(entry.msg)] }}>{entry.msg}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
