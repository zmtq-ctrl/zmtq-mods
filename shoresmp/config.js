/* ============================================================
   EDIT THIS FILE to change your website.
   Prices are in-game money: 9_000_000 = 9m, 2_000_000_000 = 2b
   ============================================================ */
window.SHOP = {
  name: "Swexty Shoresmp",
  ip: "swextysmp.minehut.gg",
  discord: "",              // paste your invite here, like "https://discord.gg/abc123"
  ordersOpen: true,         // false = base orders closed
  showVerse: true,          // false = hide the verse of the day
  season: "auto",           // "auto", "winter" or "normal"

  // stock: a number, true (in stock) or 0 (sold out).   min: smallest amount you sell
  // look: "cage" (spawner), "ice", "crystal" or "gold"   color: what glows inside
  items: [
    { name: "Skeleton Spawner",   price: 9_000_000,      stock: true, look: "cage",    color: "#dfe6ea" },
    { name: "Cow Spawner",        price: 10_000_000,     stock: true, look: "cage",    color: "#8a5a3c" },
    { name: "Iron Golem Spawner", price: 15_000_000,     stock: true, look: "cage",    color: "#d9c9b4" },
    { name: "Zombie Spawner",     price: 8_000_000,      stock: true, look: "cage",    color: "#58a05a" },
    { name: "Blaze Spawner",      price: 40_000_000,     stock: true, look: "cage",    color: "#ffb52e" },
    { name: "Creeper Spawner",    price: 25_000_000,     stock: true, look: "cage",    color: "#6fe05a" },
    { name: "Ice Generator",      price: 500_000_000,    stock: true, look: "ice",     color: "#7cc4ff" },
    { name: "Crystal Generator",  price: 2_000_000_000,  stock: true, look: "crystal", color: "#b070ff" }
  ],

  // Things other players sell. Example:
  // { name: "Elytra", seller: "PlayerName", price: 50_000_000, stock: 3, look: "crystal", color: "#b9a8ff" },
  playerItems: [],

  // Giveaways on the home page. Example:
  // { prize: "10 Cow Spawners", winners: 1, ends: "2027-01-15T20:00:00" },
  giveaways: []
};
