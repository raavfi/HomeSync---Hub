# HomeSync Dashboard Hub — Design System & UI Rules

## 1. Visual Direction
- Aesthetic: Minimalist monochrome dark mode with subtle cool-blue ambient undertones (inspired by refined fintech SaaS dashboards).
- No generic AI-slop: strictly NO purple/neon gradients, NO emojis anywhere in UI text or buttons, NO thick glowing drop shadows, and NO buzzword marketing copy.

## 2. Color Tokens (Tailwind / CSS)
- Main Background: `#09090B` (deep matte obsidian)
- Card Surface (Glass): `bg-zinc-950/60` with `backdrop-blur-xl`
- Border / Rim Light: `border border-white/10` + `shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]`
- Primary Text: `#FFFFFF`
- Secondary / Label Text: `#A1A1AA` (`text-zinc-400`)
- Ambient Glow (Background only): `bg-sky-200/10 blur-[120px] pointer-events-none`
- Status Accents (Strictly for badges/indicators only):
  - Normal / `MATIKAN_KIPAS`: Emerald muted (`text-emerald-400 bg-emerald-500/10 border-emerald-500/20`)
  - Alert / `NYALAKAN_KIPAS`: Rose muted (`text-rose-400 bg-rose-500/10 border-rose-500/20`)

## 3. Typography
- Font Family: Clean sans-serif (`Plus Jakarta Sans` or `Geist`).
- Headings: Tight tracking (`tracking-tight`), clear weight contrast.
- Numeric Data (Temperatures, timestamps, log counts): ALWAYS apply `tabular-nums` so numbers do not shift during 3-second real-time auto-refresh.

## 4. Icons & Layout
- Icons: Thin line-art SVG icons (`Lucide Icons`), consistent `16px–20px` size, monochrome.
- Layout: Responsive (desktop sidebar layout + mobile companion view). Use thin hairline dividers (`border-white/5`) for tables instead of nested boxes.

## 5. Technical Stack & Scope
- Frontend: HTML5, Tailwind CSS, Chart.js (area line charts with minimal gridlines and subtle translucent fills).
- Pages: Landing (`/`), Auth (`/login`), Overview Dashboard (`/dashboard`), Device Management (`/devices`), Telemetry Logs (`/logs`), Settings (`/settings`).