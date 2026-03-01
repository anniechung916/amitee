/**
 * Nano Banana virtual try-on service.
 * Sends body model ID + garment image → returns photorealistic render URL.
 */
const axios = require("axios");

const NANO_BANANA_URL =
  process.env.NANO_BANANA_API_URL ?? "https://api.nanobanana.com";

/** Single garment try-on. */
async function tryOnItem({ modelId, garmentImageUrl }) {
  const res = await axios.post(
    `${NANO_BANANA_URL}/v1/try-on`,
    {
      body_model_id: modelId,
      garment_image_url: garmentImageUrl,
      output_format: "url",
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.NANO_BANANA_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 60000,
    }
  );

  return res.data.render_url;
}

/** Full outfit try-on (2–6 garments). */
async function tryOnOutfit({ modelId, garmentImageUrls }) {
  if (!garmentImageUrls?.length) throw new Error("No garments provided");

  const res = await axios.post(
    `${NANO_BANANA_URL}/v1/try-on/outfit`,
    {
      body_model_id: modelId,
      garment_image_urls: garmentImageUrls,
      output_format: "url",
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.NANO_BANANA_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 90000,
    }
  );

  return res.data.render_url;
}

module.exports = { tryOnItem, tryOnOutfit };
