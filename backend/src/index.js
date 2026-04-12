import http from 'http';
import connectDB from './db/index.js';
import app from './app.js';
import { setupSocketIO } from './utils/socket.js';
import './utils/cloudinary.js'; // Initialize Cloudinary with env vars

// Validate Cloudinary configuration
const validateCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.warn('⚠️  Cloudinary credentials not fully configured. Thumbnail uploads may fail.');
    console.warn('Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env');
  } else {
    console.log('✅ Cloudinary configured');
  }
};

const server = http.createServer(app); //* Create HTTP server for Socket.io
const port = process.env.PORT || 5000;
const host = process.env.HOST || '0.0.0.0';
const publicBaseUrl = (process.env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/$/, '');
const socketBaseUrl = publicBaseUrl.replace(/^http/i, 'ws');

//* Validate Cloudinary configuration
validateCloudinary();

//* CONNECT TO DATABASE
connectDB()
  .then(() => {
    console.log("MongoDB Connected ✅");
  })
  .catch((error) => {
    console.error("Failed to connect to the database", error);
    process.exit(1);
  });


//* SETUP SOCKET.IO (Real-Time)
setupSocketIO(server);


//* START SERVER
server.listen(port, host, () => {
  console.log("━".repeat(50));
  console.log("✅ Clerk Middleware Loaded");
  console.log(`🚀 Server running on ${publicBaseUrl}`);
  console.log(`🔌 Socket.io running on ${socketBaseUrl}`);
  console.log("━".repeat(50));
});
