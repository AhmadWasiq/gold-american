# Gold American - AI Voice Shopping Agent

An AI-powered voice agent for a WooCommerce jewelry store, built with OpenAI's Realtime API (`gpt-realtime-mini-2025-12-15`). Customers can browse products, ask questions, and get details — all through natural voice conversation.

## Features

- Speech-to-speech voice agent using OpenAI Realtime API (WebRTC)
- WooCommerce product browsing with search, filtering, and pagination
- Product detail retrieval via voice commands
- Image proxy to handle hotlink-protected product images
- Deployable to Vercel (static site + serverless functions)

## Prerequisites

- Node.js v18+
- An OpenAI API key with Realtime API access
- A WooCommerce store with REST API credentials

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the example environment file and fill in your own keys:
   ```bash
   cp .env.example .env
   ```

   You will need:
   - `OPENAI_API_KEY` — your OpenAI API key
   - `WOOCOMMERCE_SITE_URL` — your WooCommerce store URL
   - `WOOCOMMERCE_CONSUMER_KEY` — WooCommerce REST API consumer key
   - `WOOCOMMERCE_CONSUMER_SECRET` — WooCommerce REST API consumer secret

   **Do not commit your `.env` file.** It is already in `.gitignore`.

3. Start the server:
   ```bash
   npm start
   ```

4. Open `http://localhost:3000` in your browser.

## Deploy to Vercel

1. Import the repo into Vercel.
2. Add the environment variables listed above in **Settings > Environment Variables**.
3. Deploy.

## Architecture

- `public/` — Static frontend (HTML/CSS/JS, voice agent UI)
- `server.js` — Express server for local development
- `api/` — Vercel serverless functions (`client-secret.js`, `products.js`, `product-details.js`, `image-proxy.js`)
- `systemPrompt.js` — AI agent system prompt and personality

## License

MIT
