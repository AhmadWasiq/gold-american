
export default async function handler(req, res) {
    try {
        const siteUrl = process.env.WOOCOMMERCE_SITE_URL;
        const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
        const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

        if (!siteUrl || !consumerKey || !consumerSecret) {
            return res.status(500).json({ error: "Server misconfiguration: Missing WooCommerce credentials" });
        }

        // Get product ID from query parameter
        const { id } = req.query;

        if (!id) {
            return res.status(400).json({ error: "Product ID is required" });
        }

        const apiUrl = `${siteUrl}/wp-json/wc/v3/products/${id}`;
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

        res.status(200).json(detailedProduct);

    } catch (error) {
        console.error("Error fetching product details:", error);
        res.status(500).json({ error: "Failed to fetch product details" });
    }
}
