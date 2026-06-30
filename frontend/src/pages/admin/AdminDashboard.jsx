import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ShoppingBag, FolderTree, ClipboardList, Users, ShieldAlert, Loader,
  IndianRupee, Clock, CheckCircle2, RefreshCw, Radio, Wallet,
} from 'lucide-react';
import StatCard from '../../components/admin/StatCard';
import { dashboardApi } from '../../api/dashboardApi';
import { usePolling } from '../../hooks/usePolling';
import { formatINR } from '../../utils/formatCurrency';

const POLL_INTERVAL_MS = 15000;

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);

  const loadStats = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const data = await dashboardApi.getStats();
      setStats(data);
      setLastSynced(data.lastUpdated || new Date().toISOString());
    } catch (error) {
      console.warn('Failed to load dashboard stats', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  usePolling(() => loadStats(true), POLL_INTERVAL_MS, !loading);

  const revenueCards = [
    {
      label: 'Total Collected',
      value: formatINR(stats?.revenue?.total),
      description: `${stats?.payments?.paid?.count ?? 0} paid orders`,
      icon: Wallet,
    },
    {
      label: "Today's Revenue",
      value: formatINR(stats?.revenue?.today),
      description: 'Paid orders collected today',
      icon: IndianRupee,
    },
    {
      label: 'Pending Payments',
      value: formatINR(stats?.payments?.pending?.amount),
      description: `${stats?.payments?.pending?.count ?? 0} awaiting payment`,
      icon: Clock,
    },
    {
      label: 'This Month',
      value: formatINR(stats?.revenue?.thisMonth),
      description: 'Revenue in current month',
      icon: CheckCircle2,
    },
  ];

  const catalogCards = [
    { label: 'Total Products', value: stats?.products ?? '—', description: 'Equipment items in catalog', icon: ShoppingBag },
    { label: 'Total Categories', value: stats?.categories ?? '—', description: 'Active safety divisions', icon: FolderTree },
    { label: 'Total Orders', value: stats?.orders ?? '—', description: 'All customer orders', icon: ClipboardList },
    { label: 'Users', value: stats?.users ?? '—', description: 'Registered customer accounts', icon: Users },
  ];

  const paymentBreakdown = [
    { label: 'Paid', count: stats?.payments?.paid?.count, amount: stats?.payments?.paid?.amount, color: 'text-emerald-400' },
    { label: 'Pending', count: stats?.payments?.pending?.count, amount: stats?.payments?.pending?.amount, color: 'text-amber-400' },
    { label: 'Failed', count: stats?.payments?.failed?.count, amount: stats?.payments?.failed?.amount, color: 'text-red-400' },
    { label: 'Refunded', count: stats?.payments?.refunded?.count, amount: stats?.payments?.refunded?.amount, color: 'text-gray-400' },
  ];

  const fulfillmentBreakdown = [
    { label: 'Pending', value: stats?.ordersByStatus?.pending },
    { label: 'Processing', value: stats?.ordersByStatus?.processing },
    { label: 'Shipped', value: stats?.ordersByStatus?.shipped },
    { label: 'Delivered', value: stats?.ordersByStatus?.delivered },
    { label: 'Cancelled', value: stats?.ordersByStatus?.cancelled },
  ];

  const syncLabel = lastSynced
    ? new Date(lastSynced).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="font-sans space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-wider text-white">Dashboard Overview</h1>
          <p className="text-gray-400 text-xs mt-1">Live revenue, payments, and order data — auto-refreshes every 15s.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
            <Radio className="w-3 h-3 animate-pulse" />
            Live · {syncLabel}
          </span>
          <button
            type="button"
            onClick={() => loadStats(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white bg-[#1f2937] border border-gray-700 px-3 py-1.5 rounded-lg hover:border-brand-red transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-xs py-8">
          <Loader className="w-4 h-4 animate-spin" />
          Loading dashboard stats...
        </div>
      ) : (
        <>
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Revenue & Balance</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {revenueCards.map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <StatCard
                    label={stat.label}
                    value={String(stat.value)}
                    description={stat.description}
                    icon={stat.icon}
                  />
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">Catalog & Users</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {catalogCards.map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <StatCard
                    label={stat.label}
                    value={String(stat.value)}
                    description={stat.description}
                    icon={stat.icon}
                  />
                </motion.div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white mb-4">Payment Breakdown</h3>
              <div className="space-y-3">
                {paymentBreakdown.map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-xs border-b border-gray-800/80 pb-3 last:border-0 last:pb-0">
                    <span className={`font-bold uppercase tracking-wider ${row.color}`}>{row.label}</span>
                    <div className="text-right">
                      <div className="font-extrabold text-white">{formatINR(row.amount)}</div>
                      <div className="text-[10px] text-gray-500">{row.count ?? 0} orders</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white mb-4">Fulfillment Status</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {fulfillmentBreakdown.map((row) => (
                  <div key={row.label} className="bg-[#1f2937]/50 border border-gray-800 rounded-xl p-3 text-center">
                    <div className="text-xl font-extrabold text-white">{row.value ?? 0}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mt-1">{row.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Recent Orders</h3>
              <Link to="/admin/orders" className="text-[10px] font-bold uppercase tracking-wider text-brand-red hover:underline">
                View all
              </Link>
            </div>
            {stats?.recentOrders?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-gray-400">
                  <thead className="text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-800">
                    <tr>
                      <th className="py-2 pr-4">Order</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">Payment</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/80">
                    {stats.recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-3 pr-4 font-mono font-bold text-white">{order.orderNumber}</td>
                        <td className="py-3 pr-4 text-white">{order.customer}</td>
                        <td className="py-3 pr-4 font-bold text-white">{formatINR(order.amount)}</td>
                        <td className="py-3 pr-4">
                          <PaymentBadge status={order.paymentStatus} />
                        </td>
                        <td className="py-3 pr-4 text-gray-300">{order.status}</td>
                        <td className="py-3 font-mono">{order.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 text-xs">No orders yet.</p>
            )}
          </div>
        </>
      )}

      <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4 select-none">
          <ShieldAlert className="w-5 h-5 text-brand-red" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">System Status</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center justify-between bg-[#1f2937]/40 border border-gray-800 rounded-xl px-4 py-3">
            <span className="text-gray-400 font-semibold">Database</span>
            <span className="text-emerald-400 font-bold uppercase tracking-wider">Connected</span>
          </div>
          <div className="flex items-center justify-between bg-[#1f2937]/40 border border-gray-800 rounded-xl px-4 py-3">
            <span className="text-gray-400 font-semibold">Razorpay</span>
            <span className={`font-bold uppercase tracking-wider ${stats?.razorpay?.configured ? 'text-emerald-400' : 'text-amber-400'}`}>
              {stats?.razorpay?.configured
                ? `Active (${stats.razorpay.mode || 'configured'})`
                : 'Not configured'}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function PaymentBadge({ status }) {
  let className = 'bg-gray-800 text-gray-400 border-gray-700';

  if (status === 'Paid') {
    className = 'bg-emerald-950/40 text-emerald-400 border-emerald-500/20';
  } else if (status === 'Payment Pending') {
    className = 'bg-amber-950/40 text-amber-400 border-amber-500/20';
  } else if (status === 'Payment Failed') {
    className = 'bg-red-950/40 text-red-400 border-red-500/20';
  } else if (status === 'Refunded') {
    className = 'bg-gray-800 text-gray-400 border-gray-700';
  }

  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${className}`}>
      {status || '—'}
    </span>
  );
}

export default AdminDashboard;
