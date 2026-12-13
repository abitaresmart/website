# AbitareSmart Design Guidelines

Version: Keyhole 2.0

Applies to: `main`

Primary implementation: `assets/css/abitaresmart.css` (tokens from `_data/brand_palette.yml`)

## 1. Brand direction

AbitareSmart should feel calm, intelligent, architectural, and human. The identity balances the confidence of a technology company with the warmth expected from a brand that works inside people's homes.

The system follows five principles:

1. **Clarity before decoration.** Every element should communicate purpose quickly.
2. **Confident energy.** Use strong hierarchy, generous space, and vivid color with discipline.
3. **Technology made human.** Technical details may appear, but the experience should never feel clinical.
4. **One coherent system.** The website, logo, interface states, imagery, and localized pages use the same visual language.
5. **Accessible by default.** Contrast, focus states, motion preferences, and semantic HTML are design requirements.

## 2. Color system

Eleven colours, all defined once in `_data/brand_palette.yml`; the CSS tokens (`--color-<token>`), the brand guide swatches, the web manifest and the logo files are generated from it. Warm neutrals and Ink carry the pages; Lime is the action colour; Coral is the light of the keyhole mark. Saturated colours are accents, never page backgrounds.

### Palette

| Token | Name | Hex | Role |
| --- | --- | --- | --- |
| `ink` | Botanical Ink | `#0B211F` | Text, dark sections, footer, dark buttons, the logo |
| `canvas` | Warm Canvas | `#F7F4EC` | Page background |
| `surface` | Warm Surface | `#EFEADF` | Alternate sections and panels |
| `white` | Warm White | `#FFFDF8` | Cards, inverse text, the inverse logo |
| `text-muted` | Muted Slate | `#5D6A65` | Secondary copy and metadata on light surfaces |
| `text-inverse-muted` | Light Slate | `#A9B6AD` | Secondary copy on Ink |
| `primary` | Electric Lime | `#DDF86A` | The primary action only (buttons, links on Ink), the keyhole in app icons |
| `mint` | Pale Mint | `#D8F7E8` | Soft feature surfaces and dark-button hover |
| `accent` | Coral | `#FF735C` | The light in the logo; coral details on Ink |
| `accent-strong` | Deep Coral | `#B93A31` | Coral text on light surfaces ("Smart", small accents), focus rings |
| `positive` | Deep Green | `#286F4D` | Check icons and positive states, always with text or an icon |

Derived values are written in CSS, not added to the palette: lines (`rgba(11, 33, 31, 0.14)`), the lime hover (`color-mix` of Lime and White) and translucent overlays on Ink.

### Color usage rules

- Use **Canvas + Ink** as the default pairing and **Ink + White/Canvas** for dark sections.
- Use **Lime + Ink** for the main call to action, and nowhere else on light surfaces.
- The logo's light is always **Coral** (it sits on the Ink keyhole); coral text is **Deep Coral** on light surfaces and **Coral** on Ink.
- Use no more than one saturated colour as the focal point of a component.
- Coral, Lime and Green never become body-text colours.

### Dark theme

Each palette entry also has a `dark` value. `site.js` sets `data-theme="dark"` on `<html>` from the header's sun/moon switch, a temporary preview in the hero demo, a saved choice, or the system setting on the first visit. The sections that are already dark in the light theme (footer, services, CTA card, security card, contact card, service enquiry, brand-guide hero and samples) keep their light-theme tokens, so they look the same in both themes. Text on Lime always uses `--color-on-primary` (Ink).

### Verified contrast pairs

| Foreground | Background | Ratio | Use |
| --- | --- | ---: | --- |
| `#0B211F` | `#F7F4EC` | 15.27:1 | Body and display text |
| `#0B211F` | `#DDF86A` | 14.15:1 | Primary buttons |
| `#0B211F` | `#AEECCF` | 12.54:1 | Soft feature surfaces |
| `#B93A31` | `#F7F4EC` | 5.15:1 | Small accent text and links |
| `#5D6A65` | `#F7F4EC` | 5.14:1 | Muted body copy |
| `#FFFDF8` | `#0B211F` | 16.51:1 | Dark sections |

## 3. Logo

The AbitareSmart **Keyhole mark** is a house drawn in one continuous rounded stroke, with a keyhole for its front door and a coral light glowing inside it. Three elements carry the meaning:

- the **house outline** (Ink): short vertical walls and a softly rounded gable, open at the ground, so the mark reads as a home at every size and never as an arrow or a badge;
- the **keyhole** (Ink): the front door and the promise of security, standing on the same baseline as the walls;
- the **light** (Coral): a home that is lived in and switched on. It is the only accent and the part people remember.

The geometry is pure vector on a 128-unit grid (stroke 11, round caps and joins), so it stays crisp from a 16 px favicon to print. There is no container in the primary mark; tiles exist only for app icons and favicons.

### Source assets

Generate the exports together from the keyhole geometry and `_data/brand_palette.yml` using the local logo generator. Keep the exports in version control. The site draws the same geometry inline with `_includes/brand-mark.html` (header and footer lockup, watermarks on dark cards). Its colours come from CSS: `currentColor` for the house and keyhole, `--mark-light` for the light, which is always Coral.

- Master mark: `assets/img/brand/abitaresmart-keyhole.svg`: 128 viewBox, transparent, Ink + Coral
- Inverse mark: `assets/img/brand/abitaresmart-keyhole-inverse.svg`: White + Coral for Ink surfaces (tight crop)
- App-icon tile: `assets/img/brand/abitaresmart-keyhole-icon.svg`: Ink tile, White house, Lime keyhole, Coral light
- Organisation logo and download: `assets/img/brand/abitaresmart-keyhole-512.png`: master on Canvas
- Social avatar: `assets/img/brand/abitaresmart-keyhole-avatar.png`: 2048 px full-bleed tile
- Share card: `assets/img/brand/social-card.png`: 1200 × 630; the generator redraws its right-hand panel with the mark
- Favicons: `assets/img/favicons/favicon.svg` and `favicon.ico` (16/32/48) use the small tile; `favicon-96x96.png` uses the full tile
- Apple touch icon (180) and PWA icons (192, 512): full-bleed Ink squares; the platforms round the corners, and the mark sits inside the maskable safe zone

### Logo rules

- Minimum digital size: **16 × 16 px** (favicon); prefer **42 px or larger** in layouts. Navigation: **40 px** (34 px on small screens); the crop is tight, so it already matches the wordmark.
- Keep clear space of at least **12.5% of the mark width** on every side.
- Use the Ink mark on Canvas, Surface, White or quiet light imagery, and the inverse (White) mark on Ink.
- At 32 px and below use the small tile: the light dot is dropped and the keyhole turns Lime so it still reads in a browser tab.
- Scale proportionally; never stretch, rotate, outline, add shadows, glows or gradients, or recolour beyond the variants above.
- Keep the wordmark separate and editable as HTML text, "Abitare" plus "Smart" in the accent colour. Do not bake it into the image.

### Construction and colour

The mark uses four palette colours: Ink `#0B211F` for the house and keyhole, Coral `#FF735C` for the light, White `#FFFDF8` for the inverse mark and the house in tiles, and Electric Lime `#DDF86A` for the keyhole in tiles. No other colours, strokes or effects may be added.

Earlier marks (the Portale threshold icon and the generated "Smart Threshold" artwork in `assets/img/brand/abitaresmart-logo-*.png`) are retired and no longer referenced by the site.

## 4. Typography

### Families

- **Manrope** is the primary family for navigation, headings, body text, buttons, and forms.
- **DM Mono** is the technical accent for eyebrows, labels, metadata, counters, and system details.
- Fallbacks: `Helvetica Neue`, Arial, sans-serif for Manrope; monospace for DM Mono.

### Type hierarchy

The root size is `106.25%`: 17 px at the browser default, and it still follows each visitor's own font-size setting (WCAG 1.4.4). All sizes are in `rem`, so they scale with it; pixel values below are at the default.

| Style | Implementation | Guidance |
| --- | --- | --- |
| Display (`--fs-display`) | `clamp(2.6rem, 5.4vw, 5.25rem)` | Home hero only |
| H1 (`--fs-1`) | `clamp(2.3rem, 4.4vw, 4rem)` | Page, service, post and guide titles |
| H2 (`--fs-2`) | `clamp(1.9rem, 3.4vw, 3.25rem)` | Section statements |
| H3 (`--fs-3`) | `clamp(1.4rem, 2.2vw, 2.1rem)` | Large cards, steps, prose H2 |
| H4 (`--fs-4`) | `clamp(1.2rem, 1.5vw, 1.45rem)` | Small cards, prose H3 |
| Lead (`--fs-lead`) | `clamp(1.05rem, 1.35vw, 1.24rem)` | Intro paragraphs |
| Body | `1rem / 1.65` (17 px) | Default reading, method steps |
| UI text | `0.94rem` (16 px) | Navbar links, buttons, text links, card text, footer claim |
| Header button | `0.88rem` (15 px) | The compact "Contattaci" in the navbar |
| Small (`--fs-small`) | `0.875rem` (15 px) | Footer links, social links, captions |
| Label (`--fs-label`) | `0.75rem` (12.75 px), DM Mono | The minimum size anywhere. Uppercase, tracked, concise |

Long text (articles, service pages) is capped at `--measure: 68ch`, about 68 characters per line (WCAG 1.4.8 recommends 80 or fewer). Every text colour pair passes WCAG AA (4.5:1) in both themes; the lowest is muted text on Warm Surface, 4.71:1.

Use only these steps; do not add one-off `font-size` values for headings.

Headings use tight tracking (`-0.045em`) and compact line-height (`1.04`). Body copy should remain relaxed and readable.

### Copy rules

- Prefer sentence case.
- Use uppercase only for short technical labels.
- Avoid jargon unless it helps the customer make a decision.
- Italian and English copy should sound native, not mechanically mirrored.
- Do not place essential text inside images.

## 5. Layout and spacing

- Maximum content width: **1292 px** (`--container`), the same as the header bar. The header bar and the footer content share an inner inset (`--nav-pad`: 16 px, 26 px from 1340 px), so their logos line up.
- Default desktop gutter: **24 px per side**.
- Standard section spacing: `clamp(88px, 10vw, 152px)`.
- Desktop layouts may use a 12-column grid.
- Major compositions collapse to one column below **900 px**.
- Mobile gutters reduce below **680 px**.
- Keep paragraph measure near **60–72 characters** where possible.

Use asymmetric editorial grids for energy, but maintain consistent alignment between headings, copy, media, and controls.

## 6. Shape, borders, and depth

| Token | Value | Use |
| --- | ---: | --- |
| Small radius | `14px` | Compact controls and small cards |
| Default radius | `24px` | Cards and media |
| Large radius | `38px` | Hero media and CTA containers |
| Pill radius | `999px` | Buttons, language switchers, statuses |

Depth should remain quiet:

- Small shadow: `0 12px 35px rgba(11, 33, 31, 0.08)`.
- Large shadow: `0 32px 90px rgba(11, 33, 31, 0.18)`.
- Prefer borders and surface contrast over extra shadows.
- Never stack multiple heavy shadows on one component.

## 7. Components

### Buttons

- **Primary:** Lime background, Ink text, lighter lime on hover. Use a specific label for the action, such as “Parliamo della tua casa” or “Prepara l’email”.
- **Dark:** Ink background, Canvas text; Mint on hover.
- Minimum height: **44 px**; preferred primary height: **54 px**.
- Buttons use pill geometry and a subtle `translateY(-2px)` hover response.
- Every icon-only control must have an accessible name.

### Cards

- Default cards use White on Canvas with a low-contrast Ink border.
- Soft feature cards use Mint or Warm Surface. Reserve Lime for the primary action.
- Dark cards use Ink with White copy; their decoration is a large, faint keyhole mark (`.mark-watermark`) whose light stays Coral.

### Navigation

- Sticky header uses a translucent Canvas surface with blur.
- The active experience relies on spacing and contrast rather than a heavy container.
- Language switching must remain visible and keyboard accessible.
- Mobile navigation must lock page scroll only while open.
- Keep the header visible while following an anchor, including when the link opens another page. Resume automatic hiding on manual downward scrolling.

### Status and focus

- Positive states use Deep Green with a check icon or text.
- Focus rings use a 3 px Accent strong outline with a 3 px offset.
- Never communicate state through color alone; retain iconography or text.

## Content types: guides and projects

- **Guides** (`/blog/`, "Guide" in the menu): tutorials and practical answers. Article layout, can be longer, ends with a link to the related service.
- **Projects** (`/progetti/`, "Progetti" in the menu): real work for real clients. Short and photo-led: cover photo, facts strip (where, solution, year), three highlights, then La richiesta · Cosa abbiamo realizzato · Perché è diverso · Il risultato, and a "Vorresti qualcosa di simile?" card that opens the contact page with the project preselected. No technical how-to.
- **Ideas**: the illustrative cards (AI renderings) are labelled "Idea" and have a separate section on the projects page. Their enquiry links preselect a topic. The homepage features the latest real project.
- Never present an illustration as delivered work, and never publish a client's names or location data: blur names in photos and strip photo metadata.

## 8. Imagery and illustration

- **Icons** use Lucide shapes (lucide.dev, ISC licence). The footer’s X social icon is a custom drawing on the same 24 × 24 grid. Both use a 1.75 stroke, round caps and joins, and the current text colour. Reference the shared sprite in `_includes/icons.html` with `<svg class="icon" aria-hidden="true"><use href="#icon-NAME"></use></svg>`. Use icons instead of text arrows (→ ↓ ←).

- Favor calm, believable interiors with natural light and authentic materials.
- UI mockups should use the same semantic palette as the website.
- Avoid heavy neon filters over photography; saturated color belongs to the interface layer.
- Decorative motifs use the keyhole mark, not rings, signal waves or network nodes.
- Generated imagery must not include text, third-party logos, or imaginary product branding.

## 9. Motion

- Standard interaction duration: **160–220 ms**.
- Large image transitions may use **500–700 ms**.
- Use motion to explain hierarchy or state, not as decoration.
- Keep transforms small: 2 px lift, slight icon rotation, or restrained image zoom.
- Respect `prefers-reduced-motion: reduce`; remove nonessential animation and smooth scrolling.
- Nothing moves on its own in a loop. Motion answers a click or the first appearance of something.
- **Initial load** shows the header, hero, controls and visible content together. The theme icon stays still on refresh.
- **Hero demo widget** (`_includes/home-panel.html`) updates the room photo, tile values and theme together. Use the same filter sequence for every lighting preset so brightness and colour interpolate over 480 ms. Only the header switch saves the theme.
- **Scroll reveal** applies once to cards and headings entering from below the initial viewport. The 420 ms rise is 12 px. Keep focused content visible.
- **Collapsibles** (FAQ, contact process, article contents) animate height and opacity together for 300 ms. One FAQ item stays open at a time.
- **Theme change** reveals the new theme in a circle from the control, over 540 ms on mobile and 700 ms on desktop. The incoming sun or moon rotates into place over 420 ms. Keep ink sections dark throughout and switch instantly with reduced motion.
- **Menu button** folds the three Lucide lines into an X over 320 ms.
- **Contact topics** use the native select with a Lucide chevron. On browsers with customisable pickers, use warm white, the small radius, and a mint selection with a check mark.
- **Arrow nudge**: on hover, arrow icons in buttons and links move 3–4 px in their own direction.
- **Reading progress**: a coral ring around the back-to-top button fills as the page scrolls.
- **Copied**: "Copia indirizzo" swaps its icon for a check mark for 1.8 s.
- **Project photos** zoom gently on hover only when the image links to a case study.

## 10. Localization

- Italian remains the root experience; English lives under `/en/`.
- Every translated page must preserve `lang`, `hreflang`, and `translation_url` relationships.
- Navigation order and component hierarchy remain consistent between languages.
- Allow text containers to expand; never rely on fixed heights for localized copy.
- Validate both languages after any navigation, footer, CTA, or metadata change.

## 11. Accessibility

- Target WCAG 2.2 AA for text and interactive elements.
- Preserve the skip link and visible keyboard focus.
- Use semantic headings in order and descriptive link text.
- Decorative images use empty alt text; meaningful images require localized alt text.
- Interactive targets should be at least **44 × 44 px**.
- Never rely on hover as the only way to reveal essential information.
- Test at 200% zoom and with reduced motion enabled.

## 12. Implementation checklist

Before merging a visual change:

1. Use existing semantic color tokens; do not add isolated hex values without documenting a new role.
2. Check contrast for any new text/background pair.
3. Verify Italian and English routes.
4. Test desktop, tablet, and mobile breakpoints.
5. Test keyboard navigation and visible focus.
6. Confirm reduced-motion behavior.
7. Run `jekyll build` and `git diff --check`.
8. Use a new versioned filename for cache-sensitive CSS or primary brand assets.
