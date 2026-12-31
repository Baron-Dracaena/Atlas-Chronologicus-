# Atlas Chronologicus · illustrated edition

Open **index.html** locally in a modern browser. Keep the css and js folders beside it. All runtime libraries, maps and illustrations are included. Reading external references requires a connection.

## Exploring

* Choose **Go to region → Europe** or narrow the view to the British Isles, Central Europe, Iberia, Italy or the Balkans. Scroll or pinch to zoom. Drag to rotate the globe or pan the Equal Earth map. Use **0** to reset the camera and **F** to expand the map.
* Press **/** to search. Typing searches across years within the selected category. Clear the field to restore the date filter. Bookmark entries to save them in this browser. Share copies the current URL including the date, projection, camera and selection. A local file link only works where that file exists.
* Choose **Americas · events** or open `index.html#tab=americas` to browse 133 events across all years. The arrows follow this collection. Search includes place names and event text. Open an entry to see its map reference and linked sources where available.
* Choose **Asia · events** or open `index.html#tab=asia` to browse 111 entries across West, Central, South, Southeast and East Asia. New entries have sources and a place reference. Approximate periods use a representative year on the slider. Approximate dates use **c.** and broad regional events use representative map points. The map cursor can show a calendar day even for a year-only record. Use the date in the entry for historical precision.
* Choose **Peoples of Africa** or open `index.html#tab=africa`. Select a region or search for a name such as Imazighen, a place such as Old Dongola, or a subject such as iron. Select a violet pin or a row to open its history, sources, nearby entries and related states. Hide the pins with **Layers → Peoples & states**.
* The [African collection](AFRICA-NOTES.md) contains 263 profiles, including 215 with timeline positions and 48 without secure dates. Arrows follow dated histories in the chosen region. The year filter uses the timeline position for a broad period. Each card shows the precision the evidence supports. Selecting an undated card leaves the map year unchanged.
* Enter a year, scrub the timeline, or step through the chronicle. Year selection normally shows 31 December. Event records can place the cursor earlier in a year. The timeline ends on 6 March 1957.
* The timeline menu follows the centre of the map at regional zoom. On narrow phones ↻ indicates automatic selection. Choose World or pin another region to keep the sequence while moving the map. The geographic divisions are approximate. A collection selected in Explore has its own sequence until you switch or choose another timeline region.
* The reader contains 14 illustrated stories. Pick a title from the menu between the arrows. Its date identifies the story. The large date on the timeline identifies the map. Use **Explore** in a story to travel to its period. Illustrations are contemporary AI-generated interpretations.
* The globe and flat map use the same vector layers. The globe projects spherical coordinates orthographically. Coastlines use Natural Earth via World Atlas at 1:110m, switching to 1:50m on closer views. Click a route to read its story, then select a named end to center it.

## Interpreting the map

The atlas has at least one mapped region for 558 of 628 catalogue entries, including 20 broad geographic groupings. Use **Layers → Regional shading** to hide those groupings. Italic labels identify them on closer views. Shaded areas can include many independent communities. Dates on the map buttons describe source coverage, which can have gaps. Select a region to see its source date. Cliopatria intervals take priority, followed before 1899 by 21 reference snapshots. A snapshot can predate the selected year by decades. An open circle is a representative location. Where another date has a mapped region, the entry offers a button to visit it. Soft shading indicates approximate coverage. From 1899 the separate ledger uses modern reference outlines for orientation.

Choose **Go to region → Arctic** or **Antarctica** and select the compass rose to read a polar history. The same stories are available through Help. Use **Layers → Relief, rivers & ice** to toggle modern physical context, including two ocean depth contours.

[Sources and licenses](js/basemaps/SOURCES.md) · [1508 evidence review](js/basemaps/COVERAGE.md) · [Annual coverage](js/basemaps/coverage.csv)

The 54 route records have 64 named ends. Some indicate regional locations, hypotheses or partial tracks. Dotted and solid lines are schematic. Nearby entries are suggested by geographic proximity alone.

## Verification

The index contains 628 map entries including overlays and geographic context, 54 routes, 120 cities, 370 events, 176 territories and 18 powers. The in-app **Data notes** check inspects dates, shape validity and links. Its 27 informational notices identify missing modern records or coverage limits. Passing the structural checks does not authenticate all historical claims.

The Americas update was checked in Edge by opening every regional entry on the globe and flat map, then at a phone viewport of 375 × 780. The checks compared each selection with its catalogue date, title, camera position and source link count. They also exercised search, adjacent entries and reloading a dated link. These tests check the interface. Publisher availability varies.

Earlier checks in headless Edge covered the original 924 record renderers, the reference layers, saved event reload, playback, region navigation, both projections and layout widths from 320 to 1860 CSS pixels. Touch gestures still warrant a physical-device check.

Run `node boundary-audit.cjs` from the atlas folder to check every year. Adding `--report` regenerates the coverage files.
