/**
 * Trend DNA generation service.
 * Analyzes scraped social posts with Claude to produce a style pulse profile.
 */
const Anthropic = require("@anthropic-ai/sdk");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Dev stub data ────────────────────────────────────────────

const DEV_STUB = {
  aesthetic: ["coquette", "quiet luxury", "indie sleaze revival"],
  trendingColors: ["dusty rose", "chocolate brown", "ecru", "deep burgundy"],
  trendingItems: [
    "ballet flats",
    "satin slip skirts",
    "oversized blazers",
    "fishnet tights",
    "pearl accessories",
  ],
  avoidItems: ["micro mini skirts", "neon colourblocking", "logomania"],
  currentTrends: [
    {
      name: "Ballet-core 2.0",
      category: "footwear + silhouette",
      description:
        "Soft pink tones meet structured cardigans — more grown-up than the 2023 iteration.",
      viralScore: 91,
      platforms: ["tiktok", "instagram"],
    },
    {
      name: "Quiet Luxury Autumn",
      category: "aesthetic",
      description:
        "Camel coats, cashmere turtlenecks, understated gold hardware. Stealth wealth is entering its cosy era.",
      viralScore: 88,
      platforms: ["instagram", "pinterest"],
    },
    {
      name: "Sheer Layering",
      category: "tops + outerwear",
      description:
        "Organza blouses over bralet tops, mesh over slip dresses — texture contrast is the key.",
      viralScore: 79,
      platforms: ["tiktok"],
    },
  ],
  styleInsights:
    "Your feed leans toward feminine romanticism with an edge — you love delicate textures (satin, lace, sheer) but ground them with structured silhouettes or unexpected darker details. The recurring aesthetic thread is 'soft but intentional.' You're consistently drawn to tonal outfits with a single statement piece rather than maximalist layering.",
  weeklyHighlights: [
    "Ballet flats are officially back — every major account is styling them with everything",
    "The 'mob wife' coat trend is peaking: floor-length faux fur in burgundy and chocolate",
    "Fishnet tights under maxi skirts: the new-girl styling trick all over TikTok",
    "Chocolate brown is replacing black as the new neutral this season",
  ],
  connectedPlatforms: ["instagram", "tiktok", "pinterest"],
  postsAnalyzed: 0,
  generatedAt: new Date().toISOString(),
};

// ─── Main analysis function ───────────────────────────────────

/**
 * Analyze scraped social posts to generate Trend DNA.
 * @param {object[]} posts — array of scraped post objects
 * @param {object|null} vibeProfile — user's vibe profile
 * @param {string[]} connectedPlatforms — list of connected platform IDs
 * @returns {object} TrendDNA object
 */
async function generateTrendDNA(posts, vibeProfile, connectedPlatforms) {
  if (!process.env.ANTHROPIC_API_KEY || posts.length === 0) {
    return { ...DEV_STUB, connectedPlatforms, postsAnalyzed: posts.length };
  }

  // Distill posts into a concise text for analysis (keep under ~8000 tokens)
  const postSummaries = posts
    .slice(0, 80)
    .map((p, i) => {
      const caption = p.caption ?? p.text ?? "";
      const hashtags = (p.hashtags ?? []).slice(0, 6).join(" ");
      return `${i + 1}. [${p.platform ?? "?"}] ${caption.slice(0, 200)} ${hashtags}`;
    })
    .join("\n");

  const vibeContext = vibeProfile
    ? `\n\nUser's existing vibe profile:\n${JSON.stringify(vibeProfile, null, 2)}`
    : "";

  const prompt = `You are a fashion trend analyst with expertise in street style, editorial fashion, and social media trends. Analyze these ${posts.length} social media posts from accounts this user follows to identify their Trend DNA.

Posts:
${postSummaries}
${vibeContext}

Generate a Trend DNA profile. Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:
{
  "aesthetic": ["2-4 aesthetic labels describing their style direction"],
  "trendingColors": ["4-6 trending colors appearing in their feed"],
  "trendingItems": ["5-8 specific clothing/accessory items trending for them"],
  "avoidItems": ["2-4 overdone items their feed has moved past"],
  "currentTrends": [
    {
      "name": "trend name",
      "category": "category",
      "description": "1-2 sentence description of the trend",
      "viralScore": 85,
      "platforms": ["platform list"]
    }
  ],
  "styleInsights": "2-3 sentence narrative about their emerging style trajectory and what recurring patterns you see",
  "weeklyHighlights": ["3-5 specific, actionable trend observations from this week"],
  "connectedPlatforms": ${JSON.stringify(connectedPlatforms)},
  "postsAnalyzed": ${posts.length},
  "generatedAt": "${new Date().toISOString()}"
}`;

  const response = await anthropic.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    thinking: { type: "adaptive" },
    messages: [{ role: "user", content: prompt }],
  });

  const raw = response.content.find((b) => b.type === "text")?.text ?? "{}";
  const clean = raw
    .replace(/```json?\n?/g, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(clean);
  } catch {
    // Return stub if parsing fails
    return { ...DEV_STUB, connectedPlatforms, postsAnalyzed: posts.length };
  }
}

// ─── Fetch scraped posts from Apify ──────────────────────────

/**
 * Poll an Apify run until it completes and return results.
 */
async function fetchApifyResults(runId, actorId, apiToken) {
  const axios = require("axios");
  const baseUrl = `https://api.apify.com/v2`;
  const headers = { Authorization: `Bearer ${apiToken}` };

  // Poll up to 60 seconds
  for (let i = 0; i < 12; i++) {
    const { data } = await axios.get(
      `${baseUrl}/acts/${actorId}/runs/${runId}`,
      { headers }
    );
    const status = data.data?.status;
    if (status === "SUCCEEDED") {
      const datasetId = data.data.defaultDatasetId;
      const items = await axios.get(
        `${baseUrl}/datasets/${datasetId}/items?limit=100`,
        { headers }
      );
      return items.data ?? [];
    }
    if (status === "FAILED" || status === "ABORTED") {
      throw new Error(`Apify run ${status}`);
    }
    await sleep(5000);
  }
  throw new Error("Apify run timed out");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = { generateTrendDNA, fetchApifyResults, DEV_STUB };
