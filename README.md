# WhatsApp Inventory Chatbot with AI Semantic Search

This is a complete, production-ready WhatsApp Chatbot that acts as an intelligent assistant for searching an inventory catalog of **500 items**. It allows customers to query inventory naturally using **Semantic Search with Vector Embeddings** (using Google Gemini's `text-embedding-004` model) rather than exact word matching.

It supports both official **Meta WhatsApp Cloud API** webhooks and the **Twilio WhatsApp API** gateway out-of-the-box.

---

## Key Features
- **500-Item Inventory Database**: Mongoose schemas built for high-performance retrieval and vector integration.
- **AI Semantic Search**: Generates embedding vectors dynamically for search terms and matches them against the catalog.
- **Dual Vector Search Modes**:
  - *Local Fallback*: Performs fast in-memory cosine-similarity calculation (great for small-to-medium datasets <10,000 items, requiring zero configuration).
  - *MongoDB Atlas Vector Search*: Leverages native cloud vector indexes for enterprise scalability.
- **Dual Webhooks**:
  - `POST /webhook/meta` (with Meta verification handshake).
  - `POST /webhook/twilio` (parsing URL-encoded requests and returning quick XML TwiML responses).
- **Control Rate Limiting**: The seeding script batches requests to respect Gemini's free-tier rate limits.

---

## Architecture & Project Structure

```text
whatsapp-chatbot/
├── src/
│   ├── config/
│   │   └── database.ts        # Database connection helper
│   ├── controllers/
│   │   └── webhookController.ts # Event handlers for Meta & Twilio webhooks
│   ├── models/
│   │   └── item.ts            # Mongoose schema and types for inventory items
│   ├── routes/
│   │   └── webhookRoutes.ts   # Express router for webhooks
│   ├── services/
│   │   ├── geminiService.ts   # Google Gemini API connector for embeddings
│   │   └── searchService.ts   # Semantic similarity and response formatting
│   ├── scripts/
│   │   ├── seed.ts            # Programmatic catalog seeder (500 items)
│   │   └── testSearch.ts      # Command-line testing utility
│   ├── app.ts                 # Express middleware configuration
│   └── index.ts               # Server entry point
├── .env.example               # Config template
├── package.json               # Scripts & dependencies
└── tsconfig.json              # TypeScript compilation rules
```

---

## 🛠️ Installation & Setup

### Prerequisites
1. **Node.js**: v18 or later.
2. **MongoDB**: Local MongoDB instance or a MongoDB Atlas Cloud database.
3. **Google Gemini API Key**: Visit [Google AI Studio](https://aistudio.google.com/) to get a free API key.
4. **WhatsApp Gateway**:
   - **Meta Developer Account**: Register at [Meta for Developers](https://developers.facebook.com/) and create a WhatsApp Business app.
   - *OR* **Twilio Account**: Get credentials and configure the Twilio WhatsApp Sandbox.

### Installation
1. Clone the repository and navigate into it:
   ```bash
   npm install
   ```

2. Create a `.env` file based on the example:
   ```bash
   copy .env.example .env
   ```

3. Fill in your API keys in `.env`:
   - Set `GEMINI_API_KEY` with your Google key.
   - Set `MONGODB_URI` to your Mongo URL.
   - Choose your `VECTOR_SEARCH_MODE` (`local` is highly recommended for immediate out-of-the-box local testing).

---

## 📊 Database Seeding
To populate the database with exactly 500 catalog items (including generating their vector embeddings via Gemini), run:
```bash
npm run seed
```
*Note: Seeding processes items in chunks with short delays to prevent rate limits.*

---

## 🔍 Local Semantic Search Testing
To verify the search engine is functioning correctly before wiring it to WhatsApp, run the CLI search utility:
```bash
npm run test-search "Find some noise canceling earbuds"
```
Or search for other terms, such as:
- `"looking for eco-friendly mugs or bottles"`
- `"comfort pillow for sleeping"`
- `"organic tea from japan"`

---

## 🚀 Running the Webhook Server

To boot the Express application in development mode with auto-reload:
```bash
npm run dev
```
The server will start on `http://localhost:3000`.

---

## 🚇 Setting up Webhook Tunnels (ngrok)
WhatsApp gateways require secure (`https`) public webhooks. To tunnel your local server:

1. Install `ngrok` (if not already installed):
   ```bash
   npm install -g ngrok
   ```

2. Open a tunnel on port 3000:
   ```bash
   ngrok http 3000
   ```

3. Copy the forwarding HTTPS URL provided by ngrok (e.g. `https://1234-abcd.ngrok-free.app`).

### Webhook Endpoints
Use your ngrok URL to configure your WhatsApp account webhooks:

#### A. If using official Meta WhatsApp Cloud API:
- **Callback URL**: `https://YOUR_NGROK_SUBDOMAIN.ngrok-free.app/webhook/meta`
- **Verify Token**: Must match the `META_VERIFY_TOKEN` configured in your `.env` file (e.g., `my_secure_verify_token`).
- **Webhooks Fields**: Select/Subscribe to `messages`.

#### B. If using Twilio WhatsApp Sandbox:
- Go to Console > Messaging > Try it Out > Send a WhatsApp Message > Sandbox settings.
- Under **When a message comes in**, paste your webhook endpoint:
  `https://YOUR_NGROK_SUBDOMAIN.ngrok-free.app/webhook/twilio`
- Select **HTTP POST** method and save.

---

## 🔗 Creating Atlas Vector Search Index (Optional)
If you switch `VECTOR_SEARCH_MODE` to `atlas` in `.env`, create a Search Index in your MongoDB Atlas cluster:

1. Go to your Atlas Database cluster.
2. Select **Search** > **Create Search Index** > **JSON Editor**.
3. Target the `items` collection and paste the following config:
   ```json
   {
     "fields": [
       {
         "type": "vector",
         "path": "embedding",
         "numDimensions": 1536,
         "similarity": "cosine"
       }
     ]
   }
   ```
4. Name the index `vector_index` (or configure a different name via `ATLAS_VECTOR_INDEX_NAME` in `.env`).

---

## 🏗️ Production Build
To compile the TypeScript project into JavaScript for production:
```bash
npm run build
npm start
```
This builds and launches the application from the `dist/` folder.
