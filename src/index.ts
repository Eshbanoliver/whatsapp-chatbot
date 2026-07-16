import app from './app';
import { connectDatabase } from './config/database';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // 1. Establish database connection
    await connectDatabase();

    // 2. Start Express Server listener
    app.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(`  WhatsApp Chatbot is running on port ${PORT}`);
      console.log(`  Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`  Local URL: http://localhost:${PORT}`);
      console.log(`==================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
