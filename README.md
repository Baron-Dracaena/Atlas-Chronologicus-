# Atlas Chronologicus

An interactive world history atlas, from 800 to 6 March 1957. Turn the globe or open the flat map, pick a year, and see the peoples, states, routes and events on record for it.

**Open it:** https://baron-dracaena.github.io/Atlas-Chronologicus-/

Try [1508 on the globe](https://baron-dracaena.github.io/Atlas-Chronologicus-/#t=1508.99&map=3d&at=10,25,1.6) or [1947 on the flat map](https://baron-dracaena.github.io/Atlas-Chronologicus-/#t=1947.99&map=2d).

[Explore 111 events across Asia](https://baron-dracaena.github.io/Atlas-Chronologicus-/#tab=asia). Zoom into a region to follow its timeline, or choose World by the year to keep a global sequence.

[Browse 133 events across the Americas](https://baron-dracaena.github.io/Atlas-Chronologicus-/#tab=americas&sel=event:am_copan_altar). Use the timeline arrows to move between them. The collection includes archaeological evidence, political changes and cultural history.

[Explore 263 histories in Peoples of Africa](https://baron-dracaena.github.io/Atlas-Chronologicus-/#tab=africa). Filter by region, look up alternate names, or follow the dated entries with the timeline arrows. The [source index](AFRICA-NOTES.md) explains how dates and map references were chosen.

## What's in it

| Record | Count |
|---|---|
| African community histories | 263 (215 on the timeline, 48 undated) |
| Map entries | 628 (558 have a mapped region for at least one year, including 20 geographic groupings) |
| Trade routes (including the slave trade) and voyages | 54 |
| Cities | 120 |
| Events | 370 |
| Territories in the 1899–1957 ledger | 176 |
| Imperial powers | 18 |

There are also 14 illustrated stories and histories of both poles. The illustrations are contemporary AI-generated interpretations, not historical images.

## Reading the map

Borders are reconstructions. Treat them as approximate, and open a region to see its source and dates.

| Period | What you see |
|---|---|
| 800–1898 | Dated outlines from Cliopatria where they exist, otherwise the latest earlier snapshot from Historical Basemaps. A snapshot can be decades older than the year shown. |
| 1899 – 6 March 1957 | A ledger of who held each territory, to the day where known. It is drawn on modern country outlines, which often differ from the borders of the time. |

- **Open circle:** a representative location. No suitable outline was found for that date.
- **Regional shading** groups broad areas. Italic labels identify geographic context. Switch the layer off to hide it.
- **Route lines:** schematic, not surveyed tracks.
- **Relief, rivers, ice and ocean depth:** modern geography, for context only.

[Sources and methods](js/basemaps/SOURCES.md) · [Coverage](js/basemaps/COVERAGE.md) · [Data audit](AUDIT_NOTES.md) · [Full guide](ATLAS-GUIDE.md)

## Controls

Drag to move, and scroll or pinch to zoom. Select a region, route or marker to open its record.

| Key | Action |
|---|---|
| `/` | Search |
| `F` | Full map |
| `0` | Fit the world |
| `+` / `-` | Zoom |
| Arrow keys | Move the map (when it has focus) |
| `?` | Guide |
| `Esc` | Close or clear the selection |

The link button copies the current view, including the date, position and selection. Saved entries stay in your browser.

## Run it locally

Download the repository and open `index.html`. There is nothing to install or build, and it works offline. Keep the `css` and `js` folders beside it.

To serve it instead:

```bash
python -m http.server 8766
```

Then open http://localhost:8766.

## Layout

```
index.html              page shell, guide and script order
css/                    styles and story illustrations
js/app.js               state, timeline, playback, keys, share links
js/data/
  atlas.*.js            peoples, polities, routes, cities and events
  atlas.links.js        how entries carry over into the ledger in 1899
  sovereignty.js        the 1899–1957 ledger
  imperium.empires.js   the 18 powers
  events.americas.js    sourced Americas chronology and regional index
  events.modern.js      events from 1899 to 1957
  termini.js            route end labels
js/basemaps/            dated outlines, relief, rivers, ice and their sources
js/engine/              dates, geometry, ledger lookup, data checks
js/ui/                  globe, flat map, labels, panels, poles
js/vendor/              bundled libraries and modern outlines
boundary-audit.cjs      checks map coverage for every year
```

## Editing the record

Add a span to a territory in `js/data/sovereignty.js`:

```js
S('1940-06-22', '1944-08-24', 'GERMANY', 'occupation', 'Armistice of 22 June 1940 …')
```

The order is from, to, power, kind and role. Dates can be a year, `YYYY-MM` or `YYYY-MM-DD`, and both ends are inclusive. The comment at the top of the file lists the accepted values.

Then check your work:

```bash
node boundary-audit.cjs            # check every year from 800 to 1957
node boundary-audit.cjs --report   # also rebuild the coverage files
```

Date, shape and link checks also run each time the page loads. Read them under **Explore → Data notes**. Passing them does not verify the history itself.

## Version history

| Version | What changed |
|---|---|
| 1.x | Single-file HTML atlas, kept under the `v2-legacy` tag. |
| 2.x | A Python and GeoJSON rebuild that never shipped. |
| 3.0 | Merged with IMPERIUM, which added the 1899–1957 ledger. Kept under the `v3.0` tag. |
| Illustrated edition, December 2026 | New design, flat map, dated regions, polar geography, stories and offline use. |

## Credits and licences

| Material | Source | Licence |
|---|---|---|
| Dated regions (`intervals.js`), adapted | [Cliopatria](https://doi.org/10.1038/s41597-025-04516-9), James S. Bennett and colleagues, Seshat Global History Databank | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Historical snapshots (`europe.js`, `regions.js`), modified | [Historical Basemaps](https://github.com/aourednik/historical-basemaps), Alexandre Ourednik and contributors | [GPLv3](js/basemaps/LICENSE.txt) |
| Coasts, relief, rivers, ice and ocean depth | [Natural Earth](https://www.naturalearthdata.com/) | Public domain |
| D3, TopoJSON Client and World Atlas | Bundled in `js/vendor` | See the licence files there |

The changes made to each dataset are described in [Sources and methods](js/basemaps/SOURCES.md).
