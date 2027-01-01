# Shape 1A by 2050

A planning simulator for ANC 1A. Residents compare the 2021 Future Land Use Map with the Office of Planning's March 2026 DC 2050 draft, change place types, add housing and green space, and send their plan to the Commission.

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
The Results tab on the public page shows totals, map requests and priorities. Written comments, district and connection appear only in the sheet. The page asks for no name or email.

## Limits to know
- Anyone with the link can respond, and someone could respond again from another browser. Treat results as input, not a representative survey.
- Home counts and growth are planning estimates. The method is in the page under "How the numbers work".
- The Spanish text needs review by a fluent speaker before launch.
- If OP publishes a newer draft map, the data files must be rebuilt.

## Data sources
DC GIS: property lots, 2023 building footprints, 3D building heights, address points, zoning, parks, ANC and SMD boundaries, roadway blocks. DC Office of Planning: 2021 map in place types (October 2025), draft DC 2050 Future Land Use Map and change areas (March 17, 2026), spring 2026 workshop boards. U.S. Census Bureau: 2020 blocks. Retrieved January 1, 2027.
