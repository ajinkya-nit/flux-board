import express from 'express';
import cors from 'cors';
import { clerkMiddleware, requireAuth } from '@clerk/express';
import ApiError from './utils/ApiError.js';
import { userRoutes, boardRoutes, collaborationRoutes, activityRoutes } from './routes/index.js';

const app = express();


//* MIDDLEWARE SETUP
//* CORS: Allow frontend to communicate with backend
app.use(cors({ 
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true
}));

app.use(express.json());

//* Clerk authentication middleware - validates tokens from frontend
app.use(clerkMiddleware());


//* HEALTH CHECK ENDPOINT
//* Simple endpoint to verify server is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running ✅' });
});

const authOrDevBypass = (req, res, next) => {
  const isDev = process.env.NODE_ENV === 'development';
  const bypassEnabled = process.env.ALLOW_DEV_AUTH_BYPASS === 'true';
  const devClerkId = req.header('x-dev-clerk-id');

  if (isDev && bypassEnabled && devClerkId) {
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

  return requireAuth()(req, res, next);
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

  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || error.status || 500;
    const message = error.message || 'Internal server error';
    error = new ApiError(statusCode, message);
  }

  console.error('Error:', error);

  res.status(error.statusCode).json({
    success: error.success,
    message: error.message,
    errors: error.errors,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

export default app;
