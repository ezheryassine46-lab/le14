# Café Le 14 — Digital Menu & Table Ordering (Phase 1)

Pure frontend, mobile-first demo of the Café Le 14 menu and table-ordering
flow. No backend, no auth, no `/admin` page — this phase is UI and
architecture only, built so Firebase can be plugged in later without
touching any component.

## Stack

- React 18 + Vite
- Tailwind CSS
- `IBM Plex Sans Arabic` + `Cormorant Garamond` (Google Fonts), full RTL layout

## Getting started

```bash
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

To build a production bundle:

```bash
npm run build
npm run preview
```

## Structure

```
src/
  data/sampleMenu.js       # static demo menu, matches the Firestore schema this will migrate to
  services/menuService.js  # getMenuItems() / submitDemoOrder() — the ONLY file to touch when wiring Firebase
  hooks/useCart.js         # cart state, persisted to localStorage
  components/
    Header.jsx             # logo + table selector (طاولة 1–20)
    CategoryBar.jsx         # sticky category tabs + search
    MenuSkeleton.jsx        # loading state while getMenuItems() resolves
    MenuRow.jsx              # menu item row with option pills + qty stepper
    CartDrawer.jsx           # bottom cart bar + slide-up confirm sheet
  App.jsx
```

## Phase 2 (not built here)

- Swap `menuService.js` internals for real Firebase/Firestore reads & writes
- Add `/admin` management page
- Add auth
