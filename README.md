# ZMTQ Mods

Website for ZMTQ's Minecraft 1.21.11 mods. It's hosted free on GitHub Pages.

## Files
- `index.html`: the whole site
- `downloads/`: mod files the site hosts itself (Swexty's Optimizations and the zmtqCpvp download, ZMTQ Cosmetics)
- `.nojekyll`: tells GitHub Pages to serve every file as is

## Put it online
1. Create a public repo on GitHub named **zmtq-mods**.
2. Upload everything in this folder, keeping the `assets` and `downloads` folders.
3. Go to Settings → Pages → Deploy from a branch, then pick `main` and `/ (root)`.
4. The site goes live at https://colby03182011-ctrl.github.io/zmtq-mods/

## Add or update a mod
Use the site's "Publish an update" link (bottom of the page), or create a GitHub release with a tag like
`zmtqfps-v1.0.0` (the mod's ID, then `-v`, then the version) and attach the .jar.
A GitHub release always replaces the site-hosted file for that mod.

Mod IDs: zmtq-client, zmtqfps, zmtqcpvp, zmtq-phone, swextys-optimizations, zmtq-launcher.
