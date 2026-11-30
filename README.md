# Pop Culture Fantasy League 2027

## Deploy
Drag this folder into Netlify (or connect the repo). `netlify.toml` is included. No build step.

## Before launch
1. Upload `sheet/PCFL_2027_Scoring_Workbook.xlsx` to your Drive and open it as a Google Sheet. Share it with Hannah.
2. Extensions > Apps Script, paste `sheet/FormSetup.gs`, run `setupLeagueForm`. Copy the form link from the execution log into `config.js` (FORM_URL).
3. Add Hannah's email/contact, draft date, deadline in `config.js`.

## After the draft
1. Publish the Leaderboard and Public Picks tabs to the web as CSV (never Entries). Paste both links in `config.js`.
2. Set `REVEAL: true` and redeploy.
3. Preview layout any time with `index.html?demo=1` (fictional data).

## Draft night
Open `/draft`. See the README tab in the workbook for the copy/paste steps.
