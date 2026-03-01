/**
 * Restock monitor — daily cron at 09:00 UTC
 * Checks items on the restock watch list and sends push notifications
 * when items come back in stock.
 *
 * In production: replace checkStockLevel() with a real scraper
 * (Apify actor or a product-specific API).
 */
const cron = require("node-cron");
const { pushTokens, sendPushNotification } = require("../routes/notifications");

// Import the shared purchase queue from shop routes (in-memory)
// In production this would come from a DB query
let _purchaseQueue = null;
function setPurchaseQueue(queue) {
  _purchaseQueue = queue;
}

function startRestockMonitor() {
  // Run every day at 09:00 UTC
  cron.schedule("0 9 * * *", async () => {
    console.log("[RestockMonitor] Running daily stock check…");
    await runStockCheck();
  });

  console.log("[RestockMonitor] Scheduled daily at 09:00 UTC.");
}

async function runStockCheck() {
  if (!_purchaseQueue) {
    console.log("[RestockMonitor] No queue reference — skipping.");
    return;
  }

  const watchItems = _purchaseQueue.filter((e) => e.status === "restock-watch");
  if (watchItems.length === 0) {
    console.log("[RestockMonitor] No items on restock watch.");
    return;
  }

  console.log(`[RestockMonitor] Checking ${watchItems.length} watched item(s)…`);

  for (const entry of watchItems) {
    try {
      const isNowInStock = await checkStockLevel(entry.item);

      if (isNowInStock) {
        // Update queue entry
        entry.status = "pending";
        entry.item.inStock = true;

        console.log(`[RestockMonitor] Back in stock: ${entry.item.name}`);

        // Send push notification to all registered devices
        const tokens = [...pushTokens];
        if (tokens.length > 0) {
          await sendPushNotification(tokens, {
            title: "Back in stock! 🛍️",
            body: `${entry.item.name} by ${entry.item.brand} is back — grab it before it sells out!`,
            data: {
              type: "restock",
              queueEntryId: entry.id,
              itemId: entry.item.id,
              itemName: entry.item.name,
            },
            channelId: "amifee-restock",
            badge: 1,
          });
          console.log(`[RestockMonitor] Notification sent for: ${entry.item.name}`);
        }
      }
    } catch (err) {
      console.warn(`[RestockMonitor] Error checking ${entry.item.name}:`, err.message);
    }
  }
}

/**
 * Check if an item is back in stock.
 * TODO: Replace this stub with a real scraper or stock API call.
 *
 * @param {object} item — ShopItem with .url, .name, .retailer
 * @returns {Promise<boolean>}
 */
async function checkStockLevel(item) {
  if (!item.url || item.url === "https://example.com") {
    // Dev mode: simulate 15% chance of restock per check
    return Math.random() < 0.15;
  }

  // Production stub — plug in Apify or retailer API here:
  // const actor = getRestockActor(item.retailer);
  // if (!actor) return false;
  // const result = await runApifyActor(actor, { url: item.url });
  // return result.inStock === true;

  return false;
}

// Manual trigger for testing (called from a route or admin tool)
async function triggerStockCheckNow() {
  return runStockCheck();
}

module.exports = { startRestockMonitor, triggerStockCheckNow, setPurchaseQueue };
