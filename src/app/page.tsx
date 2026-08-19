import type { ReactNode } from "react";
import { fetchLeadSheet } from "@/lib/sheets";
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

function Shell({ children, demoBanner }: { children: ReactNode; demoBanner?: boolean }) {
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
        {demoBanner && (
          <div
            style={{
              background: "linear-gradient(90deg,#2563eb11,#7c3aed11)",
              border: "1px solid #7c3aed44",
              borderRadius: 8,
              padding: "10px 16px",
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            <i className="fa-solid fa-circle-info" style={{ color: "#7c3aed" }} />
            <span>
              <strong style={{ color: "var(--text-primary)" }}>Demo mode</strong> — showing sample
              data. Connect Google Sheets credentials in Vercel to see live leads.
            </span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export default async function Home() {
  try {
    const { headers, rows, isDemo } = await fetchLeadSheet();
    return (
      <Shell demoBanner={isDemo}>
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

