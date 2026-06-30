import { useState, useEffect, useCallback } from 'react';
import { orderApi } from '../api/orderApi';
import { usePolling } from './usePolling';

const POLL_INTERVAL_MS = 15000;

export function useAdminOrders(options = {}) {
  const { poll = true } = options;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);

  const getOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const response = await orderApi.getAdminAll();
      setOrders(Array.isArray(response) ? response : []);
      setLastSynced(new Date().toISOString());
    } catch (err) {
      console.warn('Failed to load admin orders.', err);
      setError('Failed to load orders');
      if (!silent) setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const updateOrderStatus = async (id, status) => {
    try {
      const updated = await orderApi.updateAdmin(id, { status });
      setOrders((prev) => prev.map((order) => (order.id === id ? updated : order)));
      return updated;
    } catch (err) {
      console.error('Failed to update order status.', err);
      throw err;
    }
  };

  useEffect(() => {
    getOrders();
  }, [getOrders]);

  usePolling(() => getOrders(true), POLL_INTERVAL_MS, poll && !loading);

  return {
    orders,
    loading,
    refreshing,
    error,
    lastSynced,
    getOrders,
    updateOrderStatus,
  };
}

export default useAdminOrders;
