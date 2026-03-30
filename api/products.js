

export default async function handler(req, res) {
    try {
        const siteUrl = process.env.WOOCOMMERCE_SITE_URL;
        const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
        const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

        if (!siteUrl || !consumerKey || !consumerSecret) {
            return res.status(500).json({ error: "Server misconfiguration: Missing WooCommerce credentials" });
        }

        const { page = 1, per_page = 20, search = "", price_min = "", price_max = "" } = req.query;

        // Limit per_page to max 100
        const safePerPage = Math.min(parseInt(per_page) || 20, 100);

        let apiUrl = `${siteUrl}/wp-json/wc/v3/products?page=${page}&per_page=${safePerPage}&status=publish`;

        if (search) {
            apiUrl += `&search=${encodeURIComponent(search)}`;
        }

        if (price_min) {
            apiUrl += `&min_price=${encodeURIComponent(price_min)}`;
        }

        if (price_max) {
            apiUrl += `&max_price=${encodeURIComponent(price_max)}`;
        }

        const authHeader = `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}`;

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

        res.status(200).json({
            products: sanitizedProducts,
            pagination: {
                current_page: parseInt(page),
                per_page: safePerPage,
                total_products: parseInt(totalProducts),
                total_pages: parseInt(totalPages)
            }
        });

    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ error: "Failed to fetch products" });
    }
}
