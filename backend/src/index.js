import dotenv from 'dotenv';
import express from 'express';
import { clerkMiddleware } from '@clerk/express';

// Load environment variables from backend/.env
dotenv.config({ path: '../.env' });

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json()); //*“Whenever a request comes in with JSON data, automatically parse it and make it available in req.body”
app.use(clerkMiddleware()); //*“Integrate Clerk's authentication middleware to handle user authentication and session management”*

app.listen(port, () => {
    console.log("Clerk Middleware Loaded ✅");
    console.log(`Server is running on port ${port}`);
});