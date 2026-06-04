import { useState, useEffect } from 'react';
import api from '../api';

/**
 * useStockAlerts — Fetches low stock and expiry alert counts
 *
 * Used by Navbar badge counters and Dashboard alert banners.
 */
export default function useStockAlerts() {
  const [alerts, setAlerts] = useState({ lowStock: 0, expiry: 0, loading: true });

  const fetchAlerts = async () => {
    try {
      const [lowStockRes, expiryRes] = await Promise.all([
        api.get('/drugs/low-stock'),
        api.get('/drugs/expiring'),
      ]);
      setAlerts({
        lowStock: lowStockRes.data?.drugs?.length || 0,
        expiry: expiryRes.data?.drugs?.length || 0,
        loading: false,
      });
    } catch {
      setAlerts({ lowStock: 0, expiry: 0, loading: false });
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000); // refresh every 5 min
    return () => clearInterval(interval);
  }, []);

  return { ...alerts, refetch: fetchAlerts };
}
