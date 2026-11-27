# Mitti design system

Shape, structure and type follow [toyto.de](https://toyto.de). Colours, photography, illustrations and copy are Mitti's own.

## What comes from the reference

| Toyto | Mitti |
| --- | --- |
| Full-width geometric wordmark above a wide photo | `Wordmark` in `src/components/Art.tsx`: "mitti" built from kiln arches, slabs and circles |
| One grotesk family (Labil Grotesk, commercial) | **Schibsted Grotesk** (Google Fonts, free): closest open match with true italics |
| Italic letters mixed into headlines ("No pl*a*y") | `<Wob>` helper: letters in `{braces}` render italic, e.g. `N{o} m{u}d` |
| Staggered two-line mission headline + small copy bottom-left | Mission section ("No mud — no mug") |
| Half-and-half colour panel + photo | Terracotta split panel ("Thrown by hand") |
| Words scattered across a 12-column grid | "What will you fill?" |
| Square category tiles, `(01)` number + title top-right, "Explore →" bottom-left | Same, 2×2 on desktop, stacked on phones |
| Line drawings beside headlines | Precise outline illustrations of thrown vessels (still life, dipped jug, cup and saucer, wheel), generated from half-profiles with rim ellipses and throwing rings; each traces itself once on scroll |
| Catalogue: sticky category list left, square product grid, name + price only | Same, plus sort and stock flags |
| Round sticker on product photos | Rotated terracotta "New / Set / Pair" stamp |
| Sharp rectangles everywhere, hairline footer | No border radius except circles; 1px hairlines |

## Tokens (`src/index.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f4ece0` | Page (porcelain cream) |
| `--surface` | `#e9dece` | Photo placeholders, summary panel |
| `--ink` | `#1c1915` | Text, wordmark, buttons, line art |
| `--muted` | `#5d554c` | Secondary text (6:1 on bg) |
| `--tan` | `#cdb9a1` | Announcement bar |
| `--clay` | `#a8451f` | Split panel, stamps, focus ring, button hover |
| `--on-clay` | `#fbf3e8` | Text on clay (≈5:1) |

Type: display 600 weight, tracking −0.05em, line-height 0.95. Body 17px / 500. Leads 19–22px / 1.18.
Spacing: 48px gutter (16px on phones), 48px tile gaps, 120–160px between home sections.

## Rules
- No rounded rectangles, no shadows, no gradients except the legibility scrim on tiles.
- Hover = italic text, or a 3–4% photo zoom. Buttons go ink → clay.
- All motion is disabled under `prefers-reduced-motion`.
- Touch targets ≥ 44px; visible labels on every form field; errors sit under their field.
