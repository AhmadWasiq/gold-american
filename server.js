import express from "express";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { SYSTEM_PROMPT } from "./systemPrompt.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(join(__dirname, "public")));

// Serve ring audio (kept at repo root)
app.get("/internal_ring.mp3", (req, res) => {
  res.sendFile(join(__dirname, "internal_ring.mp3"));
});

// Validate API key
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error("Error: OPENAI_API_KEY environment variable is not set.");
  console.error("Please create a .env file with your OpenAI API key:");
  console.error("OPENAI_API_KEY=your-api-key-here");
  process.exit(1);
}

// Endpoint to generate ephemeral client secret for browser
app.post("/api/client-secret", async (req, res) => {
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
            voice: "alloy", // You can change this to other available voices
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
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    res.json({ clientSecret: data.value });
  } catch (error) {
    console.error("Error generating client secret:", error);
    res.status(500).json({ error: error.message });
  }
});

// Secure WooCommerce Products Endpoint
app.get("/api/products", async (req, res) => {
  try {
    const siteUrl = process.env.WOOCOMMERCE_SITE_URL;
    const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
    const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

    // Check if credentials exist
    if (!siteUrl || !consumerKey || !consumerSecret) {
      return res.status(500).json({ error: "Server misconfiguration: Missing WooCommerce credentials" });
    }

    // Pagination and filtering parameters
    const page = req.query.page || 1;
    const perPage = Math.min(req.query.per_page || 20, 100); // Default 20, max 100
    const search = req.query.search || "";
    const priceMin = req.query.price_min || "";
    const priceMax = req.query.price_max || "";

    // Construct API URL
    let apiUrl = `${siteUrl}/wp-json/wc/v3/products?page=${page}&per_page=${perPage}&status=publish`;

    // Append search query if it exists
    if (search) {
      apiUrl += `&search=${encodeURIComponent(search)}`;
    }

    // Append price filters if provided
    if (priceMin) {
      apiUrl += `&min_price=${encodeURIComponent(priceMin)}`;
    }
    if (priceMax) {
      apiUrl += `&max_price=${encodeURIComponent(priceMax)}`;
    }

    // Create Secure Basic Auth Header
    const authHeader = `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}`;

    console.log("Fetching from:", apiUrl); // DEBUG

    const response = await fetch(apiUrl, {
      headers: {
        "Authorization": authHeader,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`WooCommerce API Error: ${response.statusText}`);
    }

    const products = await response.json();
    const totalProducts = response.headers.get('X-WP-Total') || products.length;
    const totalPages = response.headers.get('X-WP-TotalPages') || 1;

    // Sanitize Response: Only return necessary fields
    const sanitizedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      price: product.price,
      regular_price: product.regular_price,
      sale_price: product.sale_price,
      images: Array.isArray(product.images)
        ? product.images.map(img => ({
          src: `/api/image-proxy?url=${encodeURIComponent(img.src)}`,
          alt: img.alt || product.name
        }))
        : [],
      stock_status: product.stock_status,
      slug: product.slug,
      categories: product.categories.map(cat => ({ id: cat.id, name: cat.name }))
    }));

    res.json({
      products: sanitizedProducts,
      pagination: {
        current_page: parseInt(page),
        per_page: parseInt(perPage),
        total_products: parseInt(totalProducts),
        total_pages: parseInt(totalPages)
      }
    });

  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Product Details Endpoint - Get single product by ID
app.get("/api/product-details/:id", async (req, res) => {
  try {
    const siteUrl = process.env.WOOCOMMERCE_SITE_URL;
    const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
    const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

    if (!siteUrl || !consumerKey || !consumerSecret) {
      return res.status(500).json({ error: "Server misconfiguration: Missing WooCommerce credentials" });
    }

    const productId = req.params.id;
    const apiUrl = `${siteUrl}/wp-json/wc/v3/products/${productId}`;
    const authHeader = `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}`;

    console.log("Fetching product details from:", apiUrl);

    const response = await fetch(apiUrl, {
      headers: {
        "Authorization": authHeader,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      if (response.status === 404) {
        return res.status(404).json({ error: "Product not found" });
      }
      throw new Error(`WooCommerce API Error: ${response.statusText}`);
    }

    const product = await response.json();

    // Return detailed product information
    const detailedProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      short_description: product.short_description || "",
      price: product.price,
      regular_price: product.regular_price,
      sale_price: product.sale_price,
      on_sale: product.on_sale,
      stock_status: product.stock_status,
      stock_quantity: product.stock_quantity,
      images: Array.isArray(product.images)
        ? product.images.map(img => ({
          id: img.id,
          src: `/api/image-proxy?url=${encodeURIComponent(img.src)}`,
          alt: img.alt || product.name
        }))
        : [],
      categories: product.categories.map(cat => ({ id: cat.id, name: cat.name, slug: cat.slug })),
      tags: product.tags ? product.tags.map(tag => ({ id: tag.id, name: tag.name })) : [],
      attributes: product.attributes || [],
      variations: product.variations || [],
      permalink: product.permalink,
      sku: product.sku || ""
    };

    res.json(detailedProduct);

  } catch (error) {
    console.error("Error fetching product details:", error);
    res.status(500).json({ error: "Failed to fetch product details" });
  }
});

// Image Proxy to bypass hotlink protection
app.get("/api/image-proxy", async (req, res) => {
  try {
    const imageUrl = req.query.url;
    if (!imageUrl) {
      return res.status(400).send("Missing URL");
    }

    // console.log("Proxying image:", imageUrl); // Debugging

    const response = await fetch(imageUrl, {
      headers: {
        // Mimic a direct browser request
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        "Referer": process.env.WOOCOMMERCE_SITE_URL || "", // Set referer to the site itself
        "Sec-Fetch-Dest": "image",
        "Sec-Fetch-Mode": "no-cors",
        "Sec-Fetch-Site": "same-origin"
      }
    });

    if (!response.ok) {
      console.error(`Proxy failed for ${imageUrl}: ${response.status} ${response.statusText}`);
      // If referer spoofing failed, try with NO referer
      const fallbackResponse = await fetch(imageUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Referrer-Policy": "no-referrer"
        }
      });

      if (fallbackResponse.ok) {
        const contentType = fallbackResponse.headers.get("content-type");
        if (contentType) res.setHeader("Content-Type", contentType);
        const arrayBuffer = await fallbackResponse.arrayBuffer();
        return res.send(Buffer.from(arrayBuffer));
      }

      return res.status(response.status).send(`Failed to fetch image: ${response.statusText}`);
    }

    // Forward content type
    const contentType = response.headers.get("content-type");
    if (contentType) {
      res.setHeader("Content-Type", contentType);
    }

    // Pipe the image data
    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));

  } catch (error) {
    console.error("Image proxy error:", error);
    res.status(500).send("Failed to proxy image");
  }
});

// Serve the main page
app.get("/", (req, res) => {
  res.sendFile(join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Voice Agent Server running at http://localhost:${PORT}`);
  console.log(`📱 Open your browser and navigate to: http://localhost:${PORT}\n`);
});


