import { Request, Response } from 'express';
import axios from 'axios';
import { searchItems, formatSearchResults } from '../services/searchService';
import twilio from 'twilio';

const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || 'my_secure_verify_token';
const META_ACCESS_TOKEN = process.env.META_ACCESS_TOKEN || '';

/**
 * Meta Webhook verification handshake (GET /webhook/meta)
 */
export const verifyMetaWebhook = (req: Request, res: Response): void => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Meta Webhook verified successfully!');
    res.status(200).send(challenge);
  } else {
    console.warn('Meta Webhook verification failed. Tokens do not match.');
    res.sendStatus(403);
  }
};

/**
 * Meta Webhook message handler (POST /webhook/meta)
 */
export const handleMetaWebhook = async (req: Request, res: Response): Promise<void> => {
  const body = req.body;

  // Verify this is a WhatsApp API webhook event
  if (body.object === 'whatsapp_business_account') {
    try {
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      // Process only text messages
      if (message && message.type === 'text') {
        const phone_number_id = value.metadata?.phone_number_id;
        const sender = message.from;
        const messageText = message.text?.body;

        console.log(`Received Meta WhatsApp message from ${sender}: "${messageText}"`);

        // 1. Perform semantic search
        const searchResults = await searchItems(messageText);
        
        // 2. Format search results
        const replyText = formatSearchResults(messageText, searchResults);

        // 3. Send outbound message via Facebook Graph API
        const url = `https://graph.facebook.com/v19.0/${phone_number_id}/messages`;
        
        await axios.post(
          url,
          {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: sender,
            type: 'text',
            text: {
              preview_url: false,
              body: replyText,
            },
          },
          {
            headers: {
              Authorization: `Bearer ${META_ACCESS_TOKEN}`,
              'Content-Type': 'application/json',
            },
          }
        );
        console.log(`Successfully sent Meta WhatsApp reply to ${sender}`);
      }

      res.status(200).send('EVENT_RECEIVED');
    } catch (error: any) {
      console.error('Error handling Meta Webhook:', error.response?.data || error.message);
      res.status(500).send('ERROR_HANDLING_WEBHOOK');
    }
  } else {
    res.sendStatus(404);
  }
};

/**
 * Twilio Webhook message handler (POST /webhook/twilio)
 */
export const handleTwilioWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const { From, Body } = req.body;

    if (!From || !Body) {
      console.warn('Received invalid Twilio Webhook payload. Missing From or Body.');
      res.status(400).send('Missing From or Body');
      return;
    }

    console.log(`Received Twilio WhatsApp message from ${From}: "${Body}"`);

    // 1. Perform semantic search
    const searchResults = await searchItems(Body);

    // 2. Format search results
    const replyText = formatSearchResults(Body, searchResults);

    // 3. Respond using TwiML
    const messagingResponse = new twilio.twiml.MessagingResponse();
    messagingResponse.message(replyText);

    res.writeHead(200, { 'Content-Type': 'text/xml' });
    res.end(messagingResponse.toString());
    
    console.log(`Successfully sent Twilio TwiML reply to ${From}`);
  } catch (error: any) {
    console.error('Error handling Twilio Webhook:', error.message);
    res.status(500).send('ERROR_HANDLING_WEBHOOK');
  }
};
