/**
 * 2027 Pop Culture Fantasy League: entry form setup.
 * Run once from the scoring workbook: Extensions > Apps Script > paste this file > Run setupLeagueForm.
 * It creates the entry form, sends responses to this workbook, and fills Entries B:E from the responses.
 */
function setupLeagueForm() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var form = FormApp.create('2027 Pop Culture Fantasy League: Entry');
  form.setDescription(
    'Entry is $25 per team, paid to Hannah via Venmo.\n\n' +
    'Teams can be one person or several. Submit 1 to 3 A-list celebrity names that everyone should know. ' +
    'At the draft, each team is randomly assigned one celebrity from the combined list.');
  form.setCollectEmail(false);
  form.setConfirmationMessage('You are entered. See you at the draft.');

  form.addTextItem().setTitle('Player Name(s)').setRequired(true);
  form.addTextItem().setTitle('Team Name').setRequired(true);

  var email = form.addTextItem().setTitle('Contact Email').setRequired(true);
  email.setValidation(FormApp.createTextValidation().requireTextIsEmail().build());

  form.addParagraphTextItem()
      .setTitle('Celebrity Submissions')
      .setHelpText('1 to 3 A-list celebrity names, one per line.')
      .setRequired(true);

  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  // Find the response sheet Google just created for this form.
  var respSheet = null;
  ss.getSheets().forEach(function (s) {
    var url = s.getFormUrl();
    if (url && url.indexOf(form.getId()) !== -1) respSheet = s;
  });
  if (!respSheet) {
    throw new Error('Could not find the form response sheet. Check the Sheets tab list and link Entries by hand.');
  }

  // Response columns: A Timestamp, B Player Name(s), C Team Name, D Contact Email, E Celebrity Submissions
  var name = "'" + respSheet.getName().replace(/'/g, "''") + "'";
  var entries = ss.getSheetByName('Entries');
  var map = { B: 'C', C: 'E', D: 'B', E: 'D' };   // Entries column -> response column
  for (var r = 2; r <= 31; r++) {
    Object.keys(map).forEach(function (col) {
      entries.getRange(col + r).setFormula('=IF(' + name + '!' + map[col] + r + '="","",' + name + '!' + map[col] + r + ')');
    });
  }

  Logger.log('Share this link with teams: ' + form.getPublishedUrl());
  Logger.log('Edit the form here: ' + form.getEditUrl());
  SpreadsheetApp.getActive().toast('Form created. Open View > Logs (or Executions) for the share link.', 'League form', 10);
}
