import Razorpay from 'razorpay';
import crypto from 'crypto';

let client = null;

function cleanEnv(value) {
  return value ? String(value).trim().replace(/\r/g, '') : '';
}

export function getRazorpayKeyId() {
  return cleanEnv(process.env.RAZORPAY_KEY_ID);
}

export function getRazorpayKeySecret() {
  return cleanEnv(process.env.RAZORPAY_KEY_SECRET);
}

export function isRazorpayConfigured() {
  return Boolean(getRazorpayKeyId() && getRazorpayKeySecret());
}

export function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    return null;
  }

  if (!client) {
    client = new Razorpay({
      key_id: getRazorpayKeyId(),
      key_secret: getRazorpayKeySecret(),
    });
  }

  return client;
}

export function formatRazorpayError(err) {
  const description = err?.error?.description || err?.message;
  if (description) {
    const error = new Error(description);
    const isAuthFailure = /authentication failed/i.test(description);
    error.status = isAuthFailure ? 401 : (err?.statusCode && err.statusCode < 500 ? err.statusCode : 500);
    return error;
  }
  const error = new Error('Payment gateway request failed');
  error.status = 500;
  return error;
}

export async function createRazorpayOrder({ amountPaise, receipt, notes = {} }) {
  const razorpay = getRazorpayClient();
  if (!razorpay) {
    const error = new Error('Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend .env');
    error.status = 503;
    throw error;
  }

  try {
    return await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: String(receipt).slice(0, 40),
      notes,
    });
  } catch (err) {
    throw formatRazorpayError(err);
  }
}

export function verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!isRazorpayConfigured()) {
    return false;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', getRazorpayKeySecret())
    .update(body)
    .digest('hex');

  return expected === razorpaySignature;
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  return expected === signature;
}
