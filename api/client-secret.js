import { SYSTEM_PROMPT } from "../systemPrompt.js";


export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
  }

  try {
    const sessionConfig = JSON.stringify({
      session: {
        type: "realtime",
        model: "gpt-realtime-mini-2025-12-15",
        instructions: SYSTEM_PROMPT,
        tools: [
          {
            type: "function",
            name: "show_products",
            description: "Display a grid of jewelry products. Use this when the user asks to see items, browse products, or search for specific jewelry.",
            parameters: {
              type: "object",
              properties: {
                search_query: {
                  type: "string",
                  description: "Search term or keyword to filter products. This searches product names, descriptions, and categories (e.g., 'rings', 'pendant', 'necklace', 'bracelet', 'gold', 'silver')"
                },
                price_min: {
                  type: "number",
                  description: "Minimum price to filter products (in dollars)"
                },
                price_max: {
                  type: "number",
                  description: "Maximum price to filter products (in dollars)"
                },
                page: {
                  type: "number",
                  description: "Page number for pagination (default: 1). Use this to show more products if user asks for 'more' or 'next page'."
                },
                per_page: {
                  type: "number",
                  description: "Number of products to show per page (default: 20, max: 100)"
                }
              },
              required: []
            }
          },
          {
            type: "function",
            name: "get_product_details",
            description: "Get detailed information about a specific product by its ID or slug. Use this when user asks about a specific product's details, specifications, or wants more information.",
            parameters: {
              type: "object",
              properties: {
                product_id: {
                  type: "number",
                  description: "The WooCommerce product ID"
                }
              },
              required: ["product_id"]
            }
          }
        ],
        tool_choice: "auto",
        audio: {
          output: {
            voice: "alloy",
          },
        },
      },
    });

    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: sessionConfig,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({ error: `OpenAI API error: ${errorText}` });
    }

    const data = await response.json();
    res.status(200).json({ clientSecret: data.value });

  } catch (error) {
    console.error("Error generating client secret:", error);
    res.status(500).json({ error: error.message });
  }
}
