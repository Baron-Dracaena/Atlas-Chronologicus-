# Map sources

[Coverage audit and 1508 review](COVERAGE.md) · [Counts for each year](coverage.csv)

## Dated historical regions

James S. Bennett and colleagues, [Cliopatria](https://doi.org/10.1038/s41597-025-04516-9), Seshat Global History Databank, [source version 04b4e06](https://github.com/Seshat-Global-History-Databank/cliopatria/tree/04b4e06bb4cce4f4834a057efbd23d4453619256), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adapted intervals.js contains 3,376 selected interval records for 203 catalogue identities. Changes include editorial name matching, exclusion of ambiguous and sparse matches, geometry repair, simplification with a tolerance of 0.012 degrees, coordinate rounding to four decimals, ring orientation and polygon deduplication. For Spain before 1516, the crowns of Aragon and Castile are combined only during overlapping documented intervals. Source years are inclusive. An interval indicates the resolution of this dataset. Control may have varied within it.

The map first checks that the entry is active, then looks for a matching Cliopatria interval. In its absence the snapshot rules below apply. An earlier interval is never stretched to fill a gap. Historical overlays after 1898 remain separate from the country ledger of changes in rule. The coverage audit counts catalogue entries, excluding ledger country polygons.

For 1508 the Kalmar Union cannot supply a separate Danish or Norwegian boundary. The wider Livonian confederation cannot establish the extent of the Order alone. A 1492 reconstruction in the Americas may be viewed by changing the date. It is not projected into 1508. The atlas keeps these and other unresolved cases as representative points.

## Historical snapshots

[Historical Basemaps](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f/geojson) by Alexandre Ourednik and contributors supplies the world_YEAR.geojson layers. The modified extracts in europe.js and regions.js are distributed under [GNU GPL version 3](LICENSE.txt). Both files contain editable longitude and latitude arrays grouped by reference year and catalogue ID. Coordinates are rounded to four decimal places. The European extract corrects the spelling of Brittany. The other extract retains the matched source names under `source`.

Together these two files include 998 entry and year combinations for 203 distinct entries in 21 layers. The atlas looks up the latest layer at or before the selected date through 1898. Only active entries appear. A missing match in that layer stays a location marker, even if another year has a polygon. From 1899 the separate records of rule use modern country outlines for orientation. For the Thule entry, selected northern components of the 1279, 1300, 1400 and 1500 layers show a generalised archaeological distribution. See the [National Museum of Denmark](https://natmus.dk/organisation/forskning-og-kulturarv/nyere-tid-og-verdens-kulturer/etnografisk-samling/arktisk-forskning/prehistory-of-greenland/thule/) for the chronology.

The mappings are editorial correspondences. A source name may cover only part of the identity or period described by an entry. The drawings are schematic, may overlap and do not settle territorial disputes. The renderer clips the snapshot polygons to modern coastlines and gently rounds angular joins while retaining shared junctions. In regions.js the largest exterior ring must have at least eight coordinates. Rings below 30 coordinates and entries classed as peoples receive softer shading. These are display choices, not historical confidence scores.

Diamonds use an associated atlas city, a regional point or a catalogue location. The regional points in js/ui/globe.js replace displaced label positions, including points over water. A single marker does not indicate a capital, permanent settlement or the limits of a community. For examples of regional context see [Parks Canada on the Mi’kmaq](https://www.parks.canada.ca/lhn-nhs/ns/melanson/culture/3-acadiens-mikmaq-acadians) and [Dominica’s cultural history](https://legacy.discoverdominica.com/en/history-culture).

An island can be smaller than the coastline layer resolves. The atlas keeps Kilwa at 39.50° E, 8.95° S, within the island bounds in [UNESCO’s site documentation](https://whc.unesco.org/document/224851#page=14).

## Physical geography

Modern land and country outlines come from Natural Earth through [World Atlas 2.0.2](https://github.com/topojson/world-atlas) at 1:50m and 1:110m.

The physical.js layer uses public domain Natural Earth data. The [shaded relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) comes from [SR_50M.zip](https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip), averaged over 3 × 3 cells, compressed and stored as a 3600 × 1800 grid. The [rivers and lake centerlines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_rivers_lake_centerlines.geojson) include scale ranks through 4, rounded to three decimals. These modern references cannot establish historic river courses or coastlines.

The ice.js extract uses Natural Earth [glaciated areas](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-glaciated-areas/), [Antarctic ice shelves](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_antarctic_ice_shelves_polys.geojson) and [bathymetry](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-bathymetry/). Simplified 200 m and 3,000 m contours distinguish shallow water from deeper basins. The [NSIDC](https://nsidc.org/learn/ask-scientist/how-does-antarctic-sea-ice-differ-arctic-sea-ice) explains the distinction between seasonal sea ice and ice on land. No year-specific sea ice extent is inferred. Expedition notes draw on the [Fram Museum](https://frammuseum.no/en/polar-history/expeditions/the-norge-flight-1926/) and [British Antarctic Survey](https://www.bas.ac.uk/news/south-pole-conquered-100-years-ago-today/).
