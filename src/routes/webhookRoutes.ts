import { Router } from 'express';
import {
  verifyMetaWebhook,
  handleMetaWebhook,
  handleTwilioWebhook,
} from '../controllers/webhookController';

const router = Router();

// Meta Webhook Validation (GET) and Message Event Handler (POST)
router.get('/meta', verifyMetaWebhook);
router.post('/meta', handleMetaWebhook);

// Twilio Webhook Event Handler (POST)
router.post('/twilio', handleTwilioWebhook);

export default router;
