/* ============================================================
   EDIT THIS FILE to change your website.
   Prices are in-game money: 9_000_000 = 9m, 2_000_000_000 = 2b
   ============================================================ */
window.SHOP = {
  name: "Swexty Shoresmp",
  ip: "swextysmp.minehut.gg",
  discord: "https://discord.gg/cD8ZfxnVh6",   // your Discord invite (the Join button)
  ticketChannel: "https://discord.com/channels/1532474013136195624/1532477371456819363",        // link to the Discord channel with your ticket button. Empty = uses your invite
  claimChannel: "",         // link to your giveaway claim channel. Empty = uses ticketChannel, then your invite
  ticketApi: "https://swexty-tickets.swextymc.workers.dev",            // your ticket bot link (ends in .workers.dev). Empty = buyers copy the ticket themselves
  sellerName: "Swextymc",   // your ShoreSMP name, used for live stock
  ordersOpen: true,         // false = base orders closed
  showVerse: true,          // false = hide the verse of the day
  season: "auto",           // "auto", "winter" or "normal"

  // stock: a number, true (in stock) or 0 (sold out).   min: smallest amount you sell
  // live: "crystals" = stock follows the sellerName account on ShoreSMP by itself (stock is only the backup number)
  // look: "cage" (spawner), "ice", "crystal", "sparkle" or "gold"   color: what glows inside
  // mob: face inside a cage: "reindeer", "snowman", "skeleton" or "enderman"
  items: [
    { name: "Reindeer Spawner", price: 100_000_000,    stock: true, look: "cage",    color: "#a0673c", mob: "reindeer" },
    { name: "Snowman Spawner",  price: 60_000_000,     stock: true, look: "cage",    color: "#f2f8fb", mob: "snowman" },
    { name: "Skeleton Spawner", price: 9_000_000,      stock: true, look: "cage",    color: "#b4bfc4", mob: "skeleton" },
    { name: "Enderman Spawner", price: 85_000_000,     stock: true, look: "cage",    color: "#2c2138", mob: "enderman" },
    { name: "Snowflake Gen",    price: 20_000_000_000, stock: true, look: "ice",     color: "#7cc4ff" },
    { name: "Patron Gen",       price: 80_000_000_000, stock: true, look: "crystal", color: "#9a5cff" },
    { name: "Crystal",          price: 150_000,        stock: 5_430_024, live: "crystals", look: "sparkle", color: "#aa74fc" }
  ],

  // Giveaways on the home page. Example:
  // { prize: "10 Skeleton Spawners", winners: 1, ends: "2027-01-15T20:00:00" },
  giveaways: []
};
