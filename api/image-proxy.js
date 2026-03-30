

export default async function handler(req, res) {
    try {
        const imageUrl = req.query.url;
        if (!imageUrl) {
            return res.status(400).send("Missing URL");
        }

        const response = await fetch(imageUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
                "Referer": process.env.WOOCOMMERCE_SITE_URL || "",
                "Sec-Fetch-Dest": "image",
                "Sec-Fetch-Mode": "no-cors",
                "Sec-Fetch-Site": "same-origin"
            }
        });

        if (!response.ok) {
            // Fallback: Try with no referrer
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

        const contentType = response.headers.get("content-type");
        if (contentType) {
            res.setHeader("Content-Type", contentType);
        }

        const arrayBuffer = await response.arrayBuffer();
        res.send(Buffer.from(arrayBuffer));

    } catch (error) {
        console.error("Image proxy error:", error);
        res.status(500).send("Failed to proxy image");
    }
}
