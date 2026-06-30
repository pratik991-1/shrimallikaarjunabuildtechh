import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight, Loader } from 'lucide-react';
import { orderApi } from '../api/orderApi';
import { formatPrice } from '../utils/formatPrice';
import { APP_NAME } from '../constants/brand';

function statusColor(status) {
  if (status === 'Delivered' || status === 'Completed') return 'bg-emerald-50 text-emerald-600 border-emerald-100';
  if (status === 'Cancelled') return 'bg-red-50 text-red-600 border-red-100';
  return 'bg-orange-50 text-orange-600 border-orange-100';
}

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (order) return;

    const loadOrder = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await orderApi.getById(orderId);
        setOrder(data);
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load order details.');
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      loadOrder();
    }
  }, [orderId, order]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="flex items-center gap-2 text-neutral-500 text-sm">
          <Loader className="w-5 h-5 animate-spin" />
          Loading your order...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9FA] px-6 text-center">
        <p className="text-red-600 text-sm font-semibold mb-4">{error || 'Order not found.'}</p>
        <Link to="/orders" className="text-xs font-bold uppercase tracking-wider text-[#E31E24] hover:underline">
          View all orders
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F8F9FA] min-h-screen font-sans pb-20">
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Success header */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-9 h-9 text-emerald-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-neutral-900 mb-2">
            Order Confirmed!
          </h1>
          <p className="text-neutral-500 text-sm max-w-md mx-auto">
            Thank you for shopping with {APP_NAME}. Your payment was successful and your order is being processed.
          </p>
        </div>

        {/* Order card */}
        <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm overflow-hidden mb-6">
          <div className="px-6 py-5 bg-neutral-900 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Order Number</p>
                <p className="text-lg font-black tracking-wide">{order.orderNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Placed on</p>
                <p className="text-sm font-semibold">{order.date}</p>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${statusColor(order.status)}`}>
                {order.status}
              </span>
              {order.paymentStatus && (
                <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
                  {order.paymentStatus}
                </span>
              )}
            </div>
            <span className="text-xl font-black text-[#E31E24] font-display">
              ₹{formatPrice(order.total)}
            </span>
          </div>

          <div className="px-6 py-5">
            <h2 className="text-xs font-black uppercase tracking-wider text-neutral-500 mb-4 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Items Ordered
            </h2>
            <div className="space-y-3">
              {order.items?.map((item) => (
                <div key={`${order.id}-${item.id}`} className="flex justify-between items-start gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-800 line-clamp-2">{item.title}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">Qty: {item.quantity}</p>
                  </div>
                  <span className="font-bold text-neutral-800 shrink-0">
                    ₹{formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-100 flex justify-between text-sm font-black">
            <span className="uppercase tracking-wider text-neutral-600 text-xs">Total Paid</span>
            <span className="text-neutral-900 font-display">₹{formatPrice(order.total)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/orders"
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-neutral-200 text-neutral-800 text-xs font-black uppercase tracking-wider hover:border-neutral-400 transition-colors"
          >
            View All Orders
          </Link>
          <Link
            to="/"
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#E31E24] text-white text-xs font-black uppercase tracking-wider hover:bg-red-700 transition-colors shadow-md shadow-red-100"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default OrderConfirmationPage;
