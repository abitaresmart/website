# AbitareSmart — 2026 redesign direction

## Positioning

AbitareSmart should feel like a calm, design-conscious home consultancy that happens to be deeply technical. The new experience replaces generic smart-home tropes with a warmer promise: technology that recedes into the background and makes everyday living simpler, safer, and more considered.

**Italian promise:** La tecnologia si fa casa.

**English promise:** Technology, made at home.

## Visual concept — “Quiet intelligence”

- **Canvas:** warm ivory surfaces instead of clinical white.
- **Ink:** a very dark green-black for depth, confidence, and high contrast.
- **Signals:** mint for connected/active states, coral for warmth and human moments, electric lime for small moments of emphasis.
- **Shape:** generous radii, architectural grids, thin keylines, tactile switches, and soft ambient glows.
- **Imagery:** editorial Italian interiors with technology integrated discreetly. No floating gadgets, neon circuitry, stock-office scenes, or visible brand logos.
- **Motion:** restrained entrance reveals, tactile hover states, a live home-status panel, and reduced-motion support.

## Type

- A bold geometric sans for statements and navigation.
- A highly readable sans for long-form content.
- Oversized display type with compact tracking; sentence case rather than tech-industry uppercase everywhere.
- Small mono-like labels and numeric counters create a subtle systems layer.

## Information architecture

1. **Hero:** value proposition, consultation CTA, editorial home image, and compact live-status controls.
2. **Proof strip:** privacy-first, Matter/Thread ready, existing-device friendly, designed in Italy.
3. **Value bento:** security, simplicity, energy, and interoperability.
4. **Services:** consultation, system design, installation, and ongoing care.
5. **Method:** listen → design → connect → refine.
6. **Selected solutions:** three visual project stories instead of generic feature cards.
7. **Journal:** practical guidance that supports trust and organic discovery.
8. **FAQ:** concise native disclosure components.
9. **Consultation CTA + footer:** clear next step and full legal/navigation context.

## Localization model

- Italian remains the root locale (`/`); English lives at `/en/`.
- Localized page chrome, metadata, calls to action, form labels, service content, FAQs, legal pages, and journal index.
- Italian articles remain canonical source content; English article routes contain carefully translated editions.
- Every localized page exposes an obvious language switch and `hreflang` metadata.
- Locale is structural and server-rendered—no flash of untranslated content and no browser-translation dependency.

## Accessibility and responsive behavior

- WCAG-friendly contrast and visible keyboard focus.
- Semantic headings, landmarks, native `details`, descriptive image alternatives, and a skip link.
- Minimum 44px interactive targets.
- Mobile-first composition: the hero control panel becomes a compact card; project cards become a horizontal snap rail; navigation becomes a lightweight drawer.
- All animation respects `prefers-reduced-motion`.

## Asset system

- A new custom SVG monogram combines a house outline with a connected-node path.
- Interface icons are redrawn as a consistent 24px rounded-stroke SVG sprite.
- New PNG photography is generated specifically for the hero and project stories, then optimized for web delivery.
- Decorative glows, grids, and signal rings are CSS/SVG so they stay sharp at every density.


## Production checks

This branch’s GitHub Pages workflow only deploys on a push to `main`. Confirm the repository’s production publishing source before changing triggers. After the intended revision is live, run `python3 tools/check_production.py` from the repository root or dispatch the workflow using this revision to check production without deploying. The check covers both locales, the sitemap, and the legacy URLs.

The legacy pages use an HTML redirect for static hosting. If server or edge redirects are available, configure permanent HTTP redirects to the same targets.

## Consultation form

Both localized contact pages accept an optional `contact_form_endpoint` site setting. Use an approved HTTPS endpoint that accepts a form-encoded POST with `email`, `location`, `message`, and `language`. The endpoint must validate submissions, handle abuse, deliver enquiries, and return localized confirmation or errors. Update the privacy notices for the chosen service and verify delivery before enabling the form. Until an endpoint is configured, the pages use the existing email contact.

## Brand guide

The public guide is available at `/brand/` in Italian and `/en/brand/` in English. Edit palette values in `_data/brand_palette.yml` so the swatches and the site theme stay in sync. The guide and the site share the logo, service and editorial cards, method steps, FAQ, home controls, contact fields and consultation callout in `_includes/`.
