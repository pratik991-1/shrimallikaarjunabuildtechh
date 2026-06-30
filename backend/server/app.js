import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';
import orderRoutes from './routes/orders.js';
import userRoutes from './routes/users.js';
import cartRoutes from './routes/cart.js';
import wishlistRoutes from './routes/wishlist.js';
import settingsRoutes from './routes/settings.js';
import dashboardRoutes from './routes/dashboard.js';
import paymentRoutes, {
  createRazorpayOrderHandler,
  verifyRazorpayPaymentHandler,
} from './routes/payments.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { API_SERVICE_NAME } from './constants/brand.js';

const app = express();

const LOCAL_DEV_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];

const PRODUCTION_ORIGINS = [
  'https://www.shrimallikaarjunabuildtech.in',
  'https://shrimallikaarjunabuildtech.in',
  'https://karma-web-frontend.vercel.app',
];

function getAllowedOrigins() {
  const fromEnv = [
    process.env.FRONTEND_URL,
    process.env.ALLOWED_ORIGINS,
  ]
    .filter(Boolean)
    .flatMap((value) => value.split(','))
    .map((origin) => origin.trim())
    .filter(Boolean);

  const merged = [...new Set([...fromEnv, ...PRODUCTION_ORIGINS, ...LOCAL_DEV_ORIGINS])];
  return merged;
}

const allowedOrigins = getAllowedOrigins();

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({
  verify: (req, _res, buf) => {
    if (req.originalUrl?.includes('/payments/razorpay/webhook')) {
      req.rawBody = buf;
    }
  },
}));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: API_SERVICE_NAME });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/payments', paymentRoutes);

// Razorpay Standard Checkout aliases (same handlers as /api/payments/razorpay/*)
app.post('/api/create-order', authenticate, createRazorpayOrderHandler);
app.post('/api/verify-payment', authenticate, verifyRazorpayPaymentHandler);

app.use(errorHandler);

export default app;
