/* ============================================================
   EDIT THIS FILE to change your website.
   Prices are in-game money: 9_000_000 = 9m, 2_000_000_000 = 2b
   ============================================================ */
window.SHOP = {
  name: "Swexty Shoresmp",
  ip: "shopsurvival.net",
  discord: "https://discord.gg/cD8ZfxnVh6",   // your Discord invite (the Join button)
  ticketChannel: "https://discord.com/channels/1532474013136195624/1532477371456819363",        // link to the Discord channel with your ticket button. Empty = uses your invite
  claimChannel: "",         // link to your giveaway claim channel. Empty = uses ticketChannel, then your invite
  ticketApi: "https://swexty-tickets.swextymc.workers.dev",            // your ticket link (ends in .workers.dev). Empty = buyers copy the ticket themselves

  // People who can see and answer EVERY ticket. Use their Discord ID, like "123456789012345678".
  // You don't need to add yourself. Everyone else only sees their own tickets.
  staff: [],

  sellerName: "Swextymc",   // your ShoreSMP name, used for live stock
  ordersOpen: true,         // false = base orders closed
  showVerse: true,          // false = hide the verse of the day
  season: "july4",          // "july4" (4th of July), "winter", "normal", or "auto" (changes by date)

  // stock: a number, true (in stock) or 0 (sold out).   min: smallest amount you sell
  // live: "crystals" = stock follows the sellerName account on ShoreSMP by itself (stock is only the backup number)
  // look: the picture: "cage" (spawner), "ice", "amethyst", "sparkle", "gilded", "netherite", "debris", "ingot" or "apple"   color: the glow behind it
  // shop: "blocks" puts it in the Block market. Leave it out for the spawner shop
  // mob: face inside a cage: "reindeer", "snowman", "skeleton" or "enderman"
  items: [
    { name: "Reindeer Spawner", price: 100_000_000,    stock: 4380, look: "cage",    color: "#ff9a45", mob: "reindeer" },
    { name: "Snowman Spawner",  price: 60_000_000,     stock: 0, look: "cage",    color: "#bfe6ff", mob: "snowman" },
    { name: "Skeleton Spawner", price: 9_000_000,      stock: 3546, look: "cage",    color: "#7fb8ff", mob: "skeleton" },
    { name: "Enderman Spawner", price: 45_000_000,     stock: 15552, look: "cage",    color: "#a04dff", mob: "enderman" },
    { name: "Frosty Gen",       price: 20_000_000_000, stock: 11, look: "ice",     color: "#6f9ffb" },
    { name: "Patron Gen",       price: 80_000_000_000, stock: 0, look: "amethyst", color: "#8a5cc9" },
    { name: "Crystal",          price: 150_000,        stock: 5_430_024, live: "crystals", look: "sparkle", color: "#8b3dff" },
    { name: "Netherite Block",         price: 3_500_000_000, stock: true, look: "netherite", color: "#8a7f9c", shop: "blocks" },
    { name: "Enchanted Golden Apple",  price: 500_000_000,   stock: true, look: "apple",     color: "#c76bff", shop: "blocks" },
    { name: "Netherite Ingot",         price: 380_000_000,   stock: true, look: "ingot",     color: "#8a7f9c", shop: "blocks" },
    { name: "Ancient Debris",          price: 82_000_000,    stock: true, look: "debris",    color: "#d08a66", shop: "blocks" },
    { name: "Gilded Blackstone",       price: 75_000_000,    stock: true, look: "gilded",    color: "#ffb02e", shop: "blocks" }
  ],

  // Giveaways on the home page. Example:
  // { prize: "10 Skeleton Spawners", winners: 1, ends: "2027-01-15T20:00:00" },
  giveaways: []
};
