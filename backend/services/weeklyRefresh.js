/**
 * Weekly cron: every Sunday at 02:00 UTC
 * Re-scrapes connected social accounts and regenerates Trend DNA.
 */
const cron = require("node-cron");

function startWeeklyRefresh() {
  // Sunday at 02:00 UTC
  cron.schedule("0 2 * * 0", async () => {
    console.log("[WeeklyRefresh] Starting weekly Trend DNA refresh...");
    try {
      const axios = require("axios");
      const port = process.env.PORT ?? 3001;
      const base = `http://localhost:${port}`;

      // Trigger the refresh endpoint
      const refreshRes = await axios.post(`${base}/api/social/refresh`);
      const { jobIds = [] } = refreshRes.data;

      // Give Apify time to complete (or skip if no API key)
      if (process.env.APIFY_API_TOKEN && jobIds.length > 0) {
        await sleep(30000); // wait 30s then trigger generation
      }

      // Fire generate-trend-dna and consume SSE
      const response = await fetch(`${base}/api/social/generate-trend-dna`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobIds }),
      });

      // Drain the SSE stream
      const reader = response.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      console.log("[WeeklyRefresh] Trend DNA refreshed successfully.");
    } catch (err) {
      console.error("[WeeklyRefresh] Error:", err.message);
    }
  });

  console.log("[WeeklyRefresh] Scheduled for every Sunday at 02:00 UTC.");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = { startWeeklyRefresh };
