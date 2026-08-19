"use client";

import { useMemo, useState } from "react";

interface CrmDashboardProps {
  headers: string[];
  rows: string[][];
}

const COL = {
  name: "name",
  phone: "Phone",
  city: "City",
  company: "Company Name",
  jobTitle: "Job Title",
  product: "Your Product / Service Category?",
  callStatus: "Call Status",
  summary: "Summary",
  appointment: "appointment booked or not",
  adset: "adset_name",
  allocated: "Allocated to",
} as const;

type Status = "Qualified" | "Contacted" | "Not Connected" | "New";

interface Lead {
  name: string;
  subtitle: string;
  phone: string;
  city: string;
  source: string;
  status: Status;
  callStatus: "connected" | "not_connected" | "unknown";
  assigned: string;
  nextAction: string;
}

function colIndex(headers: string[], name: string) {
  return headers.findIndex((h) => h.trim() === name);
}

function deriveStatus(appointment: string, callStatus: string): Status {
  if (appointment.trim().toUpperCase() === "TRUE") return "Qualified";
  if (callStatus.trim().toUpperCase() === "TRUE") return "Contacted";
  if (callStatus.trim().toUpperCase() === "FALSE") return "Not Connected";
  return "New";
}

const STATUS_BADGE: Record<Status, string> = {
  Qualified: "badge-qualified",
  Contacted: "badge-contacted",
  "Not Connected": "badge-not-connected",
  New: "badge-new",
};

const STATUS_DOT: Record<Status, string> = {
  Qualified: "dot-high",
  Contacted: "dot-medium",
  "Not Connected": "dot-low",
  New: "dot-none",
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

const PAGE_SIZE = 10;

export default function CrmDashboard({ headers, rows }: CrmDashboardProps) {
  const idx = useMemo(
    () => ({
      name: colIndex(headers, COL.name),
      phone: colIndex(headers, COL.phone),
      city: colIndex(headers, COL.city),
      company: colIndex(headers, COL.company),
      jobTitle: colIndex(headers, COL.jobTitle),
      product: colIndex(headers, COL.product),
      callStatus: colIndex(headers, COL.callStatus),
      summary: colIndex(headers, COL.summary),
      appointment: colIndex(headers, COL.appointment),
      adset: colIndex(headers, COL.adset),
      allocated: colIndex(headers, COL.allocated),
    }),
    [headers]
  );

  const leads = useMemo<Lead[]>(() => {
    const get = (row: string[], i: number) => (i >= 0 ? (row[i] ?? "").trim() : "");
    return rows.map((row) => {
      const status = deriveStatus(get(row, idx.appointment), get(row, idx.callStatus));
      const callStatusRaw = get(row, idx.callStatus).toUpperCase();
      const allocatedRaw = get(row, idx.allocated);
      const isBooleanMarker = /^(true|false)$/i.test(allocatedRaw);
      return {
        name: get(row, idx.name) || "(no name)",
        subtitle: [get(row, idx.jobTitle), get(row, idx.company)].filter(Boolean).join(", "),
        phone: get(row, idx.phone),
        city: get(row, idx.city),
        source: get(row, idx.adset) || "Direct",
        status,
        callStatus: callStatusRaw === "TRUE" ? "connected" : callStatusRaw === "FALSE" ? "not_connected" : "unknown",
        // Sheet uses this column inconsistently: sometimes a real name,
        // sometimes just a TRUE/FALSE "is allocated" marker.
        assigned: isBooleanMarker ? "" : allocatedRaw,
        nextAction: get(row, idx.summary),
      };
    });
  }, [rows, idx]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sortKey, setSortKey] = useState<keyof Lead | null>(null);
  const [sortDir, setSortDir] = useState(1);
  const [page, setPage] = useState(1);

  const stats = useMemo(() => {
    const total = leads.length;
    const qualified = leads.filter((l) => l.status === "Qualified").length;
    const connected = leads.filter((l) => l.callStatus === "connected").length;
    const notConnected = leads.filter((l) => l.callStatus === "not_connected").length;
    return { total, qualified, connected, notConnected };
  }, [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = leads.filter((l) => {
      const matchesSearch =
        !q ||
        `${l.name} ${l.subtitle} ${l.city} ${l.phone}`.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || l.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    if (sortKey) {
      result = result.slice().sort((a, b) => {
        const av = String(a[sortKey]).toLowerCase();
        const bv = String(b[sortKey]).toLowerCase();
        if (av < bv) return -1 * sortDir;
        if (av > bv) return 1 * sortDir;
        return 0;
      });
    }
    return result;
  }, [leads, search, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  function toggleSort(key: keyof Lead) {
    if (sortKey === key) setSortDir((d) => -d);
    else {
      setSortKey(key);
      setSortDir(1);
    }
  }

  return (
    <>
      <div className="crm-toolbar">
        <div className="crm-search-box">
          <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--text-muted)", fontSize: 13 }} />
          <input
            type="text"
            placeholder="Search leads by name, city or phone"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="crm-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Not Connected">Not Connected</option>
          <option value="Qualified">Qualified (Appointment booked)</option>
        </select>
      </div>

      <div className="crm-stats">
        <div className="crm-stat-card">
          <p className="crm-stat-label">Total leads</p>
          <p className="crm-stat-value">{stats.total.toLocaleString("en-IN")}</p>
        </div>
        <div className="crm-stat-card">
          <p className="crm-stat-label">Appointments booked</p>
          <p className="crm-stat-value">{stats.qualified.toLocaleString("en-IN")}</p>
        </div>
        <div className="crm-stat-card">
          <p className="crm-stat-label">Calls connected</p>
          <p className="crm-stat-value">{stats.connected.toLocaleString("en-IN")}</p>
        </div>
        <div className="crm-stat-card">
          <p className="crm-stat-label">Calls not connected</p>
          <p className="crm-stat-value">{stats.notConnected.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className="crm-table-card">
        <div className="crm-table-scroll">
          <table className="crm-table">
            <thead>
              <tr>
                <th className="no-sort" style={{ width: 26 }}>#</th>
                <th onClick={() => toggleSort("name")}>
                  Lead <i className="fa-solid fa-sort" style={{ fontSize: 10, marginLeft: 3, color: "var(--text-muted)" }} />
                </th>
                <th onClick={() => toggleSort("status")}>Status</th>
                <th onClick={() => toggleSort("callStatus")}>Call outcome</th>
                <th onClick={() => toggleSort("city")}>City</th>
                <th onClick={() => toggleSort("source")}>Source</th>
                <th onClick={() => toggleSort("assigned")}>Assigned</th>
                <th className="no-sort">Next action</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((l, i) => (
                <tr key={start + i}>
                  <td>{start + i + 1}</td>
                  <td>
                    <p className="crm-lead-name">{l.name}</p>
                    {l.subtitle && <p className="crm-lead-sub">{l.subtitle}</p>}
                    {l.phone && <p className="crm-lead-sub">{l.phone}</p>}
                  </td>
                  <td>
                    <span className={`crm-badge ${STATUS_BADGE[l.status]}`}>{l.status}</span>
                  </td>
                  <td>
                    <div className="crm-intent">
                      <span className={`crm-dot ${STATUS_DOT[l.status]}`} />
                      {l.callStatus === "connected" ? "Connected" : l.callStatus === "not_connected" ? "Not connected" : "—"}
                    </div>
                  </td>
                  <td>{l.city || "—"}</td>
                  <td>{l.source}</td>
                  <td>
                    {l.assigned ? (
                      <div className="crm-assigned">
                        <span className="crm-mini-avatar">{initials(l.assigned)}</span>
                        {l.assigned}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="crm-next-action" title={l.nextAction}>
                    {l.nextAction ? (l.nextAction.length > 60 ? l.nextAction.slice(0, 60) + "…" : l.nextAction) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pageRows.length === 0 && <div className="crm-empty-state">No leads match your filters.</div>}
        </div>

        <div className="crm-table-footer">
          <span>
            {filtered.length === 0
              ? "No leads found"
              : `Showing ${start + 1} to ${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} leads`}
          </span>
          <div className="crm-pagination">
            <button className="crm-page-btn" disabled={currentPage === 1} onClick={() => setPage((p) => p - 1)}>
              <i className="fa-solid fa-chevron-left" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
              .reduce<number[]>((acc, p) => {
                if (acc.length && p - acc[acc.length - 1] > 1) acc.push(-1);
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === -1 ? (
                  <span key={`gap-${i}`} style={{ padding: "0 4px", color: "var(--text-muted)" }}>
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    className={`crm-page-btn ${p === currentPage ? "active" : ""}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                )
              )}
            <button
              className="crm-page-btn"
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <i className="fa-solid fa-chevron-right" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
