"use client";

import { useEffect, useState, useTransition } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Database,
  ExternalLink,
  HardDrive,
  Layers,
  Lock,
  Play,
  RefreshCw,
  Search,
  Server,
  Shield,
  Table as TableIcon,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table } from "@/components/ui/table";
import { StatCard } from "@/components/admin-ui";

export interface TableStorageMetric {
  tableName: string;
  tableRows: number;
  rowCount: number;
  dataBytes: number;
  indexBytes: number;
  totalBytes: number;
  dataSizeMb: number;
  indexSizeMb: number;
  totalSizeMb: number;
  engine: string;
  updateTime: string | null;
}

export interface DatabaseStorageStats {
  databaseName: string;
  host: string;
  port: number;
  tls: boolean;
  serverVersion: string;
  version: string;
  dbType: string;
  dbComment: string;
  totalDataBytes: number;
  totalIndexBytes: number;
  totalBytes: number;
  totalSizeMb: number;
  dataSizeMb: number;
  indexSizeMb: number;
  freeSpaceMb: number;
  tables: TableStorageMetric[];
}

export interface RawQueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  affectedRows?: number;
  insertId?: number;
  durationMs: number;
  statementType: "SELECT" | "INSERT" | "UPDATE" | "DELETE" | "ALTER" | "SHOW" | "DESCRIBE" | "OTHER";
}

interface AdminDatabaseProps {
  currentUser: {
    username: string;
    role: "superadmin" | "admin_tefa";
    className?: string;
    permissions: string[];
  } | null;
}

const QUERY_PRESETS = [
  {
    name: "Lihat Semua Tabel",
    query: "SHOW TABLES;",
  },
  {
    name: "Lihat 10 Karya Terbaru",
    query: "SELECT id, title, category, creator_type, created_at FROM karya ORDER BY created_at DESC LIMIT 10;",
  },
  {
    name: "Lihat 10 Booking Terbaru",
    query: "SELECT booking_code, customer_name, device_type, service_type, status, created_at FROM bookings ORDER BY created_at DESC LIMIT 10;",
  },
  {
    name: "Lihat 10 Pesanan Printing",
    query: "SELECT booking_code, customer_name, paper_size, print_type, status, total_price FROM bookings WHERE service_type = 'printing' ORDER BY created_at DESC LIMIT 10;",
  },
  {
    name: "Lihat Transaksi Keuangan",
    query: "SELECT id, date, type, category, amount, description FROM finance_transactions ORDER BY date DESC LIMIT 10;",
  },
  {
    name: "Struktur Tabel admin_users",
    query: "DESCRIBE admin_users;",
  },
  {
    name: "Daftar Akun Administrator",
    query: "SELECT id, username, role, class_name, status, created_at FROM admin_users ORDER BY role DESC;",
  },
  {
    name: "Total Baris Tiap Kategori",
    query: "SELECT category, COUNT(*) AS total_items, SUM(price) AS total_nilai FROM catalog GROUP BY category;",
  },
];

export function AdminDatabaseView({ currentUser }: AdminDatabaseProps) {
  const [activeTab, setActiveTab] = useState<"sql-editor" | "tables" | "danger-zone">("sql-editor");

  // State Database Storage
  const [dbStats, setDbStats] = useState<DatabaseStorageStats | null>(null);
  const [loadingDbStats, setLoadingDbStats] = useState(false);
  const [dbNotice, setDbNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // State Table Search
  const [tableSearch, setTableSearch] = useState("");

  // State SQL Editor
  const [sqlQuery, setSqlQuery] = useState<string>("SELECT * FROM catalog LIMIT 10;");
  const [isExecuting, setIsExecuting] = useState(false);
  const [queryResult, setQueryResult] = useState<RawQueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [outputViewMode, setOutputViewMode] = useState<"table" | "json">("table");
  const [resultPage, setResultPage] = useState(1);
  const pageSize = 20;
  const [copiedResult, setCopiedResult] = useState(false);

  // State Danger Zone Reset
  const [wipeConfirmUsername, setWipeConfirmUsername] = useState("");
  const [wipeConfirmPassword, setWipeConfirmPassword] = useState("");
  const [wipeCheckbox, setWipeCheckbox] = useState(false);
  const [wipingData, setWipingData] = useState(false);

  useEffect(() => {
    void loadDatabaseStats();
  }, []);

  async function loadDatabaseStats() {
    setLoadingDbStats(true);
    setDbNotice(null);
    try {
      const res = await fetch("/api/v1/admin/database");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Gagal memuat statistik database.");
      }
      const data = await res.json();
      setDbStats(data.stats || null);
    } catch (err) {
      setDbNotice({
        type: "error",
        message: err instanceof Error ? err.message : "Terjadi kesalahan saat memuat database.",
      });
    } finally {
      setLoadingDbStats(false);
    }
  }

  async function handleExecuteQuery() {
    const trimmed = sqlQuery.trim();
    if (!trimmed) {
      setQueryError("Query SQL tidak boleh kosong.");
      return;
    }

    setIsExecuting(true);
    setQueryError(null);
    setQueryResult(null);
    setResultPage(1);

    try {
      const res = await fetch("/api/v1/admin/database/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengeksekusi query SQL.");
      }

      setQueryResult(data.result);
    } catch (err: any) {
      setQueryError(err?.message || "Kesalahan eksekusi query.");
    } finally {
      setIsExecuting(false);
    }
  }

  function handleKeyDownEditor(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void handleExecuteQuery();
    }
  }

  function handleSelectPreset(presetQuery: string) {
    setSqlQuery(presetQuery);
    setQueryError(null);
  }

  function handleQueryTable(tableName: string) {
    setSqlQuery(`SELECT * FROM ${tableName} LIMIT 25;`);
    setActiveTab("sql-editor");
    setQueryError(null);
  }

  async function handleCopyResultAsJson() {
    if (!queryResult) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(queryResult.rows, null, 2));
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      // fallback
    }
  }

  async function handleWipeDatabase(e: React.FormEvent) {
    e.preventDefault();
    setDbNotice(null);

    if (!wipeCheckbox) {
      setDbNotice({ type: "error", message: "Anda harus mencentang kotak konfirmasi sebelum melanjutkan." });
      return;
    }
    if (!wipeConfirmUsername || !wipeConfirmPassword) {
      setDbNotice({ type: "error", message: "Username dan Password Superadmin wajib diisi." });
      return;
    }

    if (
      !window.confirm(
        "PERINGATAN TERAKHIR: Seluruh data operasional (katalog, karya, transaksi, booking, dll.) akan dihapus permanen! Lanjutkan?",
      )
    ) {
      return;
    }

    setWipingData(true);
    try {
      const res = await fetch("/api/v1/admin/database", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: wipeConfirmUsername.trim(),
          password: wipeConfirmPassword,
          confirmCheckbox: wipeCheckbox,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal mereset database.");
      }

      setDbNotice({
        type: "success",
        message: `Database berhasil direset. ${data.affectedTables?.length || 0} tabel operasional telah dikosongkan. Akun admin tetap dipertahankan.`,
      });
      setWipeConfirmUsername("");
      setWipeConfirmPassword("");
      setWipeCheckbox(false);
      void loadDatabaseStats();
    } catch (err) {
      setDbNotice({ type: "error", message: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setWipingData(false);
    }
  }

  // Filtered tables
  const filteredTables = (dbStats?.tables || []).filter((t) =>
    t.tableName.toLowerCase().includes(tableSearch.toLowerCase()),
  );

  // Paginated rows for query output
  const totalRows = queryResult?.rows?.length ?? 0;
  const totalPages = Math.ceil(totalRows / pageSize) || 1;
  const paginatedRows = (queryResult?.rows || []).slice((resultPage - 1) * pageSize, resultPage * pageSize);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* HEADER DAN STATISTIK DATABASE DENGAN DETEKSI REAL-TIME */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Database size={22} className="text-primary" />
            Database & SQL Studio
          </h2>
          <p style={{ color: "var(--muted-foreground)", fontSize: "0.875rem", margin: "0.25rem 0 0" }}>
            Kelola query interaktif langsung ke database dan pantau kapasitas penyimpanan hosting secara real-time.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={loadDatabaseStats} disabled={loadingDbStats}>
          <RefreshCw size={15} className={loadingDbStats ? "spin" : ""} />
          Segarkan Metrik
        </Button>
      </div>

      {dbNotice && (
        <div
          style={{
            padding: "0.75rem 1rem",
            borderRadius: "0.5rem",
            backgroundColor: dbNotice.type === "success" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
            border: `1px solid ${dbNotice.type === "success" ? "#10b981" : "#ef4444"}`,
            color: dbNotice.type === "success" ? "#047857" : "#b91c1c",
            fontSize: "0.875rem",
          }}
        >
          {dbNotice.message}
        </div>
      )}

      {/* METRIC CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
        <StatCard
          label="Jenis Database"
          value={dbStats?.dbType || "MySQL"}
          detail={`Protokol: MySQL Connection Pool (${dbStats?.tls ? "TLS Aktif" : "Non-TLS"})`}
          icon={<Server size={22} />}
          important
        />
        <StatCard
          label="Versi Database"
          value={dbStats?.serverVersion ? dbStats.serverVersion.split("-")[0] : "v8.0"}
          detail={dbStats?.serverVersion ? `Build: ${dbStats.serverVersion}` : "SQL Compatible Engine"}
          icon={<Shield size={22} />}
        />
        <StatCard
          label="Total Ukuran Database"
          value={`${((dbStats?.totalSizeMb ?? 0)).toFixed(2)} MB`}
          detail={`Data: ${((dbStats?.dataSizeMb ?? 0)).toFixed(2)} MB • Indeks: ${((dbStats?.indexSizeMb ?? 0)).toFixed(2)} MB`}
          icon={<HardDrive size={22} />}
        />
        <StatCard
          label="Host & Database"
          value={dbStats?.databaseName || "untuk_dunia"}
          detail={`${dbStats?.host || "localhost"}:${dbStats?.port || 4000}`}
          icon={<Database size={22} />}
        />
      </div>

      {/* TABS NAVIGATION */}
      <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.75rem", flexWrap: "wrap" }}>
        <Button
          type="button"
          variant={activeTab === "sql-editor" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("sql-editor")}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Code2 size={16} />
          SQL Editor Interaktif
        </Button>
        <Button
          type="button"
          variant={activeTab === "tables" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("tables")}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <TableIcon size={16} />
          Daftar Tabel & Penyimpanan ({dbStats?.tables?.length ?? 0})
        </Button>
        <Button
          type="button"
          variant={activeTab === "danger-zone" ? "destructive" : "outline"}
          size="sm"
          onClick={() => setActiveTab("danger-zone")}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <AlertTriangle size={16} />
          Danger Zone
        </Button>
      </div>

      {/* TAB 1: SQL EDITOR */}
      {activeTab === "sql-editor" && (
        <section style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Terminal size={18} className="text-primary" />
              <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>Tulis & Jalankan Perintah SQL</span>
              <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                (Tekan <kbd style={{ padding: "0.15rem 0.35rem", borderRadius: "3px", border: "1px solid var(--border-color)", background: "var(--muted-bg)" }}>Ctrl + Enter</kbd> untuk mengeksekusi)
              </span>
            </div>

            {/* PRESETS DROPDOWN */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.8125rem", color: "var(--muted-foreground)" }}>Template Cepat:</span>
              <select
                style={{
                  padding: "0.35rem 0.65rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--card-bg)",
                  fontSize: "0.8125rem",
                  cursor: "pointer",
                }}
                onChange={(e) => {
                  if (e.target.value) {
                    handleSelectPreset(e.target.value);
                  }
                }}
                defaultValue=""
              >
                <option value="" disabled>Pilih Query...</option>
                {QUERY_PRESETS.map((p, idx) => (
                  <option key={idx} value={p.query}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* EDITOR TEXTAREA */}
          <div
            style={{
              position: "relative",
              borderRadius: "0.5rem",
              border: "1px solid var(--border-color)",
              background: "#0d1117",
              overflow: "hidden",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.5rem 0.75rem",
                background: "#161b22",
                borderBottom: "1px solid #30363d",
                color: "#c9d1d9",
                fontSize: "0.75rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ff5f56" }} />
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ffbd2e" }} />
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#27c93f" }} />
                <span style={{ marginLeft: "0.5rem", fontWeight: 600 }}>SQL Console</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span>{sqlQuery.split("\n").length} baris</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSqlQuery("")}
                  style={{ height: "24px", padding: "0 6px", fontSize: "0.75rem", color: "#8b949e" }}
                >
                  Bersihkan
                </Button>
              </div>
            </div>

            <textarea
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              onKeyDown={handleKeyDownEditor}
              placeholder="Ketik query SQL di sini, contoh: SELECT * FROM catalog LIMIT 10;"
              rows={6}
              style={{
                width: "100%",
                padding: "1rem",
                background: "transparent",
                color: "#58a6ff",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: "0.9375rem",
                lineHeight: "1.5",
                border: "none",
                outline: "none",
                resize: "vertical",
                boxSizing: "border-box",
              }}
              spellCheck={false}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.6rem 1rem",
                background: "#161b22",
                borderTop: "1px solid #30363d",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "#8b949e" }}>
                Gunakan query SELECT, SHOW, DESCRIBE, atau operasi modifikasi lainnya dengan hati-hati.
              </span>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={handleExecuteQuery}
                disabled={isExecuting || !sqlQuery.trim()}
                style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 600 }}
              >
                {isExecuting ? (
                  <>
                    <RefreshCw size={14} className="spin" />
                    <span>Mengeksekusi...</span>
                  </>
                ) : (
                  <>
                    <Play size={14} fill="currentColor" />
                    <span>Jalankan Query</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* QUERY ERROR NOTIFICATION */}
          {queryError && (
            <div
              style={{
                padding: "0.85rem 1rem",
                borderRadius: "0.5rem",
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                border: "1px solid #ef4444",
                color: "#b91c1c",
                fontSize: "0.875rem",
                display: "flex",
                alignItems: "flex-start",
                gap: "0.75rem",
              }}
            >
              <AlertTriangle size={18} style={{ color: "#ef4444", flexShrink: 0, marginTop: "2px" }} />
              <div>
                <p style={{ fontWeight: 600, margin: "0 0 0.25rem" }}>Query Gagal Dieksekusi</p>
                <code style={{ fontSize: "0.8125rem", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                  {queryError}
                </code>
              </div>
            </div>
          )}

          {/* QUERY SUCCESS RESULT OUTPUT */}
          {queryResult && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                borderRadius: "0.5rem",
                border: "1px solid var(--border-color)",
                background: "var(--card-bg)",
                padding: "1rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              {/* RESULT STATS BAR */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <Badge variant="outline" style={{ display: "flex", alignItems: "center", gap: "0.25rem", borderColor: "#10b981", color: "#10b981" }}>
                    <CheckCircle2 size={13} />
                    Berhasil
                  </Badge>
                  <Badge variant="secondary">
                    {queryResult.statementType}
                  </Badge>
                  <span style={{ fontSize: "0.8125rem", color: "var(--muted-foreground)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <Clock size={13} />
                    {queryResult.durationMs} ms
                  </span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                    {queryResult.columns.length > 0 ? (
                      `${queryResult.rowCount} baris ditemukan`
                    ) : (
                      `${queryResult.affectedRows ?? 0} baris terpengaruh`
                    )}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  {queryResult.columns.length > 0 && (
                    <div style={{ display: "flex", border: "1px solid var(--border-color)", borderRadius: "0.375rem", overflow: "hidden" }}>
                      <button
                        type="button"
                        onClick={() => setOutputViewMode("table")}
                        style={{
                          padding: "0.25rem 0.6rem",
                          fontSize: "0.75rem",
                          border: "none",
                          background: outputViewMode === "table" ? "var(--muted-bg)" : "transparent",
                          fontWeight: outputViewMode === "table" ? 600 : 400,
                          cursor: "pointer",
                        }}
                      >
                        Tabel
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutputViewMode("json")}
                        style={{
                          padding: "0.25rem 0.6rem",
                          fontSize: "0.75rem",
                          border: "none",
                          borderLeft: "1px solid var(--border-color)",
                          background: outputViewMode === "json" ? "var(--muted-bg)" : "transparent",
                          fontWeight: outputViewMode === "json" ? 600 : 400,
                          cursor: "pointer",
                        }}
                      >
                        JSON
                      </button>
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyResultAsJson}
                    style={{ fontSize: "0.75rem", height: "28px" }}
                  >
                    {copiedResult ? <Check size={13} /> : <Copy size={13} />}
                    {copiedResult ? "Tersalin!" : "Salin JSON"}
                  </Button>
                </div>
              </div>

              {/* TABLE VIEW */}
              {queryResult.columns.length > 0 && outputViewMode === "table" && (
                <>
                  <div style={{ overflowX: "auto", maxHeight: "480px", borderRadius: "0.375rem", border: "1px solid var(--border-color)" }}>
                    <Table>
                      <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "var(--muted-bg)" }}>
                        <tr style={{ textAlign: "left", fontSize: "0.8125rem" }}>
                          <th style={{ padding: "0.5rem 0.75rem", width: "40px" }}>#</th>
                          {queryResult.columns.map((col) => (
                            <th key={col} style={{ padding: "0.5rem 0.75rem", whiteSpace: "nowrap" }}>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody style={{ fontSize: "0.8125rem", fontFamily: "ui-monospace, monospace" }}>
                        {paginatedRows.map((row, rIdx) => {
                          const absIdx = (resultPage - 1) * pageSize + rIdx + 1;
                          return (
                            <tr key={rIdx} style={{ borderTop: "1px solid var(--border-color)" }}>
                              <td style={{ padding: "0.5rem 0.75rem", color: "var(--muted-foreground)" }}>{absIdx}</td>
                              {queryResult.columns.map((col) => {
                                const val = row[col];
                                const displayVal =
                                  val === null
                                    ? "<NULL>"
                                    : typeof val === "object"
                                    ? JSON.stringify(val)
                                    : String(val);
                                return (
                                  <td
                                    key={col}
                                    style={{
                                      padding: "0.5rem 0.75rem",
                                      whiteSpace: "nowrap",
                                      maxWidth: "280px",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      color: val === null ? "var(--muted-foreground)" : "inherit",
                                      fontStyle: val === null ? "italic" : "normal",
                                    }}
                                    title={displayVal}
                                  >
                                    {displayVal}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </div>

                  {/* PAGINATION CONTROLS */}
                  {totalPages > 1 && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.5rem", fontSize: "0.8125rem" }}>
                      <span style={{ color: "var(--muted-foreground)" }}>
                        Menampilkan {(resultPage - 1) * pageSize + 1} - {Math.min(resultPage * pageSize, totalRows)} dari {totalRows} data
                      </span>
                      <div style={{ display: "flex", gap: "0.25rem" }}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={resultPage <= 1}
                          onClick={() => setResultPage((p) => Math.max(1, p - 1))}
                        >
                          Sebelumnya
                        </Button>
                        <span style={{ padding: "0.25rem 0.75rem", display: "flex", alignItems: "center" }}>
                          Hal {resultPage} / {totalPages}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={resultPage >= totalPages}
                          onClick={() => setResultPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Selanjutnya
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* JSON VIEW */}
              {queryResult.columns.length > 0 && outputViewMode === "json" && (
                <div
                  style={{
                    maxHeight: "400px",
                    overflowY: "auto",
                    padding: "1rem",
                    borderRadius: "0.375rem",
                    background: "#0d1117",
                    color: "#58a6ff",
                    fontFamily: "ui-monospace, monospace",
                    fontSize: "0.8125rem",
                    lineHeight: "1.4",
                  }}
                >
                  <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                    {JSON.stringify(queryResult.rows, null, 2)}
                  </pre>
                </div>
              )}

              {/* NON-SELECT STATEMENT FEEDBACK */}
              {queryResult.columns.length === 0 && (
                <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--muted-foreground)" }}>
                  <CheckCircle2 size={32} style={{ color: "#10b981", margin: "0 auto 0.5rem" }} />
                  <p style={{ fontWeight: 600, color: "var(--foreground)", margin: "0 0 0.25rem" }}>
                    Perintah Berhasil Dijalankan
                  </p>
                  <p style={{ fontSize: "0.875rem", margin: 0 }}>
                    {queryResult.affectedRows ?? 0} baris data berhasil diperbarui.
                    {queryResult.insertId ? ` (ID Baru: ${queryResult.insertId})` : ""}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DAFTAR TABEL & PENYIMPANAN */}
      {activeTab === "tables" && (
        <section style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, margin: 0 }}>Rincian Struktur & Kapasitas Tabel</h3>
              <p style={{ color: "var(--muted-foreground)", fontSize: "0.875rem", margin: "0.25rem 0 0" }}>
                Daftar seluruh tabel dalam skema database <code>{dbStats?.databaseName || "untuk_dunia"}</code>.
              </p>
            </div>

            <div style={{ position: "relative", minWidth: "240px" }}>
              <Search size={16} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--muted-foreground)" }} />
              <input
                type="text"
                placeholder="Cari nama tabel..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.45rem 0.75rem 0.45rem 2.25rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--card-bg)",
                  fontSize: "0.875rem",
                }}
              />
            </div>
          </div>

          <div style={{ overflowX: "auto", border: "1px solid var(--border-color)", borderRadius: "0.5rem", background: "var(--card-bg)" }}>
            <Table>
              <thead>
                <tr style={{ background: "var(--muted-bg)", textAlign: "left", fontSize: "0.8125rem" }}>
                  <th style={{ padding: "0.75rem 1rem" }}>Nama Tabel</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Engine</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Estimasi Baris</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Ukuran Data</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Ukuran Indeks</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Total Ukuran</th>
                  <th style={{ padding: "0.75rem 1rem", textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.875rem" }}>
                {filteredTables.map((t) => (
                  <tr key={t.tableName} style={{ borderTop: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "0.65rem 1rem", fontWeight: 600 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <TableIcon size={15} className="text-muted-foreground" />
                        <code>{t.tableName}</code>
                      </div>
                    </td>
                    <td style={{ padding: "0.65rem 1rem" }}>
                      <Badge variant="outline" style={{ fontSize: "0.75rem" }}>{t.engine || "InnoDB"}</Badge>
                    </td>
                    <td style={{ padding: "0.65rem 1rem" }}>{(t.rowCount ?? 0).toLocaleString("id-ID")} baris</td>
                    <td style={{ padding: "0.65rem 1rem" }}>{(t.dataSizeMb ?? 0).toFixed(3)} MB</td>
                    <td style={{ padding: "0.65rem 1rem" }}>{(t.indexSizeMb ?? 0).toFixed(3)} MB</td>
                    <td style={{ padding: "0.65rem 1rem", fontWeight: 600 }}>
                      {(t.totalSizeMb ?? 0).toFixed(3)} MB
                    </td>
                    <td style={{ padding: "0.65rem 1rem", textAlign: "right" }}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleQueryTable(t.tableName)}
                        style={{ fontSize: "0.75rem", height: "26px", padding: "0 8px" }}
                      >
                        <Play size={11} fill="currentColor" />
                        Query Tabel Ini
                      </Button>
                    </td>
                  </tr>
                ))}
                {!filteredTables.length && (
                  <tr>
                    <td colSpan={7} style={{ padding: "2rem", textAlign: "center", color: "var(--muted-foreground)" }}>
                      Tidak ditemukan tabel yang cocok dengan pencarian &quot;{tableSearch}&quot;.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
        </section>
      )}

      {/* TAB 3: DANGER ZONE */}
      {activeTab === "danger-zone" && (
        <section
          style={{
            padding: "1.5rem",
            borderRadius: "0.5rem",
            border: "2px solid #ef4444",
            background: "rgba(239, 68, 68, 0.03)",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <AlertTriangle size={26} style={{ color: "#ef4444" }} />
            <div>
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#ef4444", margin: 0 }}>
                Danger Zone: Hapus Seluruh Data Operasional
              </h3>
              <p style={{ fontSize: "0.875rem", color: "var(--muted-foreground)", margin: "0.25rem 0 0" }}>
                Fitur ini akan mengosongkan seluruh data operasional (transaksi keuangan, pesanan printing, booking service, pesanan katalog, portofolio karya, log login, dan pesan kontak). Akun administrator tetap dipertahankan.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleWipeDatabase}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              padding: "1.25rem",
              background: "var(--card-bg)",
              borderRadius: "0.375rem",
              border: "1px solid var(--border-color)",
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Username Superadmin
                </label>
                <input
                  type="text"
                  placeholder="Ketik username Anda untuk konfirmasi"
                  value={wipeConfirmUsername}
                  onChange={(e) => setWipeConfirmUsername(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.375rem",
                    border: "1px solid var(--border-color)",
                    background: "transparent",
                    fontSize: "0.875rem",
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Password Superadmin
                </label>
                <input
                  type="password"
                  placeholder="Ketik password Superadmin"
                  value={wipeConfirmPassword}
                  onChange={(e) => setWipeConfirmPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.375rem",
                    border: "1px solid var(--border-color)",
                    background: "transparent",
                    fontSize: "0.875rem",
                  }}
                  required
                />
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", cursor: "pointer", color: "#ef4444", fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={wipeCheckbox}
                onChange={(e) => setWipeCheckbox(e.target.checked)}
                style={{ width: "16px", height: "16px", cursor: "pointer" }}
              />
              Saya mengerti konsekuensi tindakan ini. Data yang dihapus tidak dapat dipulihkan kembali.
            </label>

            <div>
              <Button
                type="submit"
                variant="destructive"
                disabled={wipingData || !wipeCheckbox || !wipeConfirmUsername || !wipeConfirmPassword}
              >
                <Trash2 size={16} />
                {wipingData ? "Mengosongkan Database..." : "Kosongkan Seluruh Data Operasional"}
              </Button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
