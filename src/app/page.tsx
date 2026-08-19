import type { ReactNode } from "react";
import { fetchLeadSheet, isSheetsConfigured } from "@/lib/sheets";
import CrmDashboard from "@/components/CrmDashboard";

export const dynamic = "force-dynamic";

const NAV_ITEMS = [
  { icon: "fa-table-columns", label: "Overview" },
  { icon: "fa-users", label: "Leads and CRM", active: true },
  { icon: "fa-bullhorn", label: "Campaigns" },
  { icon: "fa-diagram-project", label: "Automation" },
  { icon: "fa-chart-simple", label: "Analytics" },
  { icon: "fa-gear", label: "Settings" },
];

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="crm-app">
      <aside className="crm-sidebar">
        <div className="crm-logo">
          <div className="crm-logo-mark">
            <i className="fa-solid fa-bolt" />
          </div>
          <span className="crm-logo-name">ZoomMantra</span>
        </div>
        <nav className="crm-nav">
          {NAV_ITEMS.map((item) => (
            <a key={item.label} href="#" className={item.active ? "active" : ""}>
              <i className={`fa-solid ${item.icon}`} style={{ width: 16, textAlign: "center" }} />
              {item.label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="crm-main">
        <div className="crm-page-header">
          <div>
            <h1>Leads and CRM</h1>
            <p>Live leads synced from n8n into Google Sheets.</p>
          </div>
          <div className="crm-header-actions">
            <div className="crm-avatar">DP</div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

export default async function Home() {
  if (!isSheetsConfigured()) {
    return (
      <Shell>
        <div className="crm-table-card" style={{ padding: 24 }}>
          <h2 style={{ marginTop: 0 }}>Google Sheets not configured</h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Set these environment variables (in <code>.env.local</code> for local dev, or in Vercel → Project →
            Settings → Environment Variables for the deployed site), then reload:
          </p>
          <ul>
            <li><code>GOOGLE_SERVICE_ACCOUNT_EMAIL</code></li>
            <li><code>GOOGLE_PRIVATE_KEY</code></li>
            <li><code>GOOGLE_SHEET_ID</code></li>
            <li><code>GOOGLE_SHEET_TAB</code> (optional — defaults to the first tab)</li>
          </ul>
          <p style={{ color: "var(--text-secondary)" }}>
            The service account email must be shared as at least a Viewer on the target Google Sheet.
          </p>
        </div>
      </Shell>
    );
  }

  try {
    const { headers, rows } = await fetchLeadSheet();
    return (
      <Shell>
        <CrmDashboard headers={headers} rows={rows} />
      </Shell>
    );
  } catch (err) {
    return (
      <Shell>
        <div className="crm-table-card" style={{ padding: 24 }}>
          <h2 style={{ marginTop: 0, color: "var(--red-text)" }}>Could not load leads</h2>
          <p style={{ color: "var(--text-secondary)" }}>{err instanceof Error ? err.message : String(err)}</p>
        </div>
      </Shell>
    );
  }
}
