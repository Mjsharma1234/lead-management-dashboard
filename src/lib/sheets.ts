import { google } from "googleapis";

export interface SheetData {
  headers: string[];
  rows: string[][];
}

function getCredentials() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!email || !key || !sheetId) return null;
  return { email, key: key.replace(/\\n/g, "\n"), sheetId };
}

export function isSheetsConfigured() {
  return getCredentials() !== null;
}

export async function fetchLeadSheet(): Promise<SheetData> {
  const creds = getCredentials();
  if (!creds) {
    throw new Error(
      "Google Sheets is not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, GOOGLE_SHEET_ID."
    );
  }

  const auth = new google.auth.JWT({
    email: creds.email,
    key: creds.key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  // Tab name pulled from GOOGLE_SHEET_TAB; falls back to the first tab in
  // the workbook when unset since sheet titles can be renamed at any time.
  const tabName = process.env.GOOGLE_SHEET_TAB;
  let range = tabName ? `'${tabName}'` : undefined;

  if (!range) {
    const meta = await sheets.spreadsheets.get({ spreadsheetId: creds.sheetId });
    const firstTitle = meta.data.sheets?.[0]?.properties?.title;
    if (!firstTitle) throw new Error("Could not find any tab in the spreadsheet.");
    range = `'${firstTitle}'`;
  }

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: creds.sheetId,
    range,
  });

  const values = res.data.values ?? [];
  const [headers = [], ...rows] = values;

  const normalizedRows = rows.map((row) =>
    headers.map((_, i) => (row[i] !== undefined ? String(row[i]) : ""))
  );

  return { headers: headers.map((h) => String(h)), rows: normalizedRows };
}
