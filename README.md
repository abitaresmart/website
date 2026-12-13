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

The contact and service forms prepare a draft in the visitor’s email app. They show a copyable draft for long messages and clients without a mail handler. The direct email link (`info@abitaresmart.com`) also works without JavaScript. No visitor data is sent to a server by the form in this mode. To switch to direct submission, set `contact_form_endpoint` in `_config.yml` to an HTTPS endpoint that accepts a form-encoded POST with `email`, `location`, `message`, `language` (and `service`/`topic` when present), validates input, handles spam and returns a confirmation. Update the privacy pages for the chosen service before enabling it.
