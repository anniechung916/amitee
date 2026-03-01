/**
 * Social scraping + Trend DNA routes:
 * POST /api/social/connect              — save connected account
 * POST /api/social/start-scraping       — kick off Apify jobs
 * GET  /api/social/scrape-status/:jobId — poll job status
 * POST /api/social/generate-trend-dna  — SSE: Claude generates Trend DNA from posts
 * GET  /api/social/trend-dna            — return stored Trend DNA
 * POST /api/social/refresh              — full refresh (scrape + generate)
 */
const express = require("express");
const axios = require("axios");
const { generateTrendDNA, fetchApifyResults, DEV_STUB } = require("../services/trendDNAService");

const router = express.Router();

// In-memory Trend DNA store (use DB in production)
let storedTrendDNA = null;
const connectedAccounts = []; // [{ platform, username }]

// ─── POST /connect ────────────────────────────────────────────

router.post("/connect", async (req, res) => {
  const { platform, username } = req.body;
  if (!platform || !username) {
    return res.status(400).json({ error: "platform and username required" });
  }

  // Remove existing entry for this platform, add new one
  const idx = connectedAccounts.findIndex((a) => a.platform === platform);
  if (idx >= 0) connectedAccounts[idx] = { platform, username };
  else connectedAccounts.push({ platform, username });

  return res.json({ success: true, username, connectedCount: connectedAccounts.length });
});

// ─── POST /start-scraping ─────────────────────────────────────

router.post("/start-scraping", async (req, res) => {
  const accounts = req.body.accounts ?? connectedAccounts;

  if (!accounts || accounts.length === 0) {
    return res.status(400).json({ error: "No accounts to scrape" });
  }

  if (!process.env.APIFY_API_TOKEN) {
    return res.json({
      jobIds: [],
      status: "dev-skipped",
      message: "Add APIFY_API_TOKEN to enable real scraping",
    });
  }

  const jobIds = [];
  for (const account of accounts) {
    try {
      const actorId = getApifyActor(account.platform);
      if (!actorId) continue;

      const { data } = await axios.post(
        `https://api.apify.com/v2/acts/${actorId}/runs`,
        { username: account.username, resultsLimit: 80 },
        {
          headers: { Authorization: `Bearer ${process.env.APIFY_API_TOKEN}` },
          params: { token: process.env.APIFY_API_TOKEN },
        }
      );
      jobIds.push({
        platform: account.platform,
        actorId,
        runId: data.data.id,
      });
    } catch (e) {
      console.warn(`Apify failed for ${account.platform}:`, e.message);
    }
  }

  return res.json({ jobIds, status: "started" });
});

// ─── GET /scrape-status/:runId ────────────────────────────────

router.get("/scrape-status/:runId", async (req, res) => {
  const { runId } = req.params;
  const { actorId } = req.query;

  if (!process.env.APIFY_API_TOKEN || !actorId) {
    return res.json({ status: "SUCCEEDED", dev: true });
  }

  try {
    const { data } = await axios.get(
      `https://api.apify.com/v2/acts/${actorId}/runs/${runId}`,
      { headers: { Authorization: `Bearer ${process.env.APIFY_API_TOKEN}` } }
    );
    return res.json({
      status: data.data?.status,
      datasetId: data.data?.defaultDatasetId,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ─── POST /generate-trend-dna (SSE) ──────────────────────────

router.post("/generate-trend-dna", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (obj) =>
    res.write(`data: ${JSON.stringify(obj)}\n\n`);

  const { jobIds = [], vibeProfile = null } = req.body;

  try {
    // Collect posts from all completed Apify jobs (or use dev stub)
    let allPosts = [];
    const platforms = [];

    if (process.env.APIFY_API_TOKEN && jobIds.length > 0) {
      send({ type: "stage", stage: "Fetching scraped posts..." });
      for (const job of jobIds) {
        try {
          const posts = await fetchApifyResults(
            job.runId,
            job.actorId,
            process.env.APIFY_API_TOKEN
          );
          const tagged = posts.map((p) => ({ ...p, platform: job.platform }));
          allPosts.push(...tagged);
          platforms.push(job.platform);
        } catch (e) {
          console.warn(`Failed fetching ${job.platform}:`, e.message);
        }
      }
    } else {
      // Dev: use stub with mock platforms from connected accounts
      send({ type: "stage", stage: "Using sample fashion data..." });
      platforms.push(...connectedAccounts.map((a) => a.platform));
      await sleep(600);
    }

    send({ type: "stage", stage: "Analysing your style pulse with Claude..." });

    const dna = await generateTrendDNA(
      allPosts,
      vibeProfile,
      platforms.length > 0 ? platforms : ["instagram", "tiktok"]
    );

    // Store in memory
    storedTrendDNA = dna;

    send({ type: "stage", stage: "Done! ✨" });
    send({ type: "result", trendDNA: dna });
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Trend DNA generation error:", err.message);
    // Always return something usable
    const fallback = {
      ...DEV_STUB,
      connectedPlatforms: connectedAccounts.map((a) => a.platform),
    };
    storedTrendDNA = fallback;
    send({ type: "result", trendDNA: fallback });
    res.write("data: [DONE]\n\n");
    res.end();
  }
});

// ─── GET /trend-dna ───────────────────────────────────────────

router.get("/trend-dna", (req, res) => {
  if (!storedTrendDNA) {
    // Return stub in dev
    return res.json({
      trendDNA: process.env.NODE_ENV === "development" ? DEV_STUB : null,
    });
  }
  return res.json({ trendDNA: storedTrendDNA });
});

// ─── POST /refresh (full pipeline) ───────────────────────────

router.post("/refresh", async (req, res) => {
  const { vibeProfile } = req.body;

  // 1. Start scraping
  let jobIds = [];
  if (process.env.APIFY_API_TOKEN && connectedAccounts.length > 0) {
    try {
      const scrapeRes = await axios.post(
        `${req.protocol}://${req.get("host")}/api/social/start-scraping`,
        { accounts: connectedAccounts }
      );
      jobIds = scrapeRes.data.jobIds ?? [];
    } catch {}
  }

  // Return immediately — client should listen for SSE from generate-trend-dna
  return res.json({
    jobIds,
    message: "Scraping started. Call /generate-trend-dna with jobIds to get Trend DNA.",
  });
});

// ─── Helpers ──────────────────────────────────────────────────

function getApifyActor(platform) {
  return {
    instagram: "apify~instagram-scraper",
    tiktok: "clockworks~free-tiktok-scraper",
    pinterest: "apify~pinterest-scraper",
    twitter: "apidojo~tweet-scraper",
  }[platform] ?? null;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = router;
