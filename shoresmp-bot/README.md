# Swexty Shoresmp ticket bot

When someone orders on the website, this opens a private ticket in your Discord.
**Never put your bot token or client secret in GitHub or in a chat.** They only go in Cloudflare.

1. **Make the bot.** Go to https://discord.com/developers/applications, press New Application and name it. Under **Bot**, press Reset Token and copy it. Under **OAuth2**, copy the Client Secret too.
2. **Make the worker.** Sign up free at https://dash.cloudflare.com. Under Workers, create a new Worker (the Hello World one) and deploy it. Press Edit code, delete everything, paste in all of `worker.js`, and deploy again.
3. **Add your secrets.** In the worker's Settings, under Variables and Secrets, add two with the type **Secret**: `DISCORD_TOKEN` and `CLIENT_SECRET`.
4. **Open your worker link** (it ends in `.workers.dev`). It shows what is done and what is missing, with a link to add the bot to your server and the redirect to paste in Discord.
5. **Turn it on.** When everything is ✅, put the worker link in `shoresmp/config.js` as `ticketApi`.

Tickets are seen by the buyer, admins, and a role called **Staff**. If yours has another name, add `STAFF_ROLE` in Cloudflare with that name.
The bot shows as offline in Discord. That is normal, it still works.
