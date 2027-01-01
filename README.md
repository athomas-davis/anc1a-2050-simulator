# Columbia Heights 2050

A planning simulator for ANC 1A. Residents compare the 2021 Future Land Use Map with the Office of Planning's March 2026 DC 2050 draft, redraw it, raze and rebuild, and send their plan to the Commission.

## What people can do
- **Map:** change the place type of a block, a street or a city square.
- **Raze or keep:** clear one lot, several lots, a block or a square, then choose what replaces it. Or mark buildings to keep as they are.
- **Build:** nine building types, including added floors, courtyard apartments and offices. Set stories, home size, kind of homes, affordable share, right to return and upper-floor step-backs.
- **Places:** parks, green or car-free streets, bike and bus lanes, libraries, child care, clinics and groceries.
- **Explore:** color the map by land use, homes, park access, or vacant and public land. Run growth to 2050 at three speeds and check shadows.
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
The Results tab on the public page shows totals, map requests and priorities. Requests to raze or keep buildings are listed by block only. Written comments, district and connection appear only in the sheet. The page asks for no name or email.

## Limits to know
- Anyone with the link can respond, and someone could respond again from another browser. Treat results as input, not a representative survey.
- Home counts and growth are planning estimates. The method is in the page under "How the numbers work".
- The Spanish text needs review by a fluent speaker before launch.
- If OP publishes a newer draft map, the data files must be rebuilt.

## Data sources
DC GIS: property lots, 2023 building footprints, 3D building heights, address points, zoning, parks, ANC and SMD boundaries, roadway blocks. DC Office of Planning: 2021 map in place types (October 2025), draft DC 2050 Future Land Use Map and change areas (March 17, 2026), spring 2026 workshop boards. U.S. Census Bureau: 2020 blocks. Retrieved January 1, 2027.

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

## Buildings and trees in the street view

`history.json` holds, for each building: year built, stories, front material, roof type, building type, a number shared by
buildings put up under the same permit, and (ANC 1A only) the architect and builder. It comes from the DC Office of
Planning's **DC HistoryQuest** building records, matched to the map by footprint overlap: 2,229 of 2,278 main buildings in
ANC 1A and 8,245 of 15,830 in the wider area. Buildings without a record use a typical age and type.

- From records: footprint, height, year, stories, front material, roof type, which houses were built as a set, tree location and height.
- Illustrated: brick color, paint, windows, doors, porches, bays, cornices, shop signs, hedges, and the exact shape of each tree.
  They are drawn to suit the age and type on record. They are not a survey of any one building.
