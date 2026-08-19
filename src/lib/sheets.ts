import { google } from "googleapis";

export interface SheetData {
  headers: string[];
  rows: string[][];
  isDemo?: boolean;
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

// ---------------------------------------------------------------------------
// Demo / mock data — returned when Google Sheets credentials are not set.
// Columns match the real sheet schema so CrmDashboard renders them correctly.
// ---------------------------------------------------------------------------
function getDemoData(): SheetData {
  const headers = [
    "name", "Phone", "Email", "City", "Company Name", "Job Title",
    "Call Status", "Summary", "appointment booked or not", "adset_name", "Allocated to",
  ];

  const rows: string[][] = [
    ["Rahul Sharma",    "9876543210", "rahul@example.com",   "Mumbai",    "BrandVista Pvt Ltd",      "CEO",               "TRUE",  "Interested in celebrity endorsement for FMCG brand launch.", "TRUE",  "Bollywood_Celeb_Ads", "Priya Mehta"],
    ["Anita Kapoor",   "9123456780", "anita@example.com",   "Delhi",     "StyleQuotient",            "Marketing Head",    "TRUE",  "Wants a mid-tier Bollywood actress for fashion campaign.",   "FALSE", "Instagram_Reel_Ads",  ""],
    ["Vikram Nair",    "9988776655", "vikram@example.com",  "Bengaluru", "TechNova Solutions",       "Founder",           "FALSE", "",                                                           "FALSE", "Google_Search",       ""],
    ["Deepa Iyer",     "9867452310", "deepa@example.com",   "Chennai",   "SunriseMedia",             "VP Marketing",      "TRUE",  "Looking for regional Tamil film star for OTT campaign.",     "TRUE",  "YouTube_Ads",         "Arjun Das"],
    ["Sanjay Gupta",   "9811223344", "sanjay@example.com",  "Kolkata",   "GoldStar Jewellers",       "Director",          "TRUE",  "Wants a sports celebrity for festive season ad.",            "FALSE", "Facebook_Lead_Ads",   "Priya Mehta"],
    ["Meera Pillai",   "9754321098", "meera@example.com",   "Hyderabad", "ClearSky EdTech",          "CMO",               "FALSE", "",                                                           "FALSE", "Instagram_Reel_Ads",  ""],
    ["Arjun Verma",    "9876012345", "arjun@example.com",   "Pune",      "FreshHarvest Organics",    "Co-Founder",        "TRUE",  "Interested in regional cricketer for health brand.",         "TRUE",  "Bollywood_Celeb_Ads", "Arjun Das"],
    ["Kavitha Reddy",  "9445566778", "kavitha@example.com", "Hyderabad", "HorizonLogistics",         "Brand Manager",     "TRUE",  "Discussed IPL player tie-up for logistics awareness.",       "FALSE", "Google_Search",       ""],
    ["Rohan Patel",    "9312233445", "rohan@example.com",   "Ahmedabad", "NovaBuild Infra",          "Managing Director", "FALSE", "",                                                           "FALSE", "YouTube_Ads",         ""],
    ["Sneha Joshi",    "9823456789", "sneha@example.com",   "Jaipur",    "CraftEra Handicrafts",     "Owner",             "TRUE",  "Looking for female Bollywood lead for handicraft exports.",  "TRUE",  "Facebook_Lead_Ads",   "Priya Mehta"],
    ["Kiran Kumar",    "9567890123", "kiran@example.com",   "Bengaluru", "PixelDrive Digital",       "Strategy Head",     "TRUE",  "Wants nano-celeb for D2C skincare brand launch.",            "FALSE", "Instagram_Reel_Ads",  ""],
    ["Pooja Malhotra", "9712345678", "pooja@example.com",   "Delhi",     "SwiftCargo Logistics",     "CEO",               "TRUE",  "Interested in retired cricketer as brand ambassador.",        "TRUE",  "Bollywood_Celeb_Ads", "Arjun Das"],
    ["Amit Bhatt",     "9898989898", "amit@example.com",    "Surat",     "DiamondEdge Exports",      "Director",          "FALSE", "",                                                           "FALSE", "Google_Search",       ""],
    ["Divya Nambiar",  "9443322110", "divya@example.com",   "Kochi",     "OceanFresh Seafoods",      "Marketing Manager", "TRUE",  "Wants Kerala film celebrity for regional supermarket chain.","FALSE", "YouTube_Ads",         "Priya Mehta"],
    ["Suresh Tiwari",  "9765432109", "suresh@example.com",  "Bhopal",    "GreenField Agri",          "Founder",           "TRUE",  "Seeking Bollywood actor known in rural markets.",            "TRUE",  "Facebook_Lead_Ads",   "Arjun Das"],
    ["Latha Krishnan", "9988112233", "latha@example.com",   "Coimbatore","SilkRoute Textiles",       "Owner",             "FALSE", "",                                                           "FALSE", "Instagram_Reel_Ads",  ""],
    ["Nikhil Bansal",  "9810012345", "nikhil@example.com",  "Gurugram",  "FlexWork HR Solutions",    "COO",               "TRUE",  "Discussed influencer + celeb combo strategy.",               "FALSE", "Google_Search",       ""],
    ["Ritu Agarwal",   "9876500001", "ritu@example.com",    "Lucknow",   "RoyalSpice Foods",         "MD",                "TRUE",  "Wants popular chef-celebrity for food brand.",               "TRUE",  "Bollywood_Celeb_Ads", "Priya Mehta"],
    ["Harish Menon",   "9445100234", "harish@example.com",  "Thiruvananthapuram","BlueStar Retail",  "VP Sales",          "TRUE",  "Looking for sports star for retail chain campaign.",         "FALSE", "YouTube_Ads",         ""],
    ["Priyanka Sen",   "9836712345", "priyanka@example.com","Kolkata",   "ArtisanCraft Studios",     "Creative Director", "TRUE",  "Wants indie actor for niche home décor brand.",             "TRUE",  "Facebook_Lead_Ads",   "Arjun Das"],
  ];

  return { headers, rows, isDemo: true };
}

export async function fetchLeadSheet(): Promise<SheetData> {
  const creds = getCredentials();

  // No credentials → return demo data so the dashboard is fully functional
  if (!creds) {
    return getDemoData();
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
