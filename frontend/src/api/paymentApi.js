import axiosClient from '../services/axiosClient';

export const paymentApi = {
  getStatus: () => axiosClient.get('/payments/status'),
  createRazorpayOrder: (data) => axiosClient.post('/payments/razorpay/create-order', data),
  createOrder: (data) => axiosClient.post('/create-order', data),
  verifyRazorpayPayment: (data) => axiosClient.post('/payments/razorpay/verify', data),
  verifyPayment: (data) => axiosClient.post('/verify-payment', data),
};

export default paymentApi;
