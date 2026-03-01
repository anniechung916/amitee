/**
 * Body model routes:
 * POST /api/body-model/create       — create AI body model from measurements
 * POST /api/body-model/try-on       — start virtual try-on job
 * GET  /api/body-model/try-on/:jobId — poll try-on job status
 */
const express = require("express");
const axios = require("axios");

const router = express.Router();

const NANO_URL = process.env.NANO_BANANA_API_URL ?? "https://api.nanobanana.com";
const NANO_KEY = process.env.NANO_BANANA_API_KEY;
const nanoBananaHeaders = () => ({
  Authorization: `Bearer ${NANO_KEY}`,
  "Content-Type": "application/json",
});

// ─── POST /create ─────────────────────────────────────────────

router.post("/create", async (req, res) => {
  try {
    const { measurements } = req.body;
    if (!measurements?.height) {
      return res.status(400).json({ error: "Measurements required" });
    }

    if (!NANO_KEY) {
      return res.json({ modelId: `dev-model-${Date.now()}` });
    }

    const response = await axios.post(
      `${NANO_URL}/v1/body-models`,
      {
        measurements: {
          height_cm: measurements.height,
          shoulder_width_cm: measurements.shoulderWidth,
          bust_cm: measurements.bust,
          waist_cm: measurements.waist,
          hips_cm: measurements.hips,
          inseam_cm: measurements.inseam,
          arm_length_cm: measurements.armLength,
        },
      },
      { headers: nanoBananaHeaders(), timeout: 30000 }
    );

    return res.json({ modelId: response.data.model_id });
  } catch (err) {
    console.error("Body model creation error:", err.response?.data ?? err.message);
    if (process.env.NODE_ENV === "development") {
      return res.json({ modelId: `dev-model-${Date.now()}` });
    }
    return res.status(500).json({ error: "Body model creation failed" });
  }
});

// ─── POST /try-on ─────────────────────────────────────────────

router.post("/try-on", async (req, res) => {
  const { modelId, itemImageUrl, itemId } = req.body;
  if (!modelId || !itemImageUrl) {
    return res.status(400).json({ error: "modelId and itemImageUrl required" });
  }

  // Dev mode: simulate completed job immediately with original image
  if (!NANO_KEY || modelId.startsWith("dev-")) {
    const jobId = `dev-${Date.now()}`;
    return res.json({
      jobId,
      status: "COMPLETED",
      renderUrl: itemImageUrl,
      dev: true,
    });
  }

  try {
    const response = await axios.post(
      `${NANO_URL}/v1/try-on`,
      { model_id: modelId, item_image_url: itemImageUrl },
      { headers: nanoBananaHeaders(), timeout: 20000 }
    );
    return res.json({
      jobId: response.data.job_id,
      status: "PROCESSING",
    });
  } catch (err) {
    console.error("Try-on start error:", err.response?.data ?? err.message);
    // Fallback to dev behaviour so the studio stays functional
    return res.json({
      jobId: `dev-${Date.now()}`,
      status: "COMPLETED",
      renderUrl: itemImageUrl,
      dev: true,
    });
  }
});

// ─── GET /try-on/:jobId ───────────────────────────────────────

router.get("/try-on/:jobId", async (req, res) => {
  const { jobId } = req.params;

  if (jobId.startsWith("dev-")) {
    return res.json({ status: "COMPLETED", renderUrl: null, dev: true });
  }

  if (!NANO_KEY) {
    return res.json({ status: "COMPLETED", renderUrl: null, dev: true });
  }

  try {
    const response = await axios.get(
      `${NANO_URL}/v1/try-on/${jobId}`,
      { headers: nanoBananaHeaders(), timeout: 10000 }
    );
    return res.json({
      status: response.data.status,
      renderUrl: response.data.render_url ?? null,
    });
  } catch (err) {
    console.error("Try-on poll error:", err.response?.data ?? err.message);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
