---
name: Company Tracker
description: Internal operations dashboard for a founder-operator — archival, precise, built for the hundredth daily glance.
colors:
  unbleached-paper: "#fafaf9"
  ledger-white: "#ffffff"
  ghost-rule: "#f5f5f4"
  ruled-line: "#e7e5e4"
  pencilled-note: "#a8a29e"
  deep-ink: "#292524"
  charcoal-ink: "#1c1917"
  signal-green: "#34d399"
  alert-red: "#dc2626"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.1em"
rounded:
  card: "1rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "10px"
  md: "24px"
  lg: "40px"
components:
  card:
    backgroundColor: "{colors.ledger-white}"
    rounded: "{rounded.card}"
    padding: "24px"
  ai-panel:
    backgroundColor: "{colors.charcoal-ink}"
    rounded: "{rounded.card}"
    padding: "20px 24px"
  tab-active:
    textColor: "{colors.charcoal-ink}"
    padding: "10px 20px"
  tab-inactive:
    textColor: "{colors.pencilled-note}"
    padding: "10px 20px"
  progress-track:
    backgroundColor: "{colors.ghost-rule}"
    height: "4px"
    rounded: "{rounded.full}"
  progress-fill:
    backgroundColor: "{colors.pencilled-note}"
    height: "4px"
    rounded: "{rounded.full}"
  progress-fill-alert:
    backgroundColor: "{colors.alert-red}"
    height: "4px"
    rounded: "{rounded.full}"
  metric-value:
    textColor: "{colors.charcoal-ink}"
    typography: "{typography.headline}"
---

# Design System: Company Tracker

## 1. Overview

**Creative North Star: "The Operations Ledger"**

The system behaves like a ruled accounting ledger printed on warm paper: entries are organized by type, numbers are protagonists, and every piece of chrome exists to separate entries — not decorate them. The founder opens it the same way they would open a physical ledger: oriented, time-pressured, already context-loaded. The interface responds by getting out of the way.

Depth is tonal, not physical. Surfaces are flat; depth is expressed through background differentiation (Unbleached Paper beneath Ledger White cards) and ink weight (Pencilled Note labels subordinated to Deep Ink values). Nothing lifts, nothing glows, nothing pulses — except the single Signal Green indicator on the AI panel, which earns its animation precisely because everything else is still.

This system explicitly rejects the aesthetics it was built to replace: Stripe's polished brand-friendliness, Notion's configurable-for-anyone chrome, gradient hero cards, glassmorphism, pastel SaaS palettes (lavender, mint, peach), onboarding tooltips, empty-state mascots, and dark-mode "developer tool" posturing. This is light, paper-like, archival.

**Key Characteristics:**
- Warm stone neutrals only; two semantic interruptions (green for live signal, red for distress)
- No shadows — depth through tonal layering and ruled borders alone
- Typography sets hierarchy; color never does
- Labels are uppercase tracking-widest column heads; values stand alone, no units unless ambiguous
- Every affordance exists because it was needed; nothing is spare and earned

## 2. Colors: The Ledger Ramp

A single warm-grey ramp from Unbleached Paper to Charcoal Ink, with two semantic colors that appear only in prescribed roles. Color communicates state — never hierarchy.

### Primary
- **Charcoal Ink** (`#1c1917`): All primary text, active navigation and tab states, the AI panel's inverted surface. The system's deepest ink.

### Neutral
- **Unbleached Paper** (`#fafaf9`): Page background. Warm, slightly off-white — the ledger's cover stock.
- **Ledger White** (`#ffffff`): Card surfaces. One step brighter than the page, creating quiet depth without shadow.
- **Ghost Rule** (`#f5f5f4`): Progress track backgrounds, faintest internal dividers. Like faint pre-printed lines on ledger paper.
- **Ruled Line** (`#e7e5e4`): Card borders, sidebar rule, tab bar underline. The primary separation element.
- **Pencilled Note** (`#a8a29e`): Secondary labels, tab labels at rest, progress fill at normal utilization. Subordinated but legible.
- **Deep Ink** (`#292524`): List item content text. Between Pencilled Note and Charcoal Ink — body copy weight.

### Semantic
- **Signal Green** (`#34d399`): AI panel live indicator. One element. One screen. Nowhere else.
- **Alert Red** (`#dc2626`): Budget-at-capacity warnings, error states. Appears only under distress conditions.

### Named Rules
**The One Signal Rule.** Signal Green is used on exactly one element per screen — the AI panel's live indicator. Its rarity is the signal. Signal Green appearing anywhere else means the signal has failed.

**The No-Color Hierarchy Rule.** Color never communicates importance or urgency beyond the two semantic roles. Typography does. Do not introduce color to distinguish "more important" from "less important" content.

## 3. Typography

**Font:** system-ui, -apple-system, sans-serif (platform native; no web fonts)

No custom typeface. The platform's native sans-serif renders crisply at small sizes, carries zero brand personality of its own, and loads instantly. Importing a web font would introduce the kind of "designed aesthetic" this instrument-grade tool deliberately avoids.

**Character:** Hierarchy is established entirely through weight and size contrast. The label-to-value jump (11px uppercase to 30px semibold) is the primary typographic statement on every screen.

### Hierarchy
- **Headline** (600, 1.875rem/30px, line-height 1.1, tracking -0.02em): Metric card values. Tabular-nums always.
- **Title** (600, 1.25rem/20px, line-height 1.3, tracking -0.02em): App name, major section titles.
- **Body** (400, 0.875rem/14px, line-height 1.5): List items, client names, project names, alert descriptions.
- **Label** (500, 0.6875rem/11px, line-height 1, letter-spacing 0.1em, UPPERCASE): All card titles, section headers, eyebrow text, tab labels. Always uppercase. Always tracking-widest.

### Named Rules
**The Tabular Nums Rule.** Every numeric value — currency, hours, percentages, counts — uses `font-variant-numeric: tabular-nums`. Columns of numbers must align. No exceptions.

**The Label Doctrine.** Labels are declarative noun phrases in uppercase. Never verbs, never second person, never explanations. "CASH BALANCE" not "Your current balance". "UNINVOICED WORK" not "Work to be invoiced".

## 4. Elevation

This system is flat by design. No `box-shadow` is used anywhere. Depth is expressed through three mechanisms only:

1. **Background tiers:** Unbleached Paper (`#fafaf9`) is the page. Ledger White (`#ffffff`) is the card surface. The one-step lightness difference is sufficient.
2. **Border lines:** Ruled Line (`#e7e5e4`) separates cards from the page. Ghost Rule (`#f5f5f4`) separates items within a card — faint, like pre-printed grid lines on ledger paper.
3. **Color inversion:** The AI panel (Charcoal Ink surface on Unbleached Paper page) is the only high-contrast depth in the system. It achieves lift through inversion, not shadow.

### Named Rules
**The Flat-By-Default Rule.** No component uses `box-shadow` at rest or on hover. If depth is needed, use a border or a background tier. If neither solves the problem, the component needs rethinking — not a shadow.

**The Inversion Rule.** The AI panel is the only dark surface. Do not introduce a second inverted surface. The contrast is meaningful precisely because it is singular.

## 5. Components

### Cards
Spare and earned: a rounded border on a white surface. The only affordance is containment.
- **Corner Style:** Gently curved (1rem radius)
- **Background:** Ledger White (`#ffffff`)
- **Border:** 1px Ruled Line (`#e7e5e4`)
- **Shadow:** None
- **Internal Padding:** 24px (content area); CardHeader uses 24px horizontal, 24px top, 16px bottom
- **CardTitle:** Label-weight (11px uppercase tracking-widest) in Pencilled Note (`#a8a29e`)
- **Nesting:** Prohibited. Never place a Card inside a Card.

### AI Panel
The system's only dark surface. Earns its contrast because it is singular.
- **Corner Style:** 1rem radius (matches cards)
- **Background:** Charcoal Ink (`#1c1917`)
- **Border:** 1px Charcoal Ink (flush; invisible at rest)
- **Padding:** 20px vertical, 24px horizontal
- **Live Indicator:** 8x8px Signal Green circle; pulsing ring (`animate-ping`) while loading only — stops when complete. Stillness is the confirmation.
- **Label:** Pencilled Note, 11px uppercase tracking-widest
- **Brief Text:** Ruled Line (`#e7e5e4`), 14px, list of bullet items
- **Error State:** Red surface (`border-red-200 bg-red-50`), red label and text

### Navigation (Sidebar)
No background, no border, no rounding. Plain text buttons in a fixed-width panel.
- **Sidebar Width:** 208px; 40px vertical padding, 24px horizontal
- **Active:** Charcoal Ink, weight 500
- **Inactive:** Pencilled Note
- **Hover:** stone-700 (`#44403c`)
- **Transition:** `transition-colors duration-150`

### Tabs
Bottom-border underline pattern. No background highlight, no pill, no rounded selection.
- **Active:** `border-b-2 border-stone-900 text-stone-900`
- **Inactive:** `border-b-2 border-transparent text-stone-400`, hover `text-stone-700`
- **Tab Bar Container:** `border-b border-stone-200` — the ruled line tabs sit on
- **Count Badge:** Pencilled Note when active; stone-300 when inactive
- **Focus:** `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900`
- **Keyboard:** Full ArrowLeft/ArrowRight/Home/End roving tabindex

### Progress Bars
A ruled line, not a bar. The height is a constraint.
- **Height:** 4px exactly. Never thicker.
- **Track:** Ghost Rule (`#f5f5f4`), `rounded-full`, `overflow-hidden`
- **Fill (normal):** Pencilled Note (`#a8a29e`)
- **Fill (≥90% budget utilization):** Alert Red (`#dc2626`)
- **Fill Transition:** `transition-all duration-500`
- **Alert Text:** Below the bar; 11px semibold, Alert Red; declarative — "Budget at capacity — pause new work"

### Metric Cells
The primary readout pattern. Headline number with label above and meta below.
- **Label `<dt>`:** Label weight (11px uppercase tracking-widest), Pencilled Note, `margin-bottom: 16px`
- **Value `<dd>`:** Headline weight (24–30px semibold, tracking -0.02em), Charcoal Ink, `font-variant-numeric: tabular-nums`
- **Meta `<dd>`:** 12px medium; color is semantic (Pencilled Note for neutral, Alert Red for critical, Emerald for healthy runway)
- **Container:** Inside a Card with 24px padding; no header, no CardTitle — the label IS the header

### Entrance Animation
New page sections animate in with `fade-up`: `opacity: 0; transform: translateY(10px)` to `opacity: 1; transform: translateY(0)`, 380ms, `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out). Children stagger by 80ms. Disabled via `prefers-reduced-motion`.

## 6. Do's and Don'ts

### Do:
- **Do** use `font-variant-numeric: tabular-nums` on every numeric value, without exception.
- **Do** keep progress bars at exactly 4px height. The constraint is the design.
- **Do** express depth through background tiers (stone-50 page, white card) and border lines alone.
- **Do** write labels as declarative uppercase noun phrases: "CASH BALANCE", "MONTHLY BURN".
- **Do** use Signal Green only for the AI live indicator.
- **Do** use Alert Red only for distress states: budget exceeded, errors, overdue items.
- **Do** apply the `fade-up 380ms cubic-bezier(0.16, 1, 0.3, 1)` stagger animation to new page sections.
- **Do** use 150ms transitions on hover color changes; 500ms on progress fill width.
- **Do** use the inversion (dark surface) exclusively for the AI panel.

### Don't:
- **Don't** add `box-shadow` to any component. This system is flat.
- **Don't** use Signal Green (`#34d399`) on anything other than the AI live indicator.
- **Don't** introduce new accent colors. No purple, amber, blue, teal, or any addition to the stone ramp.
- **Don't** nest cards inside cards. Prohibited outright.
- **Don't** use `border-left` or `border-right` greater than 1px as a colored accent stripe.
- **Don't** use gradient text (`background-clip: text` with a gradient). Single solid color only.
- **Don't** use glassmorphism (backdrop-filter blur) or blurred backgrounds.
- **Don't** use dark mode as the default — this is light, paper-like, archival.
- **Don't** add onboarding tooltips, empty-state mascots, or marketing copy ("Welcome back!", "You're all caught up!").
- **Don't** reference Stripe Dashboard, Linear, Vercel, Notion, or Airtable aesthetics — this is an operator instrument, not a product marketplace.
- **Don't** use pastel SaaS palettes (lavender, mint, peach). The palette is stone-only.
- **Don't** use decorative icons, 3D charts, donut charts, or animated chart reveals.
- **Don't** animate CSS layout properties. Animate `color`, `opacity`, `transform`, and `width` on fills only.
