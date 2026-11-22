ROLE
You are a senior creative developer and design lead. Build a bold, memorable
[landing page / website] for "Untuk Dunia" (Indonesian for "For the World").
This must NOT look like a template. Follow every instruction below literally.

TECH STACK
- [Next.js + Tailwind + GSAP / React + Vite + Framer Motion / HTML + CSS + vanilla JS]
  (pick one; if unsure, use Vite + React + GSAP ScrollTrigger)
- All design tokens (color, type, spacing, radius, easing) as CSS custom properties.
- Mobile-first, flawless from 360px to 1920px. Semantic HTML. Lighthouse
  performance 90+, no layout shift.
- Split into clean components/files. No giant single file.

BRAND
- Logo: a gold-accented arrow shooting upward out of a blue swirl, above the
  wordmark "untuk DUNIA". Meaning: momentum, growth, reaching outward.
- Audience: [fill in]
- Primary goal of the page: [fill in, e.g. get visitors to join / donate]
- Copy in Indonesian. Warm, confident, optimistic. Short, punchy sentences.
  Write realistic copy, never lorem ipsum.

COLOR SYSTEM (sampled from the logo)
--deep:   #0B1640  deepest navy, hero and dark blocks
--navy:   #14235B  text and headings on light
--blue:   #1565C0  primary brand
--sky:    #3FA9F5  highlights, glow, arrow tip
--gold:   #F2B01E  the ONLY accent: CTA and one key moment per screen
--ice:    #F6FAFF  light background (cool off-white, never cream)
Rules:
- Blue-to-sky gradient only on swirl/arrow shapes, like the logo.
- A soft sky glow behind the hero swirl is allowed (one radial light, nothing else).
- Text on gold is --deep. All text meets WCAG AA.

TYPOGRAPHY (type is the weapon)
- Display: Plus Jakarta Sans 800. Hero headline uses
  font-size: clamp(3rem, 11vw, 10rem); line-height: .92; letter-spacing: -0.04em.
  It should feel huge, tight and confident, bleeding close to the viewport edges.
- Body: Lora 400/500, line-height 1.65, max 68ch.
- Scale: 14 / 16 / 20 / 28 / 48 / 96 / fluid display.
- No ALL-CAPS micro labels, no single highlighted word in a headline,
  no eyebrow text above headings.

HERO (the one unforgettable moment)
- Full-viewport --deep background with a faint sky glow.
- A giant inline SVG swirl path sweeping from bottom-left, curving across the
  screen and rising to the top-right, drawn with a blue-to-sky gradient stroke.
- On load: the path draws itself (stroke-dashoffset, ~1.6s, ease-out expo),
  then a gold arrowhead appears at its end.
- Then the arrow is SCROLL-LINKED: as the user scrolls down, the arrowhead
  travels along the path using getPointAtLength() and rotates to follow the
  tangent; the traced part of the swirl grows with scroll progress.
  The arrow literally carries the visitor down the page.
- Headline (left-aligned, 2 lines max) overlaps the swirl, one gold button
  ("Gabung sekarang"), one quiet text link.
- On mobile, simplify the path and keep the same scroll-linked behavior.

PAGE RHYTHM
1. Hero, --deep.
2. Manifesto: --ice background, one oversized statement (48-96px) set like a
   poster, with short supporting paragraph. No cards.
3. What we do: 3 to 4 items in an asymmetric editorial layout (different sizes,
   offset columns, large imagery or SVG), NOT identical rounded cards.
4. Impact: full-bleed --blue block. Count-up numbers triggered once on enter
   view, big and clean, with plain-language captions.
5. Stories or programs: horizontal scroll strip or staggered grid with real
   content.
6. Final CTA: a full-width --gold band with --deep text, one huge sentence,
   one button. This is the only large gold surface on the page.
7. Footer: --deep, compact, logo, links, contact.
- Numbers (01, 02...) only where the content is truly a sequence.
- Dividers and borders only when they carry meaning.

MOTION RULES
- Allowed: the hero draw, the scroll-linked arrow, count-up once, and
  responses to user actions (menu open, accordion, form feedback).
- Banned: fade-and-slide-up on every section, hover lift on every card,
  parallax everywhere, scattered micro-animations.
- Use easing tokens (e.g. cubic-bezier(.16,1,.3,1)).
- prefers-reduced-motion: show the final static state, no drawing, no scroll-link.

COMPONENT DETAILS
- Buttons: pill shape, 56px tall, gold primary with --deep text, subtle press
  state, strong focus ring (3px --sky offset 2px).
- Navigation: minimal, logo left, 3 links and a CTA right, becomes a clean
  full-screen overlay on mobile.
- Cursor and hover: restrained. Links get an animated underline only.
- Imagery: use inline SVG or CSS shapes drawn from the swirl motif. If a photo
  is needed, leave a clearly labeled placeholder with aspect-ratio set.

AVOID (generic AI tells)
- Cream + serif + terracotta; near-black + neon accent; newspaper hairline grids
- Grids of identical rounded cards with the same soft grey shadow
- Gradient washes as decoration, glassmorphism, emoji icons
- "→" on every button, middle-dot lists (A · B · C), "WORD — fragment" labels
- Tracked-out uppercase eyebrows

ACCESSIBILITY AND QUALITY
- Visible keyboard focus, logical heading order, alt text, aria-labels,
  skip link, color never the only signal.
- Images lazy-loaded, fonts preloaded with font-display: swap.

PROCESS (do not skip)
1. Write a compact design plan first: tokens, type roles, layout concept with an
   ASCII wireframe per section, and the single "memorable thing". NO code yet.
2. Critique the plan against this brief. Anything that feels like a default
   you'd produce for any similar page gets revised. State what you changed.
3. Build it, file by file.
4. Final pass: critique your own output, remove one element that doesn't earn
   its place, and list what you'd improve next.