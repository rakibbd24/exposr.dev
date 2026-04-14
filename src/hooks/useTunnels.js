import { useState, useEffect, useCallback, useRef } from 'react';

const api = window.electronAPI;

export function useTunnels() {
  const [tunnels, setTunnels] = useState([]);
  const [loading, setLoading] = useState(true);
  const unsubRef = useRef(null);

  const refresh = useCallback(async () => {
    const list = await api.listTunnels();
    setTunnels(list);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
    unsubRef.current = api.onTunnelStatus(({ id, status }) => {
      setTunnels((prev) => prev.map((t) => t.cfTunnelId === id ? { ...t, status } : t));
    });
    return () => { if (unsubRef.current) unsubRef.current(); };
  }, [refresh]);

  const remove = useCallback(async (id) => {
    const result = await api.deleteTunnel(id);
    if (!result.ok) throw new Error(result.error);
    await refresh();
  }, [refresh]);

  const start = useCallback(async (tunnel) => {
    setTunnels((prev) => prev.map((t) => t.cfTunnelId === tunnel.cfTunnelId ? { ...t, status: 'starting' } : t));
    const result = await api.startTunnel(tunnel);
    if (result?.ok === false) throw new Error(result.error);
    await refresh();
  }, [refresh]);

  const stop = useCallback(async (id) => {
    await api.stopTunnel(id);
    await refresh();
  }, [refresh]);

  const restart = useCallback(async (tunnel) => {
    setTunnels((prev) => prev.map((t) => t.cfTunnelId === tunnel.cfTunnelId ? { ...t, status: 'starting' } : t));
    await api.stopTunnel(tunnel.cfTunnelId);
    await new Promise((r) => setTimeout(r, 800));
    const result = await api.startTunnel(tunnel);
    if (result?.ok === false) throw new Error(result.error);
    await refresh();
  }, [refresh]);

  return { tunnels, loading, refresh, remove, start, stop, restart };
}
