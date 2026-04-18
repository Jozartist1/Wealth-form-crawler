import { google } from 'googleapis';
import { config } from './config.js';

const HEADER = [
  'Firm Name',
  'Website URL',
  'PDF URL',
  'Page Count',
  'Field Count',
  'Has Web Alternative',
  'Qualified',
  'Notes',
];

async function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: config.googleCredentialsPath,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth: await auth.getClient() });
}

async function ensureTab(sheets) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: config.googleSheetId });
  const exists = meta.data.sheets.some((s) => s.properties.title === config.googleSheetTab);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: config.googleSheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: config.googleSheetTab } } }],
      },
    });
  }
  const header = await sheets.spreadsheets.values.get({
    spreadsheetId: config.googleSheetId,
    range: `${config.googleSheetTab}!A1:H1`,
  });
  if (!header.data.values || header.data.values.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: config.googleSheetId,
      range: `${config.googleSheetTab}!A1:H1`,
      valueInputOption: 'RAW',
      requestBody: { values: [HEADER] },
    });
  }
}

export async function appendRows(rows) {
  if (rows.length === 0) return;
  const sheets = await getSheetsClient();
  await ensureTab(sheets);
  const values = rows.map((r) => [
    r.firmName,
    r.websiteUrl,
    r.pdfUrl,
    r.pageCount,
    r.fieldCount,
    r.hasWebAlternative ? 'Yes' : 'No',
    r.qualified ? 'Yes' : 'No',
    r.notes,
  ]);
  await sheets.spreadsheets.values.append({
    spreadsheetId: config.googleSheetId,
    range: `${config.googleSheetTab}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values },
  });
}
