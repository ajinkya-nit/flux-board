import dotenv from 'dotenv';
import http from 'http';
import connectDB from './db/index.js';
import app from './app.js';
import { setupSocketIO } from './utils/socket.js';

dotenv.config({ path: '../.env' });


const server = http.createServer(app); //* Create HTTP server for Socket.io
const port = process.env.PORT || 5000;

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
server.listen(port, () => {
  console.log("━".repeat(50));
  console.log("✅ Clerk Middleware Loaded");
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`🔌 Socket.io running on ws://localhost:${port}`);
  console.log("━".repeat(50));
});

