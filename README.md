# Columbia Heights 2050

A planning simulator for ANC 1A. Residents compare the 2021 Future Land Use Map with the Office of Planning's March 2026 DC 2050 draft, redraw it, raze and rebuild, and send their plan to the Commission.

## What people can do
- **Map:** change the place type of a block, a street or a city square.
- **Raze or keep:** clear one lot, several lots, a block or a square, then choose what replaces it. Or mark buildings to keep as they are.
- **Build:** nine building types, including added floors, courtyard apartments and offices. Set stories, home size, kind of homes, affordable share, right to return and upper-floor step-backs.
- **Places:** parks, green or car-free streets, bike and bus lanes, libraries, child care, clinics and groceries.
- **District land:** choose what happens on three District-owned sites: keep, homes above a public use, homes only, a new public building, or a park.
- **Explore:** color the map by land use, homes, park access, vacant and public land, or lots likely to change. Run growth to 2050 at three speeds and check shadows.
- **Send and share:** send the plan to ANC 1A, copy a link to it or save a picture of the map.

## Put it online for the public

You need a Google account for the responses and any web host for the page.

**1. Create the response sheet**
1. Make a new Google Sheet in an account the Commission controls.
2. Open Extensions, then Apps Script. Replace the sample code with everything in `feedback-backend.gs` and save.
3. Choose Deploy, New deployment, Web app. Set "Execute as" to yourself and "Who has access" to Anyone. Approve the prompts.
4. Copy the web app address. It ends in `/exec`.

**2. Connect the page**
Open `config.js` and paste that address between the quotes.

**3. Turn on GitHub Pages**
In this repository open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", pick `main` and `/ (root)`, and save. The repository must be public unless the account has a paid plan. After a minute or two the page is at https://athomas-davis.github.io/anc1a-2050-simulator/. Link to it from anc1a.org/compplan2050.

**4. Test it**
Send one response, check that it appears as a row in the sheet, then delete that row.

## What is public
The Results tab on the public page shows totals, map requests and priorities. Requests to raze or keep buildings are listed by block only. Choices for the three District-owned sites are listed by site. Written comments, district and connection appear only in the sheet. The page asks for no name or email.

## Limits to know
- Anyone with the link can respond, and someone could respond again from another browser. Treat results as input, not a representative survey.
- Home counts and growth are planning estimates. The method is in the page under "How the numbers work".
- The Spanish text needs review by a fluent speaker before launch.
- If OP publishes a newer draft map, the data files must be rebuilt.

## Data sources
DC GIS: property lots, 2023 building footprints, 3D building heights, address points, zoning, parks, ANC and SMD boundaries, roadway blocks. DC Office of Planning: 2021 map in place types (October 2025), draft DC 2050 Future Land Use Map and change areas (March 17, 2026), spring 2026 workshop boards. U.S. Census Bureau: 2020 blocks. Retrieved January 1, 2027.

## District-owned land

The three sites are in `DIST` in `index.html`. Each is District-owned, has no homes today, and has a building that uses under 40% of the space the draft map allows. Sites rebuilt since 2023 or under construction (Tubman Elementary, 1338 Park Road), Metro entrances, parks and leftover strips are left out. The Engine 11 fire station and the Hiatt Place school field also have room, and were left out by choice. `DIST` names lots by position, so never reorder `lots.json`.

- A choice is saved as an ordinary plan change with a site tag (`d`). Homes above a public use are `mix` buildings with `pu: 1`.
- Homes chosen there count in "Your plan" only. The 2021 map and OP draft counts never include District land.
- Affordable homes start at 30%, the share D.C. Code § 10-801 sets for District land within half a mile of Metro when 10 or more homes are built. Residents can pick 50% or 100%.

## Street view and the wider map

**Street view is switched off for now.** Its buttons are hidden, and `street.js` and `street.json` are not loaded. To bring it back, open `config.js` and change `streetView: false` to `streetView: true`. Older plan links and codes work either way.

- `street.js` draws the street-level view with three.js 0.160.1 (MIT, loaded from jsDelivr only when someone opens it).
- `area.json` holds the surroundings: about 15,800 buildings, streets, parks, ANC boundaries, and the 2021 and OP draft land use maps for the area from about Shaw and U Street to Petworth and from Adams Morgan to Howard University.
- `street.json` holds about 18,700 street trees, 7,500 active street lights and the paved areas, for the street view.
- `trees.json` holds the same street trees alone. The map loads it while the street view is off.

Source: DC Open Data (CC BY 4.0), January 2027, and OP's draft map service. Positions and heights were simplified.
Building heights, street trees, lights and paved areas come from those records. Sidewalks are drawn as a strip along each road.
Windows, doors, bays, awnings and colors are illustrations, drawn by rule. Land is drawn flat.
Changes to a plan only work on lots inside ANC 1A.

## Buildings and trees in the street view

`history.json` holds, for each building: year built, stories, front material, roof type, building type, a number shared by
buildings put up under the same permit, and (ANC 1A only) the architect and builder. It comes from the DC Office of
Planning's **DC HistoryQuest** building records, matched to the map by footprint overlap: 2,229 of 2,278 main buildings in
ANC 1A and 8,245 of 15,830 in the wider area. Buildings without a record use a typical age and type.

- From records: footprint, height, year, stories, front material, roof type, which houses were built as a set, tree location and height.
- Illustrated: brick color, paint, windows, doors, porches, bays, cornices, shop signs, hedges, and the exact shape of each tree.
  They are drawn to suit the age and type on record. They are not a survey of any one building.

## New homes on lots likely to change

One count, shown for the 2021 map, OP's draft and the resident's own plan. `check()` in `index.html` decides each lot, and the
growth view and the 2050 figures use the same lots, so they can never add up to more than the count.

- **Allowed floor space:** lot area × 65% × the place type's typical stories (six at most on lots under 460 m²).
- **Likely to change:** today's building uses less than about 42% of that (`CUT = 2.4`). The page says "about 40%" and shows what
  a 30% and a 50% line would give, because the choice moves the total a great deal.
- **New homes:** floor space × 85% ÷ 75 m² a home, with ground-floor shops in center place types, minus the homes there now.
- **Left out:** parks, District-owned land, landmarks, the Meridian Hill Historic District, churches and schools, buildings with
  20 or more homes, Columbia Heights Village, lots under 90 m², and sites built since 2023 or under construction.
- **By 2050:** the pace is set so that OP's draft yields 1A's even share of the 7,200 households OP expects in Ward 1.

Lot flags in `lots.json` (10th value): `v` vacant, `g` District land, `h` landmark, `i` institution, `p` park, `d` historic district,
`b` already built on, `c` under construction, `k` part of a large apartment complex. Never reorder the lots: saved plans refer to them by position.

About 20 buildings that are newer than the city's 2023 footprints were traced from DC's spring 2025 aerial photo. They include
The Faircliff, NOVEL 14th Street, Carl F. West Estates (1370 Harvard) and Harvard Court (1425 Harvard, under construction).
Their homes come from DC address records, or the developer for Harvard Court. Their shapes and heights are approximate.
