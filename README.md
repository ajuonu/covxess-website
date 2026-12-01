# CovXess Group website

Multi-page, installable (PWA) website for CovXess Group, the trading name of CovXess Limited.

Pages: Home, About, The Group (overview), CovXess Consulting, CovXess Technologies, Kodex3, Andrew & Celine Foundation, Services, Industries, Work, Contact.

## Build

    npm install
    npm run dev       # local preview at http://localhost:5173
    npm run build     # production site in dist/ (upload the whole folder to any static host)

## How it is put together

- `*.html` are the pages. Shared parts live in `partials/` (head tags, header, footer, client logos)
  and are stitched in at build time with `<!--@include name-->`. `{{MARK:class}}` inserts the official
  CX logo as inline SVG (white C on dark sections, black C on white sections, red dot and leg).
- `src/main.js` runs the site: loader (home page, first visit), red page-transition curtain, smooth scroll,
  scroll reveals, counters, pinned practices, contact form.
- `src/scene.js` is the three.js 3D logo (loader and home hero). `src/logo-geom.js` holds the traced logo.
- `src/scenes.js` draws the animated Nigerian scenes (Abuja, Lagos, boardroom, Kodex3 class, dashboards,
  and the Nigeria office map). Elements with `data-photo` also load an Unsplash photo on top, with a slow
  Ken Burns move and a red grade. If the photo can't load, the animated scene shows instead.
- `public/` holds the manifest, service worker and icons.

## Before launch

- Wire the contact form to a real inbox or CRM (it currently opens the visitor's email app to info@covxess.com).
- Add street addresses for the Lagos, Port Harcourt and Aba offices on the Contact page.
- Replace Unsplash photos with CovXess's own photography when available.
- Confirm client-name clearance for the logo strip.
