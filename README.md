# AbitareSmart website

Bilingual Jekyll site for AbitareSmart, a smart-home design studio in Milan: https://abitaresmart.com

The visual system (logo, palette, type scale, icons, motion) is documented in [`design.md`](design.md). This file covers how the site is built and run.

## Deploy

Push to `main`. The workflow in `.github/workflows/jekyll.yml`:

1. builds the site with Jekyll (`JEKYLL_ENV=production`);
2. checks the rendered pages in Chrome at 360, 768 and 1280 px for titles, headings, horizontal overflow, broken icons and JavaScript errors, then checks desktop anchor navigation and header behaviour;
3. publishes `_site` to the `gh-pages` branch, which GitHub Pages serves.

If a check fails, nothing is published. `gh-pages` is build output: never edit or delete it.

GitHub Pages must stay set to **Settings → Pages → Deploy from a branch → `gh-pages` / root**. If it is switched to `main`, GitHub builds `main` itself on every push and publishes it even when the checks fail.

To check the live site without deploying, run the workflow manually (`workflow_dispatch`), which verifies the sitemap and published pages.

Local build: `bundle install && bundle exec jekyll serve`.

## Structure

| Path | What |
| --- | --- |
| `index.html`, `en/index.html` | Home pages (content in `_includes/home-experience.html`) |
| `_pages/`, `en/` | Italian and English pages: about, contact, services, guides index, brand guide, legal |
| `_pages/legacy/` | Redirects from the 2025 site's URLs (`/about.html`, `/blog/<post>.html`, …) to the current ones |
| `_posts/`, `_posts/en/` | **Guides** (tutorials, how-to) at `/blog/…` and `/en/journal/…`. Front matter: `image` = 1200×630 share JPEG, `cover` = WebP base path |
| `_projects/`, `_projects/en/` | **Projects** (real case studies) at `/progetti/…` and `/en/projects/…`, layout `project`. Front matter: `description`, `cover`, `cover_alt`, `place`, `year`, `facts`, `highlights`, `service`; the story is the content. The homepage features the newest case. The project index lists all cases, followed by a separate section of illustrative ideas. Set `topic_label` for a short label in the contact selector and keep `translation_url` paired for both languages |
| `_data/i18n.yml` | All interface copy, Italian and English |
| `_data/journeys.yml` | The three service paths (first steps, existing devices, renovation or new build) and the enquiry process |
| `_data/brand_palette.yml` | The 11 brand colours, light and dark values: the CSS tokens and logo files come from here |
| `_data/brand_guide.yml` | Copy for the brand guide (`/brand/`, not indexed) |
| `_includes/icons.html` | Inline icon sprite with Lucide icons and a custom X social icon |
| `_includes/brand-mark.html` | The keyhole mark drawn inline (header, footer, watermarks) |
| `assets/css/abitaresmart.css` | The whole design system (Liquid-processed for the palette) |
| `assets/js/site.js` | Menu, header, theme, demo widget, collapsibles, scroll reveal, contact helpers |
| `_assets-src/` | Full-size PNG sources of the published images (not published) |

## Languages

Italian is the root (`/`), English lives under `/en/`. Every page sets `lang` and `translation_url`, which drive the language switch and `hreflang` links. Interface text comes from `_data/i18n.yml`; page and article text lives in each file.

## Images and logo

The local `tools/` directory is ignored by Git and excluded from the site. A fresh clone includes the exported assets and can build without those utilities.

- Keep photo sources in `_assets-src/img/` and commit the full-size and 768 px WebP exports under `assets/img/`.
- Regenerate the logo, favicon, app icons, avatar and share card together from the keyhole geometry and `_data/brand_palette.yml`. Keep the inline mark in sync with the exports.

## Contact form

GitHub Pages serves the site. Both language versions of the contact and service pages share one form and one [contact Worker](_worker/contact.mjs). With `contact_turnstile_site_key` blank, the form prepares a local email draft and loads no Turnstile script. The direct email link is always available.

### Separate Cloudflare accounts

Use this setup when account A owns the website and Email Routing, and account B owns the Worker. It uses a public `workers.dev` endpoint in B and the [Email Sending API](https://developers.cloudflare.com/api/email-sending/methods/send/) in A. Anyone able to change the Worker in B could use its email token. Only choose this option if you trust those administrators with email sending in A.

1. In A, confirm that `info@abitaresmart.com` is a verified destination. Create a dedicated API token with only **Email Sending Write** limited to A. Keep the existing DNS and forwarding rules. Use a Managed Turnstile widget restricted to `abitaresmart.com`, the hostname where the form runs.
2. In B, confirm the Workers subdomain under **Workers & Pages**. Select the corresponding Wrangler profile and set the Worker account ID for this shell. Replace the placeholder before running the commands.

   ```sh
   cd _worker
   export CLOUDFLARE_ACCOUNT_ID="ACCOUNT_B_ID"
   npx wrangler@4 deploy --config wrangler.split.jsonc --profile abitaresmart
   npx wrangler@4 secret put EMAIL_ACCOUNT_ID --config wrangler.split.jsonc --profile abitaresmart
   npx wrangler@4 secret put EMAIL_API_TOKEN --config wrangler.split.jsonc --profile abitaresmart
   npx wrangler@4 secret put CONTACT_TO --config wrangler.split.jsonc --profile abitaresmart
   npx wrangler@4 secret put TURNSTILE_SECRET --config wrangler.split.jsonc --profile abitaresmart
   unset CLOUDFLARE_ACCOUNT_ID
   cd ..
   ```

   Enter A's **account ID**, A's email token, the verified destination mailbox in A and the Turnstile secret, respectively. Use the same split configuration for subsequent deployments. A global `CLOUDFLARE_API_TOKEN` overrides named profiles.
3. Use the exact Worker URL printed by Wrangler, followed by `/api/contact`, for the empty-form check below and for `contact_form_endpoint` in `_config.yml`. The Worker checks the exact origin in `splitOrigin` in `_worker/contact.mjs`. Update it and the test endpoint if the subdomain changes. Set `contact_turnstile_site_key` to the public site key. Publish and test as in steps 5–6 below. Never put the API token or Turnstile secret in Jekyll.

### Single Cloudflare account

The default `_worker/wrangler.jsonc` uses the domain account for both the route and the native email binding. Keep `contact_form_endpoint: /api/contact` in this mode.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/), select the account for `abitaresmart.com`. Under **Compute → Email Service → Email Routing → Destination Addresses**, verify `info@abitaresmart.com`. Use that destination for `CONTACT_TO`. The native binding allows only this sender and destination. If you change the destination, update `allowed_destination_addresses` in `wrangler.jsonc` too. Leave the routing rules and MX records in place.
2. Open **Turnstile → Add widget**, name it **AbitareSmart contact**, add the hostname `abitaresmart.com` and choose **Managed**. Save the public site key for Jekyll and the secret key for the Worker.
3. Run the following in a terminal from the repository root. Check that the selected account owns the domain. The Wrangler configuration creates the Worker route and the `EMAIL` binding. The route requires a proxied DNS record for the site.

   ```sh
   cd _worker
   npx wrangler@4 login
   npx wrangler@4 whoami
   npx wrangler@4 deploy
   npx wrangler@4 secret put CONTACT_TO
   npx wrangler@4 secret put TURNSTILE_SECRET
   cd ..
   ```

   Enter the verified mailbox and Turnstile secret at their respective prompts. Keep both out of Git, Jekyll configuration and browser code. The Worker refuses submissions until both are set.
4. To check the route and configuration without sending an email, run the following command. An empty form returns HTTP 400 with `invalid`. HTTP 503 indicates missing configuration and a GitHub Pages error indicates that the Worker route needs attention.

   ```sh
   curl -i -H 'Origin: https://abitaresmart.com' -d '' https://abitaresmart.com/api/contact
   ```

5. In `_config.yml`, set `contact_turnstile_site_key` to the quoted **public** site key. Check the Italian and English privacy notices before publishing. Deploy the site via the usual push to `main`. Worker releases are separate from GitHub Pages releases.
6. Send a test from `/contatti/?topic=lighting` and an English service page. Check the subject, town, language, topic or service and the Reply-To address. The form confirms acceptance by the mail service. Verify actual delivery in the mailbox. The Worker sends no automatic email to the visitor.

### Abuse protection and access

- The public endpoint accepts a single URL-encoded POST of up to 32 KiB. Browser origin checks help limit cross-site submissions. The Worker also validates every submission with [Turnstile Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) for the website hostname and the `contact` action. A successful challenge does not verify ownership of the visitor's Reply-To address. Treat all enquiry text and links as untrusted.
- Both configurations allow 12 attempts and 3 verified delivery attempts per minute per IPv4 address or IPv6 /64. Up to 10 verified delivery attempts per minute share the inbox allowance. [Cloudflare counters](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are approximate and local to each Cloudflare location. They cannot enforce a global sending budget. Shared networks can hit the same limit. HTTP 429 asks visitors to wait one minute. Missing or unavailable limits stop delivery.
- Keep the three namespace IDs reserved for this Worker within its account. Monitor Worker requests, errors and Email Sending usage in both accounts. Requests to the split endpoint reach account B directly, so rules on the website in A cannot enforce its limits. For stronger protection before invocation, consider a [custom domain](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) in B with appropriate edge controls.
- Restrict deployment rights in B and enforce MFA on both accounts. If access or token exposure is suspected, revoke the email token in A, issue a replacement with [Email Sending Write](https://developers.cloudflare.com/api/email-sending/methods/send/) only, and replace `EMAIL_API_TOKEN` in B using the split configuration above. Rotate the widget secret separately if exposed. Keep request bodies, tokens and provider responses out of logs.

### Maintenance

Run `node _worker/contact.test.mjs` to check validation, routing and mail failures with mocked Cloudflare services. Run `npx wrangler@4 deploy --dry-run` inside `_worker/` to check packaging. To revert to email drafts, clear `contact_turnstile_site_key` and rebuild the site.

See the Cloudflare guides for [verified recipients](https://developers.cloudflare.com/email-service/configuration/destination-addresses/), [email bindings](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/), [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) and [Turnstile verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
