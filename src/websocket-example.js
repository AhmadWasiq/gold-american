/**
 * Alternative WebSocket-based implementation
 * This is a direct WebSocket implementation if you prefer not to use the Agents SDK
 * 
 * To use this instead, run: node src/websocket-example.js
 */

import WebSocket from "ws";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error("Error: OPENAI_API_KEY environment variable is not set.");
  process.exit(1);
}

const model = "gpt-realtime-mini-2025-12-15";
const url = `wss://api.openai.com/v1/realtime?model=${model}`;

console.log(`Connecting to OpenAI Realtime API...`);
console.log(`Model: ${model}\n`);

const ws = new WebSocket(url, {
  headers: {
    Authorization: `Bearer ${apiKey}`,
  },
});

ws.on("open", function open() {
  console.log("✓ Connected to OpenAI Realtime API\n");

  // Initialize the session
  ws.send(
    JSON.stringify({
      type: "session.update",
      session: {
        type: "realtime",
        model: model,
        instructions: `You are a helpful and professional call answering assistant. 
Your role is to:
- Answer incoming calls in a friendly and professional manner
- Greet callers warmly and ask how you can help them
- Listen carefully to what the caller needs
- Provide helpful responses and information
- If you don't know something, politely let the caller know and offer to help in other ways
- Keep responses concise and natural for phone conversations
- Use a warm, conversational tone that's appropriate for phone calls

Remember to:
- Speak clearly and at a moderate pace
- Confirm important information by repeating it back
- Be patient and understanding
- End calls politely when appropriate`,
        audio: {
          output: {
            voice: "alloy", // You can change this to other available voices
          },
        },
      },
    })
  );

  console.log("Voice agent is ready to answer calls.\n");
  console.log("Note: This is a WebSocket connection. To handle actual phone calls,");
  console.log("you'll need to bridge audio streams from your phone system.\n");
});

ws.on("message", function message(data) {
  try {
    const event = JSON.parse(data.toString());

    switch (event.type) {
      case "session.created":
        console.log("Session created:", event.session_id);
        break;

      case "session.updated":
        console.log("Session updated");
        break;

      case "response.output_text.delta":
        // Log text as it's generated
        process.stdout.write(event.delta);
        break;

      case "response.output_text.done":
        console.log("\n[Response complete]");
        break;

      case "conversation.item.added":
        console.log(`[Conversation item added: ${event.item.type}]`);
        break;

      case "error":
        console.error("Error from API:", event.error);
        break;

      default:
        // Uncomment to see all events
        // console.log("Event:", event.type);
        break;
    }
  } catch (error) {
    console.error("Error parsing message:", error);
  }
});

ws.on("error", function error(err) {
  console.error("WebSocket error:", err);
});

ws.on("close", function close() {
  console.log("\nConnection closed");
});

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down...");
  ws.close();
  process.exit(0);
});


