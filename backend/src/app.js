import express from 'express';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import ApiError from './utils/ApiError.js';
import { userRoutes, boardRoutes, collaborationRoutes, activityRoutes } from './routes/index.js';

const app = express();


//* MIDDLEWARE SETUP
//* CORS: Allow frontend to communicate with backend
app.use(cors({ origin: 'http://localhost:5173' }));

app.use(express.json());

//* Clerk authentication middleware - validates tokens from frontend
app.use(clerkMiddleware());


//* HEALTH CHECK ENDPOINT
//* Simple endpoint to verify server is running
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running ✅' });
});

//* ROUTES
app.use('/api/users', userRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/activity', activityRoutes);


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
