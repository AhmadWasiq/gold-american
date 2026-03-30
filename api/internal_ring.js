import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end("Method Not Allowed");
  }

  try {
    const filePath = path.join(process.cwd(), "internal_ring.mp3");
    const buf = await readFile(filePath);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    if (req.method === "HEAD") return res.status(200).end();
    return res.status(200).send(buf);
  } catch (error) {
    console.error("Error serving internal_ring.mp3:", error);
    return res.status(404).json({ error: "internal_ring.mp3 not found" });
  }
}


