# Static wiki deployment

Run `pnpm build` and publish the complete `build/` directory. The sitemap and the React renderer use the same route list. The English wiki uses unprefixed URLs and Spanish uses `/es`. Other languages and rarity variants use the SPA. Set the existing `VITE_PUBLIC_URL` to the public origin without a path. The sitemap also accepts `PUBLIC_SITE_URL` as an override.

After Vite generates the client and the PWA precache, `generate-wiki.mjs` renders the wiki from local JSON, translations and optional Markdown. This keeps individual HTML pages out of the service worker install. Rebuild after merging data changes. Interactive filters, comments and external descriptions run in the browser.

## Nginx and Coolify

Use the repository's `nginx.conf` as the server configuration in Coolify, or mount it at `/etc/nginx/conf.d/default.conf` in the nginx:alpine image. The file assumes port 80 and the standard document root `/usr/share/nginx/html`. Keep any site-specific directives when adapting an existing configuration. A blanket rewrite to `/index.html` hides the generated pages. Wiki requests must check `$uri/index.html` first.

Run `pnpm test:ssg` after building to exercise Vite preview. After deployment, check the raw response of `/item/apple` and `/es/creature/koa` for a heading, the correct canonical, and the wiki-data script. Verify that `/en/item/apple` redirects to `/item/apple` and that `/crafter` still loads the SPA.
