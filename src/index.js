import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";
import dotenv from "dotenv";
import { SYSTEM_PROMPT } from "../systemPrompt.js";

// Build check trigger
// Load environment variables
dotenv.config();

// Validate API key
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error("Error: OPENAI_API_KEY environment variable is not set.");
  console.error("Please create a .env file with your OpenAI API key:");
  console.error("OPENAI_API_KEY=your-api-key-here");
  process.exit(1);
}

// Create the voice agent
const agent = new RealtimeAgent({
  name: "Call Answerer",
  instructions: SYSTEM_PROMPT,
});

// Create a session with the agent
const session = new RealtimeSession(agent);

// Handle session events
session.on("connection_state", (state) => {
  console.log(`Connection state: ${state}`);
});

session.on("error", (error) => {
  console.error("Session error:", error);
});

session.on("conversation.item.added", (item) => {
  console.log("Conversation item added:", item.type);
});

session.on("response.output_text.delta", (delta) => {
  // Optional: log text responses as they come in
  process.stdout.write(delta);
});

session.on("response.output_text.done", () => {
  console.log("\n[Response complete]");
});

// Connect to the Realtime API
console.log("Initializing voice agent...");
console.log("Model: gpt-realtime-mini-2025-12-15");
console.log("Connecting to OpenAI Realtime API...\n");

session
  .connect({
    apiKey: apiKey,
    model: "gpt-realtime-mini-2025-12-15",
  })
  .then(() => {
    console.log("✓ Connected successfully!");
    console.log("Voice agent is ready to answer calls.\n");
    console.log("The agent will use WebSocket connection for server-side operation.");
    console.log("To integrate with a phone system, you'll need to bridge the audio streams.\n");
  })
  .catch((error) => {
    console.error("Failed to connect:", error);
    process.exit(1);
  });

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\nShutting down...");
  try {
    await session.disconnect();
    console.log("Disconnected successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
});

