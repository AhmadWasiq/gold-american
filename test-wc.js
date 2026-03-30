import dotenv from "dotenv";
import fs from "fs";
dotenv.config();

const siteUrl = process.env.WOOCOMMERCE_SITE_URL;
const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;
const apiUrl = `${siteUrl}/wp-json/wc/v3/products?per_page=1`;
const authHeader = `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}`;

async function testFetch() {
    try {
        const response = await fetch(apiUrl, { headers: { "Authorization": authHeader } });
        const data = await response.json();
        if (data.length > 0 && data[0].images.length > 0) {
            const url = data[0].images[0].src;
            console.log("URL:", url);
            fs.writeFileSync("image_url.txt", url);
        } else {
            console.log("NO_IMAGES");
        }
    } catch (error) { console.error(error); }
}
testFetch();
