# KESL Engineering & Constructions website

A single-page website: one `index.html`, with every other page (Projects, each project, Map, About,
Careers, Privacy, Terms) drawn by JavaScript.

## Run it

The site must be opened through a web server, not by double-clicking `index.html`
(browsers block the scripts and `api.json` on `file://`).

```
npx serve .
# or
python -m http.server 8000
```

Then open the address shown (for example http://localhost:8000).

To publish, upload every file and folder here to any static web host.

## Pages

| Address | Page |
|---|---|
| `#/` | Home |
| `#/projects` | All listings |
| `#/project/kdc`, `#/project/kdv` | One listing: photos, details, nearby places |
| `#/map`, `#/map/kdv`, `#/map/office` | Satellite map |
| `#/about`, `#/careers`, `#/privacy`, `#/terms` | Company and legal pages |

Old links such as `map.html?property=kdc` redirect to the new pages.

## Update listings

Edit `api.json`. Each property has its price, area, details, nearby places and an `images` list
(paths under `uploads/`). Set `"status": "sold"` to mark one sold. The home page, project pages and
map all read this file.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page: home sections, nav, footer |
| `css/site.css` | The site's own styles (palette, layout, pages, map, animations) |
| `js/app.js` | Router and every page after the home page, the map |
| `js/anim.js` | Animations (off for visitors with "reduce motion" set) |
| `js/legal.js` | Privacy policy and terms text |
| `api.json` | Listings and office data |
| `assets/` | Design system styles and scripts, stock photos (`assets/img/stock`) |
| `uploads/` | KESL's own site and office photos |

The map loads Leaflet and Esri satellite tiles from the internet; fonts come from Google Fonts.
Stock photos in `assets/img/stock` are from Pexels (free to use) and stand in until KESL has its
own photographs of homes.
