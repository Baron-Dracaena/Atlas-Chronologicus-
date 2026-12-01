# Atlas data and map audit

**Reviewed:** 28 November 2026  
**Scope:** recent European and Americas additions, route endpoint rendering, and the built-in event integrity checks. This is a targeted audit, not a source-by-source verification of every historical claim in the full atlas.

## Confirmed fixes

- The 2D map used latitude/longitude as fallback endpoint labels. It now shows a marker without invented text when a route has no named terminus, and renders each leg's terminus for multi-leg routes. Named route destinations remain visible in the route dossier.
- The Crusader route now identifies Jerusalem as its mapped destination. Its note still distinguishes that route from the fall of Acre in 1291, the end of the Latin mainland strongholds.
- The Diogo Cão route previously claimed to end at Kongo although its geometry continued to Cape Cross. The record now describes both voyages, dates the Congo estuary contact approximately to 1482/83, identifies Cape Cross as the mapped terminus (padrão dated 1485/86), and calls the line schematic.
- The 1100 Hohokam event now marks the approximate beginning of the Classic period instead of claiming a single-year peak. NPS describes the Classic period broadly as the 1100s–1400s.
- The Haudenosaunee entry and event now identify 1142 as a debated eclipse-based proposal, not a confirmed founding date. The 1804 event list now separates Haitian independence from the Sokoto jihad and places the latter in Hausaland.
- Four duplicate event entries were removed in favor of the fuller records already present in the dedicated Europe and Americas additions. The 1848 continental event's near-coordinate collision with Vienna's event is no longer duplicated.
- Atlas event notes and related polity links are now retained by the data adapter so the existing event dossier can show them.

## Integrity review

- Parsed the five edited JavaScript files with Node's syntax checker.
- Recomputed the built-in duplicate-event condition from the loaded Atlas data: 182 events, no missing event coordinates, and no same-year pairs within five degrees.
- The map's route coordinates remain explicitly approximate. A dot without a named destination means the source record does not establish a specific terminus; it is not a claim about an unknown historical destination.

## Sources checked

- Parks Canada, [L’Anse aux Meadows: culture and history](https://parks.canada.ca/lhn-nhs/nl/meadows/culture) and [UNESCO site description](https://www.parks.canada.ca/culture/spm-whs/sites-canada/sec02a.aspx): authenticated Norse site, approximate age, and limits on claims of a lasting mainland colony.
- U.S. National Park Service, [Hohokam Culture](https://home.nps.gov/articles/hohokam-culture.htm): canal systems and the broad Classic-period date range.
- Padrão dos Descobrimentos, [Diogo Cão](https://padraodosdescobrimentos.pt/conjunto-escultorico/): the voyages, Congo return, and Cape Cross padrão dated 1485/86.
- Barbara Mann and Jerry Fields, [A Sign in the Sky: Dating the League of the Haudenosaunee](https://escholarship.org/uc/item/27g1b5px), alongside David Henige, [Can a Myth Be Astronomically Dated?](https://escholarship.org/content/qt0f04m96b/qt0f04m96b.pdf): the 1142 proposal and scholarly criticism of assigning a precise date from oral tradition.
- Historic England, [Battle of Towton](https://historicengland.org.uk/listing/the-list/list-entry/1000040/) and [Stoke Field](https://historicengland.org.uk/content/docs/listing/battlefields/stoke-field/): the conventional 1455–1487 span of the Wars of the Roses and why Stoke Field is often treated as its final battle.
- UNESCO, [Qhapaq Ñan, Andean Road System](https://whc.unesco.org/en/list/1459): the Inca network's scale, pre-Inca foundations, and fifteenth-century expansion.

## Remaining limits

The map remains a generalized historical reconstruction. Route lines, polity outlines, and some event locations are approximate; archaeology and oral histories do not always support exact dates or borders. The records should be read with their notes, especially where a date is explicitly described as proposed or approximate.
