import React, { useEffect, useLayoutEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, Truck, CreditCard, User, Mail, Phone, Package,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import useAuth from '../hooks/useAuth';
import { useCheckout } from '../hooks/useCheckout';
import SafeProductImage from '../components/ProductImage/SafeProductImage';
import { formatPrice } from '../utils/formatPrice';
import { APP_NAME } from '../constants/brand';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, cartTotal, loading } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { closeCart } = useUI();
  const { confirmAndPay, checkoutDisabled, checkoutButtonText, checkoutPhase } = useCheckout();

  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useLayoutEffect(() => {
    closeCart();
  }, [closeCart]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }
    if (!loading && cartItems.length === 0) {
      navigate('/cart', { replace: true });
    }
  }, [isAuthenticated, loading, cartItems.length, navigate]);

  if (!isAuthenticated || (!loading && cartItems.length === 0)) {
    return null;
  }

  return (
    <div className="w-full bg-[#F8F9FA] min-h-screen font-sans pb-20">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 hover:text-[#E31E24] transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to cart
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-neutral-900">
            Checkout
          </h1>
          <p className="text-neutral-500 text-sm mt-1">
            Review your order, then confirm to pay securely with Razorpay.
          </p>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-2 sm:gap-4 mb-8 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
          <span className="flex items-center gap-2 text-[#E31E24]">
            <span className="w-6 h-6 rounded-full bg-[#E31E24] text-white flex items-center justify-center text-[10px]">1</span>
            Review
          </span>
          <span className="flex-1 h-px bg-neutral-200 max-w-[60px]" />
          <span className={`flex items-center gap-2 ${checkoutPhase !== 'idle' ? 'text-[#E31E24]' : 'text-neutral-400'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${checkoutPhase !== 'idle' ? 'bg-[#E31E24] text-white' : 'bg-neutral-200 text-neutral-500'}`}>2</span>
            Payment
          </span>
          <span className="flex-1 h-px bg-neutral-200 max-w-[60px]" />
          <span className="flex items-center gap-2 text-neutral-400">
            <span className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-500 flex items-center justify-center text-[10px]">3</span>
            Done
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Order items */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
                <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#E31E24]" />
                  Order Items ({itemCount})
                </h2>
              </div>

              <div className="divide-y divide-neutral-50">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex gap-4 p-5">
                    <div className="w-20 h-20 rounded-xl overflow-hidden border border-neutral-100 bg-neutral-50 shrink-0">
                      <SafeProductImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.id}`}
                        className="text-sm font-bold text-neutral-800 hover:text-[#E31E24] line-clamp-2 transition-colors"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mt-0.5 capitalize">
                        {item.category} Protection
                      </p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-xs text-neutral-500">
                          Qty: <span className="font-bold text-neutral-800">{item.quantity}</span>
                          <span className="mx-2 text-neutral-300">|</span>
                          ₹{formatPrice(item.price)} each
                        </span>
                        <span className="text-sm font-black text-[#E31E24] font-display">
                          ₹{formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer details */}
            <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm p-5">
              <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 flex items-center gap-2 mb-4">
                <User className="w-4 h-4 text-[#E31E24]" />
                Customer Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                  <User className="w-4 h-4 text-neutral-400 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Name</p>
                    <p className="font-semibold text-neutral-800">{user?.name || '—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                  <Mail className="w-4 h-4 text-neutral-400 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Email</p>
                    <p className="font-semibold text-neutral-800 truncate">{user?.email || '—'}</p>
                  </div>
                </div>
                {user?.phone && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-100 sm:col-span-2">
                    <Phone className="w-4 h-4 text-neutral-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Phone</p>
                      <p className="font-semibold text-neutral-800">{user.phone}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary sidebar */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm p-6 sticky top-28">
              <h2 className="text-sm font-black uppercase tracking-wider text-neutral-800 mb-5 pb-3 border-b border-neutral-100">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm mb-6">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal ({itemCount} items)</span>
                  <span className="font-semibold text-neutral-800">₹{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    Shipping
                  </span>
                  <span className="font-bold text-emerald-600 uppercase text-xs">Free</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Tax</span>
                  <span className="text-neutral-500 text-xs">Included</span>
                </div>
                <div className="flex justify-between pt-4 border-t border-neutral-200">
                  <span className="font-black text-neutral-900 uppercase text-xs tracking-wider">Total</span>
                  <span className="text-xl font-black text-[#E31E24] font-display">₹{formatPrice(cartTotal)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100 mb-5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Secure payment powered by Razorpay. Your card and UPI details are encrypted and never stored on our servers.
                </p>
              </div>

              <button
                type="button"
                onClick={confirmAndPay}
                disabled={checkoutDisabled || loading}
                className="w-full bg-[#E31E24] hover:bg-red-700 disabled:opacity-60 text-white py-4 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-red-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                {checkoutButtonText}
              </button>

              <p className="text-center text-[10px] text-neutral-400 mt-4 leading-relaxed">
                By confirming, you agree to {APP_NAME}&apos;s terms. You will be redirected to Razorpay to complete payment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
