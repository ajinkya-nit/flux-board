import express from 'express';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import ApiError from './utils/ApiError.js';

//* Import route files (uncomment when created)
// import userRoutes from './routes/user.routes.js';
// import boardRoutes from './routes/board.routes.js';
// import collaborationRoutes from './routes/collaboration.routes.js';
// import activityRoutes from './routes/activity.routes.js';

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

//* Mount routes (uncomment when route files are ready)
// app.use('/api/users', userRoutes);
// app.use('/api/boards', boardRoutes);
// app.use('/api/collaboration', collaborationRoutes);
// app.use('/api/activity', activityRoutes);


//ERROR HANDLING
//* Catch all unmatched routes
app.use((req, res, next) => {
    throw new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`);
});

//* Global error handler
app.use((err, req, res, next) => {
  throw new ApiError(err.statusCode || 500, err.message || 'Internal Server Error');
});

export default app;
