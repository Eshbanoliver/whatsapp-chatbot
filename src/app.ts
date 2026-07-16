import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv';
import webhookRoutes from './routes/webhookRoutes';

dotenv.config();

const app: Application = express();

// Middlewares
// 1. JSON body parser for incoming payloads (like Meta Webhook JSON)
app.use(express.json());

// 2. URL-encoded parser for form submissions (like Twilio Webhook URL-encoded data)
app.use(express.urlencoded({ extended: true }));

// Basic Health Check Route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    message: 'WhatsApp Inventory Chatbot is active and ready.',
    environment: process.env.NODE_ENV || 'development',
    vectorMode: process.env.VECTOR_SEARCH_MODE || 'local',
  });
});

// Register Webhook Routes
app.use('/webhook', webhookRoutes);

// 404 Route handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

export default app;
