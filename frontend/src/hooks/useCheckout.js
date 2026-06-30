import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import useAuth from './useAuth';
import { paymentApi } from '../api/paymentApi';
import { loadRazorpayScript, openRazorpayCheckout } from '../utils/razorpay';
import { APP_NAME } from '../constants/brand';

export function useCheckout() {
  const [checkoutPhase, setCheckoutPhase] = useState('idle');
  const { rawCartItems, clearCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const { closeCart } = useUI();
  const navigate = useNavigate();

  const goToCheckout = useCallback(() => {
    closeCart();

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return { success: false, reason: 'auth' };
    }

    if (rawCartItems.length === 0) {
      return { success: false, reason: 'empty' };
    }

    navigate('/checkout');
    return { success: true };
  }, [isAuthenticated, rawCartItems, navigate, closeCart]);

  const confirmAndPay = useCallback(async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return { success: false, reason: 'auth' };
    }

    if (rawCartItems.length === 0) {
      return { success: false, reason: 'empty' };
    }

    if (checkoutPhase !== 'idle') {
      return { success: false, reason: 'in_progress' };
    }

    setCheckoutPhase('preparing');

    const items = rawCartItems.map((item) => ({
      id: item.productId,
      quantity: item.quantity,
    }));

    try {
      const [orderPayload, scriptLoaded] = await Promise.all([
        paymentApi.createRazorpayOrder({ items }),
        loadRazorpayScript(),
      ]);

      if (!orderPayload?.razorpayOrderId && !orderPayload?.order_id) {
        const msg = orderPayload?.message || 'Payment gateway is not configured yet.';
        alert(msg);
        setCheckoutPhase('idle');
        return { success: false, reason: 'not_configured' };
      }

      if (!scriptLoaded) {
        alert('Failed to load Razorpay checkout. Check your internet connection.');
        setCheckoutPhase('idle');
        return { success: false, reason: 'sdk_error' };
      }

      setCheckoutPhase('paying');

      const result = await openRazorpayCheckout({
        key: orderPayload.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderPayload.amount,
        currency: orderPayload.currency,
        orderId: orderPayload.razorpayOrderId || orderPayload.order_id,
        name: APP_NAME,
        description: `Order ${orderPayload.orderNumber}`,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        onSuccess: async (response) => {
          setCheckoutPhase('verifying');
          try {
            const order = await paymentApi.verifyRazorpayPayment({
              orderId: orderPayload.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            navigate(`/order-confirmation/${order.order?.id || order.id}`, {
              replace: true,
              state: { order: order.order || order },
            });
            return { success: true, order };
          } finally {
            setCheckoutPhase('idle');
          }
        },
        onDismiss: () => setCheckoutPhase('idle'),
      });

      if (result?.dismissed) {
        return { success: false, reason: 'dismissed' };
      }

      return { success: true };
    } catch (err) {
      setCheckoutPhase('idle');
      const message = err?.response?.data?.message || err?.message || 'Checkout failed. Please try again.';
      alert(message);
      return { success: false, reason: 'error' };
    }
  }, [isAuthenticated, rawCartItems, user, navigate, clearCart, checkoutPhase]);

  const checkoutButtonText = {
    preparing: 'Opening payment...',
    paying: 'Complete payment in popup',
    verifying: 'Confirming order...',
    idle: 'Confirm & Pay with Razorpay',
  }[checkoutPhase];

  const checkingOut = checkoutPhase === 'preparing' || checkoutPhase === 'verifying';
  const checkoutDisabled = checkoutPhase !== 'idle';

  return {
    goToCheckout,
    confirmAndPay,
    checkout: goToCheckout,
    checkingOut,
    checkoutDisabled,
    checkoutButtonText,
    checkoutPhase,
  };
}

export default useCheckout;
