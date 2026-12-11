import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { clerkMiddleware, getAuth } from '@clerk/express';
import ApiError from './utils/ApiError.js';
import { userRoutes, boardRoutes, collaborationRoutes, activityRoutes } from './routes/index.js';

const app = express();

const parseCsvList = (rawValue, fallback = []) => {
  if (!rawValue || typeof rawValue !== 'string') {
    return fallback;
  }

  const values = rawValue
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return values.length > 0 ? values : fallback;
};

const parsePositiveInt = (rawValue, fallback) => {
  const parsedValue = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : fallback;
};

const getAllowedCorsOrigins = () =>
  parseCsvList(process.env.CORS_ORIGINS, ['http://localhost:5173', 'http://localhost:5174']);

const isDevAuthBypassAllowed = () =>
  process.env.NODE_ENV === 'development' && process.env.ALLOW_DEV_AUTH_BYPASS === 'true';

const hasValidDevAuthSecret = (providedSecret = '') => {
  const expectedSecret = (process.env.DEV_AUTH_SHARED_SECRET || '').trim();
  return !expectedSecret || providedSecret === expectedSecret;
};

const jsonBodyLimit = process.env.JSON_BODY_LIMIT || '2mb';
const rateLimitWindowMs = parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const rateLimitMaxRequests = parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 300);

if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

//* MIDDLEWARE SETUP
//* CORS: Allow frontend to communicate with backend
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    callback(null, getAllowedCorsOrigins().includes(origin));
  },
  credentials: true
}));

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(rateLimit({
  windowMs: rateLimitWindowMs,
  max: rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  }
}));

app.use(express.json({ limit: jsonBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: jsonBodyLimit }));

//* Clerk authentication middleware - validates tokens from frontend
app.use(clerkMiddleware());


//* HEALTH CHECK ENDPOINT
//* Simple endpoint to verify server is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running ✅' });
});

//* ROOT ENDPOINT
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Flux Board API 🚀' });
  res.json({ message: 'Welcome to Flux Board API' });
});

const authOrDevBypass = (req, res, next) => {
  const bypassEnabled = isDevAuthBypassAllowed();
  const devClerkId = req.header('x-dev-clerk-id');
  const devAuthSecret = req.header('x-dev-auth-secret') || '';

  if (bypassEnabled && devClerkId && hasValidDevAuthSecret(devAuthSecret)) {
    req.auth = {
      ...(req.auth || {}),
      userId: devClerkId,
      sessionClaims: {
        email: req.header('x-dev-email') || '',
        name: req.header('x-dev-name') || '',
        picture: req.header('x-dev-avatar') || ''
      }
    };
    return next();
  }

  const auth = getAuth(req);
  if (!auth?.userId) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: missing Clerk token'
    });
  }

  return next();
};

//* ROUTES
app.use('/api/users', authOrDevBypass, userRoutes);
app.use('/api/boards', authOrDevBypass, boardRoutes);
app.use('/api/collaboration', authOrDevBypass, collaborationRoutes);
app.use('/api/activity', authOrDevBypass, activityRoutes);


//* ERROR HANDLING
//* Catch all unmatched routes
app.use((req, res, next) => {
  const error = new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`);
  next(error);
});

//* Global error handler
app.use((err, req, res, next) => {
  let error = err;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || error.status || 500;
    const message = isProduction && statusCode >= 500
      ? 'Internal server error'
      : (error.message || 'Internal server error');
    error = new ApiError(statusCode, message);
  }

  if (isProduction) {
    console.error('Error:', {
      statusCode: error.statusCode,
      message: error.message,
      method: req.method,
      path: req.originalUrl
    });
  } else {
    console.error('Error:', error);
  }

  res.status(error.statusCode).json({
    success: error.success,
    message: error.message,
    ...(error.errors?.length ? { errors: error.errors } : {}),
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

export default app;
