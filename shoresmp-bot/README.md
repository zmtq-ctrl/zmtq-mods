# Swexty Shoresmp tickets

When someone orders on the website, this saves a private ticket that they read and answer on the website's **Tickets** page.
Nothing is posted in Discord. Discord is only used to log in.
**Never put your bot token or client secret in GitHub or in a chat.** They only go in Cloudflare.

1. **Make the Discord app.** Go to https://discord.com/developers/applications, press New Application and name it. Under **Bot**, press Reset Token and copy it. Under **OAuth2**, copy the Client Secret too.
2. **Make the worker.** Sign up free at https://dash.cloudflare.com. Under Workers, create a new Worker (the Hello World one) and deploy it. Press Edit code, delete everything, paste in all of `worker.js`, and deploy again.
3. **Add your secrets.** In the worker's Settings, under Variables and Secrets, add two with the type **Secret**: `DISCORD_TOKEN` and `CLIENT_SECRET`.
4. **Add the database.** In Cloudflare, under Storage & Databases, D1, create a database called `swexty-tickets`. Then open the worker, Bindings, Add binding, D1 database, and name the variable `DB`.
5. **Add file storage.** Under Workers KV, create a namespace called `swexty-files`. In the worker, Bindings, Add binding, KV namespace, name the variable `FILES`.
6. **Add the virus scanner.** Make a free account at https://www.virustotal.com, open your profile, API key, and copy it. In the worker's Settings, add it as a **Secret** called `VT_KEY`.
7. **Open your worker link** (it ends in `.workers.dev`). It shows what is done and what is missing, with the redirect to paste in Discord.
8. **Turn it on.** When everything is ✅, put the worker link in `shoresmp/config.js` as `ticketApi`.

## Who can see tickets
- Buyers only see their own. The worker checks this, not just the page.
- The owner of the Discord application sees every ticket.
- To let someone else see and answer every ticket, add their Discord ID to `staff` in `shoresmp/config.js`. Take it out to remove them.

## Pictures and files
- Up to 20 MB each. They are deleted after 30 days.
- Pictures are checked to really be PNG, JPG, GIF or WebP.
- Every other file is scanned by VirusTotal. 1 or 2 detections shows a warning. 3 or more blocks the download.
- A clean scan is not a promise. New RATs can get past every scanner, so staff should never run a .jar or .exe from a ticket.
- VirusTotal shares scanned files with security companies, and its free key is for non-commercial use, 4 requests a minute and 500 a day.
