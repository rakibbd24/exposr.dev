import React from 'react';

const FILTERS = [
  { key: 'all',     label: 'All tunnels', color: '#6b7280' },
  { key: 'running', label: 'Running',     color: '#22c55e' },
  { key: 'stopped', label: 'Stopped',     color: '#6b7280' },
  { key: 'error',   label: 'Error',       color: '#ef4444' },
];

export default function Sidebar({ tunnels, filter, onFilter, onSettings }) {
  const counts = {
    all:     tunnels.length,
    running: tunnels.filter((t) => t.status === 'running').length,
    stopped: tunnels.filter((t) => t.status === 'stopped').length,
    error:   tunnels.filter((t) => t.status === 'error').length,
  };

  const slbl = { fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#444', padding: '0 18px 8px' };
  const divider = { height: 1, background: 'rgba(255,255,255,0.05)', margin: '8px 0 16px' };
  const fb = (active) => ({ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 18px', background: active ? 'rgba(246,130,31,0.08)' : 'none', border: 'none', borderLeft: active ? '2px solid #F6821F' : '2px solid transparent', cursor: 'pointer', color: active ? '#F6821F' : '#777', fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: active ? 600 : 400, textAlign: 'left' });
  const ab = { display: 'flex', alignItems: 'center', width: '100%', padding: '8px 18px', background: 'none', border: 'none', borderLeft: '2px solid transparent', cursor: 'pointer', color: '#666', fontFamily: "'Syne', sans-serif", fontSize: 13, textAlign: 'left' };

  return (
    <div style={{ width: 220, background: '#151515', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', padding: '20px 0', flexShrink: 0, overflowY: 'auto' }}>
      <div style={{ marginBottom: 28 }}>
        <div style={slbl}>Overview</div>
        {[['Total','all','#f0f0f0'],['Running','running','#22c55e'],['Stopped','stopped','#6b7280'],['Errors','error',counts.error>0?'#ef4444':'#6b7280']].map(([label,key,color])=>(
          <div key={key} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'5px 18px' }}>
            <span style={{ fontSize:13, color:'#666' }}>{label}</span>
            <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:13, fontWeight:500, color }}>{counts[key]}</span>
          </div>
        ))}
      </div>

      <div style={divider} />

      <div style={{ marginBottom: 28 }}>
        <div style={slbl}>Filter</div>
        {FILTERS.map((f) => (
          <button key={f.key} style={fb(filter === f.key)} onClick={() => onFilter(f.key)}>
            <span style={{ width:6, height:6, borderRadius:'50%', background:f.color, flexShrink:0 }} />
            {f.label}
            <span style={{ marginLeft:'auto', fontFamily:"'JetBrains Mono',monospace", fontSize:10, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'1px 6px', color:'#555' }}>{counts[f.key]}</span>
          </button>
        ))}
      </div>

      <div style={divider} />

      <div>
        <div style={slbl}>Account</div>
        <button style={ab} onClick={onSettings}>⚙ Settings & API token</button>
      </div>
    </div>
  );
}
