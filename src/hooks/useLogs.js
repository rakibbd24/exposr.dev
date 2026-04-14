import { useState, useEffect, useRef } from 'react';

const api = window.electronAPI;
const MAX = 500;

export function useLogs(tunnelId) {
  const [logs, setLogs] = useState([]);
  const unsubRef = useRef(null);

  useEffect(() => {
    if (!tunnelId) { setLogs([]); return; }
    api.getTunnelLogs(tunnelId).then((existing) => setLogs(existing || []));
    unsubRef.current = api.onTunnelLog(tunnelId, (entry) => {
      setLogs((prev) => {
        const next = [...prev, entry];
        return next.length > MAX ? next.slice(-MAX) : next;
      });
    });
    return () => { if (unsubRef.current) unsubRef.current(); };
  }, [tunnelId]);

  return { logs, clear: () => setLogs([]) };
}
