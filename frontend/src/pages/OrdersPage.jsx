import React from 'react';
import { CustomerOrdersList } from '../components/orders/CustomerOrdersList';
import { useOrders } from '../hooks/useOrders';

export function OrdersPage() {
  const { orders, loading, error, cancelOrder } = useOrders();

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await cancelOrder(orderId);
    } catch {
      alert('Failed to cancel order.');
    }
  };

  return (
    <div className="w-full bg-white min-h-screen font-sans select-none pb-16">
      <div className="max-w-[900px] mx-auto px-5 py-12">
        <h1 className="text-2xl font-black uppercase tracking-wider text-neutral-800 mb-2">My Orders</h1>
        <p className="text-neutral-400 text-xs mb-8">Track your purchase history and order status.</p>

        <CustomerOrdersList
          orders={orders}
          loading={loading}
          error={error}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}

export default OrdersPage;
