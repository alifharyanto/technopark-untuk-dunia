"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCheck,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface AdminUserItem {
  id: number;
  username: string;
  role: "superadmin" | "admin_tefa";
  className?: string;
  status: "active" | "blocked";
  permissions: string[];
  passwordPlain?: string;
  passwordRotation?: {
    mode: "default" | "random";
    cycleStart: string;
    passwordPlain: string;
    nextCycleStart: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface PermissionItem {
  id: string;
  label: string;
  description: string;
}

interface AdminAccountsProps {
  currentUser: {
    username: string;
    role: "superadmin" | "admin_tefa";
    className?: string;
    permissions: string[];
  } | null;
}

export function AdminAccountsView({ currentUser }: AdminAccountsProps) {
  const [activeTab, setActiveTab] = useState<"users" | "root-password">("users");

  // State Akun Admin
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [availablePermissions, setAvailablePermissions] = useState<PermissionItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userNotice, setUserNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Password visibility di tabel & feedback copy
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Modal Detail User
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<AdminUserItem | null>(null);
  const [showDetailPassword, setShowDetailPassword] = useState(false);

  // Modal Tambah User
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newPermissions, setNewPermissions] = useState<string[]>([]);
  const [savingNewUser, setSavingNewUser] = useState(false);

  // Modal Edit User
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editClassName, setEditClassName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [savingEditUser, setSavingEditUser] = useState(false);

  // State Root Password
  const [currentRootPassword, setCurrentRootPassword] = useState("");
  const [newRootPassword, setNewRootPassword] = useState("");
  const [confirmRootPassword, setConfirmRootPassword] = useState("");
  const [showRootPasswords, setShowRootPasswords] = useState(false);
  const [savingRootPassword, setSavingRootPassword] = useState(false);
  const [rootPasswordNotice, setRootPasswordNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (activeTab === "users") {
      void loadUsers();
    }
  }, [activeTab]);

  async function loadUsers() {
    setLoadingUsers(true);
    setUserNotice(null);
    try {
      const res = await fetch("/api/v1/admin/users");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Gagal memuat akun admin.");
      }
      const data = await res.json();
      setUsers(data.users || []);
      setAvailablePermissions(data.availablePermissions || []);
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setLoadingUsers(false);
    }
  }

  function togglePasswordVisibility(id: number) {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleSetPasswordMode(mode: "default" | "random") {
    if (!detailUser) return;
    setUserNotice(null);
    try {
      const res = await fetch(`/api/v1/admin/users/${detailUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passwordMode: mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah mode password.");
      setUserNotice({ type: "success", message: data.message || "Mode password berhasil diubah." });
      await loadUsers();
      if (data.user) {
        setDetailUser(data.user);
        setShowDetailPassword(false);
      }
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal mengubah mode password." });
    }
  }

  async function handleCopyPassword(id: number, text?: string) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setUserNotice(null);
    if (!newUsername || !newPassword || !newClassName) {
      setUserNotice({ type: "error", message: "Semua kolom wajib diisi." });
      return;
    }
    if (newPassword.length < 8) {
      setUserNotice({ type: "error", message: "Password minimal 8 karakter." });
      return;
    }

    setSavingNewUser(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim(),
          password: newPassword,
          className: newClassName.trim(),
          permissions: newPermissions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat akun.");

      setUserNotice({ type: "success", message: data.message || "Akun berhasil dibuat." });
      setCreateDialogOpen(false);
      setNewUsername("");
      setNewPassword("");
      setShowNewPassword(false);
      setNewClassName("");
      setNewPermissions([]);
      await loadUsers();
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal membuat akun." });
    } finally {
      setSavingNewUser(false);
    }
  }

  function openDetailModal(user: AdminUserItem) {
    setDetailUser(user);
    setShowDetailPassword(false);
    setDetailDialogOpen(true);
  }

  function openEditModal(user: AdminUserItem) {
    setEditingUser(user);
    setEditUsername(user.username);
    setEditClassName(user.className || "");
    setEditPassword(user.passwordPlain || "");
    setEditPermissions(user.permissions || []);
    setShowEditPassword(false);
    setEditDialogOpen(true);
  }

  async function handleSaveEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setUserNotice(null);

    setSavingEditUser(true);
    try {
      const payload: {
        username: string;
        className: string;
        permissions: string[];
        password?: string;
      } = {
        username: editUsername.trim() || editingUser.username,
        className: editClassName.trim(),
        permissions: editPermissions,
      };
      if (editPassword.trim()) {
        if (editPassword.length < 8) {
          throw new Error("Password baru minimal 8 karakter.");
        }
        payload.password = editPassword.trim();
      }

      const res = await fetch(`/api/v1/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui akun.");

      setUserNotice({ type: "success", message: data.message || "Akun berhasil diperbarui." });
      setEditDialogOpen(false);
      await loadUsers();
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal memperbarui akun." });
    } finally {
      setSavingEditUser(false);
    }
  }

  async function handleToggleBlockUser(user: AdminUserItem) {
    const nextStatus = user.status === "active" ? "blocked" : "active";
    const confirmText = nextStatus === "blocked"
      ? `Apakah Anda yakin ingin memblokir akun "${user.username}"? Akun ini tidak akan dapat login.`
      : `Buka blokir akun "${user.username}"?`;

    if (!window.confirm(confirmText)) return;

    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status akun.");

      setUserNotice({ type: "success", message: `Status akun "${user.username}" berhasil diubah.` });
      await loadUsers();
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal mengubah status akun." });
    }
  }

  async function handleDeleteUser(user: AdminUserItem) {
    if (!window.confirm(`Hapus permanen akun "${user.username}" (${user.className})? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus akun.");

      setUserNotice({ type: "success", message: data.message || "Akun berhasil dihapus." });
      await loadUsers();
    } catch (err) {
      setUserNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal menghapus akun." });
    }
  }

  async function handleChangeRootPassword(e: React.FormEvent) {
    e.preventDefault();
    setRootPasswordNotice(null);

    if (!currentRootPassword || !newRootPassword) {
      setRootPasswordNotice({ type: "error", message: "Password saat ini dan password baru wajib diisi." });
      return;
    }
    if (newRootPassword.length < 12) {
      setRootPasswordNotice({ type: "error", message: "Password baru minimal 12 karakter untuk keamanan Superadmin." });
      return;
    }
    if (newRootPassword !== confirmRootPassword) {
      setRootPasswordNotice({ type: "error", message: "Konfirmasi password baru tidak cocok." });
      return;
    }

    setSavingRootPassword(true);
    try {
      const res = await fetch("/api/v1/admin/users/change-root-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentRootPassword,
          newPassword: newRootPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah password root.");

      setRootPasswordNotice({ type: "success", message: data.message || "Password Superadmin berhasil diperbarui." });
      setCurrentRootPassword("");
      setNewRootPassword("");
      setConfirmRootPassword("");
    } catch (err) {
      setRootPasswordNotice({ type: "error", message: err instanceof Error ? err.message : "Gagal mengubah password." });
    } finally {
      setSavingRootPassword(false);
    }
  }

  return (
    <div className="admin-accounts-container" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Sub-Navigation Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", overflowX: "auto" }}>
        <Button
          type="button"
          variant={activeTab === "users" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("users")}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Users size={16} />
          Kelola Admin Tefa
        </Button>
        <Button
          type="button"
          variant={activeTab === "root-password" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("root-password")}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <KeyRound size={16} />
          Password Superadmin
        </Button>
      </div>

      {/* TAB 1: KELOLA AKUN ADMIN */}
      {activeTab === "users" && (
        <section style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>Daftar Akun Admin Tefa</h2>
              <p style={{ color: "var(--muted-foreground)", fontSize: "0.875rem", margin: "0.25rem 0 0" }}>
                Buat dan kelola akun per kelas/jurusan serta atur hak akses halaman fitur untuk siswa.
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Button type="button" variant="outline" size="sm" onClick={loadUsers} disabled={loadingUsers}>
                <RefreshCw size={15} className={loadingUsers ? "spin" : ""} />
                Segarkan
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => {
                  setNewUsername("");
                  setNewPassword("");
                  setNewClassName("");
                  setNewPermissions(availablePermissions.map((p) => p.id));
                  setCreateDialogOpen(true);
                }}
              >
                <UserPlus size={16} />
                Tambah Admin Tefa
              </Button>
            </div>
          </div>

          {userNotice && (
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "0.5rem",
                backgroundColor: userNotice.type === "success" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                border: `1px solid ${userNotice.type === "success" ? "#10b981" : "#ef4444"}`,
                color: userNotice.type === "success" ? "#047857" : "#b91c1c",
                fontSize: "0.875rem",
              }}
            >
              {userNotice.message}
            </div>
          )}

          <div style={{ overflowX: "auto", border: "1px solid var(--border-color)", borderRadius: "0.5rem", background: "var(--card-bg)", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
            <Table>
              <thead>
                <tr style={{ background: "var(--muted-bg)", textAlign: "left", fontSize: "0.8125rem", borderBottom: "1px solid var(--border-color)" }}>
                  <th style={{ padding: "0.85rem 1rem", width: "45px" }}>#</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Username & Peran</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Kelas / Unit Tefa</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Password (Plaintext)</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Hak Akses Fitur</th>
                  <th style={{ padding: "0.85rem 1rem" }}>Status</th>
                  <th style={{ padding: "0.85rem 1rem", textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "0.875rem" }}>
                {loadingUsers ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "2.5rem 1rem", textAlign: "center", color: "var(--muted-foreground)" }}>
                      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}>
                        <RefreshCw size={18} className="spin" />
                        <span>Memuat daftar akun...</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "2.5rem 1rem", textAlign: "center", color: "var(--muted-foreground)" }}>
                      Belum ada akun Admin Tefa. Klik tombol "Tambah Admin Tefa" di atas untuk membuat akun pertama.
                    </td>
                  </tr>
                ) : (
                  users.map((u, idx) => {
                    const isSuper = u.role === "superadmin";
                    const isBlocked = u.status === "blocked";
                    const isPasswordVisible = !!visiblePasswords[u.id];
                    const plainPwd = u.passwordPlain || "";
                    const isCopied = copiedId === u.id;

                    return (
                      <tr key={u.id} style={{ borderTop: "1px solid var(--border-color)", transition: "background-color 0.15s ease" }}>
                        {/* 1. Index */}
                        <td style={{ padding: "0.75rem 1rem", color: "var(--muted-foreground)", fontSize: "0.8125rem", verticalAlign: "middle" }}>
                          {idx + 1}
                        </td>

                        {/* 2. Username & Role */}
                        <td style={{ padding: "0.75rem 1rem", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
                              {isSuper ? <Shield size={16} style={{ color: "#3b82f6", flexShrink: 0 }} /> : <UserCog size={16} style={{ flexShrink: 0 }} />}
                              <span>{u.username}</span>
                            </div>
                            <div>
                              <Badge
                                variant={isSuper ? "default" : "secondary"}
                                style={{
                                  fontSize: "0.6875rem",
                                  padding: "0.1rem 0.45rem",
                                  backgroundColor: isSuper ? "rgba(59, 130, 246, 0.15)" : undefined,
                                  color: isSuper ? "#2563eb" : undefined,
                                  border: isSuper ? "1px solid rgba(59, 130, 246, 0.3)" : undefined,
                                }}
                              >
                                {isSuper ? "Superadmin (Root)" : "Admin Tefa"}
                              </Badge>
                            </div>
                          </div>
                        </td>

                        {/* 3. Kelas / Unit */}
                        <td style={{ padding: "0.75rem 1rem", verticalAlign: "middle" }}>
                          <span style={{ fontWeight: u.className ? 500 : 400, color: u.className ? "inherit" : "var(--muted-foreground)" }}>
                            {u.className || "Sistem Administrator"}
                          </span>
                        </td>

                        {/* 4. Password Plaintext */}
                        <td style={{ padding: "0.75rem 1rem", verticalAlign: "middle" }}>
                          {plainPwd ? (
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.4rem",
                                background: "var(--muted-bg)",
                                padding: "0.25rem 0.5rem",
                                borderRadius: "0.375rem",
                                border: "1px solid var(--border-color)",
                              }}
                            >
                              <span
                                style={{
                                  fontFamily: "ui-monospace, monospace",
                                  fontSize: "0.8125rem",
                                  fontWeight: 500,
                                  letterSpacing: isPasswordVisible ? "normal" : "0.18em",
                                  minWidth: "75px",
                                }}
                              >
                                {isPasswordVisible ? plainPwd : "••••••••"}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(u.id)}
                                title={isPasswordVisible ? "Sembunyikan password" : "Lihat password"}
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                  padding: "0.15rem",
                                  display: "flex",
                                  alignItems: "center",
                                  color: "var(--muted-foreground)",
                                }}
                              >
                                {isPasswordVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyPassword(u.id, plainPwd)}
                                title="Salin password ke clipboard"
                                style={{
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                  padding: "0.15rem",
                                  display: "flex",
                                  alignItems: "center",
                                  color: isCopied ? "#10b981" : "var(--muted-foreground)",
                                }}
                              >
                                {isCopied ? <CheckCheck size={14} style={{ color: "#10b981" }} /> : <Copy size={14} />}
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", fontStyle: "italic" }}>
                              {isSuper ? "Tersimpan Terenkripsi (PBKDF2)" : "Belum diatur"}
                            </span>
                          )}
                        </td>

                        {/* 5. Hak Akses Fitur */}
                        <td style={{ padding: "0.75rem 1rem", verticalAlign: "middle" }}>
                          {isSuper ? (
                            <Badge variant="outline" style={{ color: "#10b981", borderColor: "#10b981", fontSize: "0.75rem", fontWeight: 600 }}>
                              Akses Penuh (Semua Fitur)
                            </Badge>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", maxWidth: "260px" }}>
                              <div style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                                {u.permissions ? u.permissions.length : 0} dari {availablePermissions.length} Fitur
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.2rem" }}>
                                {u.permissions && u.permissions.length > 0 ? (
                                  u.permissions.slice(0, 3).map((p) => (
                                    <span
                                      key={p}
                                      style={{
                                        fontSize: "0.6875rem",
                                        padding: "0.1rem 0.35rem",
                                        background: "var(--muted-bg)",
                                        borderRadius: "0.2rem",
                                        border: "1px solid var(--border-color)",
                                      }}
                                    >
                                      {availablePermissions.find((ap) => ap.id === p)?.label || p}
                                    </span>
                                  ))
                                ) : (
                                  <span style={{ fontSize: "0.75rem", color: "#ef4444" }}>Tidak ada akses</span>
                                )}
                                {u.permissions && u.permissions.length > 3 && (
                                  <span style={{ fontSize: "0.6875rem", padding: "0.1rem 0.35rem", color: "var(--muted-foreground)" }}>
                                    +{u.permissions.length - 3} lainnya
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </td>

                        {/* 6. Status */}
                        <td style={{ padding: "0.75rem 1rem", verticalAlign: "middle" }}>
                          <Badge
                            variant={isBlocked ? "destructive" : "outline"}
                            style={{
                              color: isBlocked ? "#ffffff" : "#10b981",
                              borderColor: isBlocked ? undefined : "#10b981",
                              fontSize: "0.75rem",
                            }}
                          >
                            {isBlocked ? "Diblokir" : "Aktif"}
                          </Badge>
                        </td>

                        {/* 7. Aksi */}
                        <td style={{ padding: "0.75rem 1rem", textAlign: "right", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.35rem" }}>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openDetailModal(u)}
                              title="Lihat detail lengkap akun & password"
                              style={{ display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.75rem", padding: "0.3rem 0.55rem" }}
                            >
                              <Info size={14} />
                              <span>Detail</span>
                            </Button>
                            {!isSuper && (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditModal(u)}
                                  title="Ubah username, password, kelas, atau hak akses"
                                  style={{ display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.75rem", padding: "0.3rem 0.55rem" }}
                                >
                                  <Pencil size={14} />
                                  <span>Edit</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleToggleBlockUser(u)}
                                  style={{
                                    color: isBlocked ? "#10b981" : "#ef4444",
                                    borderColor: isBlocked ? "#10b981" : "#ef4444",
                                    padding: "0.3rem 0.5rem",
                                  }}
                                  title={isBlocked ? "Buka Blokir" : "Blokir Akun"}
                                >
                                  {isBlocked ? <Unlock size={14} /> : <Lock size={14} />}
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteUser(u)}
                                  title="Hapus akun permanen"
                                  style={{ padding: "0.3rem 0.5rem" }}
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        </section>
      )}

      {/* TAB 2: UBAH PASSWORD SUPERADMIN */}
      {activeTab === "root-password" && (
        <section style={{ maxWidth: "600px", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>Keamanan Akun Superadmin</h2>
            <p style={{ color: "var(--muted-foreground)", fontSize: "0.875rem", margin: "0.25rem 0 0" }}>
              Perbarui password root/Superadmin. Password baru akan di-hash secara aman menggunakan PBKDF2-SHA512 dan disimpan di database.
            </p>
          </div>

          {rootPasswordNotice && (
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "0.5rem",
                backgroundColor: rootPasswordNotice.type === "success" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                border: `1px solid ${rootPasswordNotice.type === "success" ? "#10b981" : "#ef4444"}`,
                color: rootPasswordNotice.type === "success" ? "#047857" : "#b91c1c",
                fontSize: "0.875rem",
              }}
            >
              {rootPasswordNotice.message}
            </div>
          )}

          <form
            onSubmit={handleChangeRootPassword}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              padding: "1.5rem",
              borderRadius: "0.5rem",
              border: "1px solid var(--border-color)",
              background: "var(--card-bg)",
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Password Superadmin Saat Ini
              </label>
              <input
                type={showRootPasswords ? "text" : "password"}
                required
                value={currentRootPassword}
                onChange={(e) => setCurrentRootPassword(e.target.value)}
                placeholder="Masukkan password saat ini..."
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Password Baru (Minimal 12 Karakter)
              </label>
              <input
                type={showRootPasswords ? "text" : "password"}
                required
                minLength={12}
                value={newRootPassword}
                onChange={(e) => setNewRootPassword(e.target.value)}
                placeholder="Buat password baru yang kuat..."
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Konfirmasi Password Baru
              </label>
              <input
                type={showRootPasswords ? "text" : "password"}
                required
                minLength={12}
                value={confirmRootPassword}
                onChange={(e) => setConfirmRootPassword(e.target.value)}
                placeholder="Ketik ulang password baru..."
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowRootPasswords(!showRootPasswords)}
                style={{ fontSize: "0.8125rem", padding: "0.25rem 0.5rem" }}
              >
                {showRootPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                {showRootPasswords ? "Sembunyikan karakter" : "Tampilkan karakter"}
              </Button>
            </div>

            <Button type="submit" variant="default" disabled={savingRootPassword} style={{ alignSelf: "flex-start", marginTop: "0.5rem" }}>
              <KeyRound size={16} />
              {savingRootPassword ? "Menyimpan Password..." : "Simpan Password Baru"}
            </Button>
          </form>
        </section>
      )}

      {/* DIALOG 1: TAMBAH USER ADMIN TEFA */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent style={{ maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
          <DialogHeader>
            <DialogTitle>Tambah Akun Admin Tefa</DialogTitle>
            <DialogDescription>
              Buat akun khusus kelas/jurusan untuk mengoperasikan Teaching Factory sesuai hak akses yang diberikan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateUser} style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
            <div
              style={{
                padding: "0.75rem",
                borderRadius: "0.375rem",
                background: "rgba(59, 130, 246, 0.08)",
                border: "1px solid rgba(59, 130, 246, 0.2)",
                fontSize: "0.8125rem",
                color: "var(--foreground)",
              }}
            >
              💡 <strong>Penyimpanan Password Ganda:</strong> Password yang Anda masukkan akan otomatis di-hash menggunakan algoritma PBKDF2-SHA512 untuk autentikasi login yang aman, sekaligus disimpan versi plaintext agar Superadmin dapat melihat dan membagikan password ke kelas kapan saja.
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Username (Hanya huruf, angka, underscore)
              </label>
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="misal: tefa_rpl1"
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Nama Kelas / Kelompok Tefa
              </label>
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="misal: XII RPL 1"
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Password Akun (Minimal 8 karakter)
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan password admin kelas..."
                  style={{
                    width: "100%",
                    padding: "0.5rem 2.5rem 0.5rem 0.75rem",
                    borderRadius: "0.375rem",
                    border: "1px solid var(--border-color)",
                    background: "var(--input-bg, transparent)",
                    color: "inherit",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  style={{
                    position: "absolute",
                    right: "0.75rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--muted-foreground)",
                    display: "flex",
                    alignItems: "center",
                  }}
                  title={showNewPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <label style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                  Hak Akses Halaman & Fitur:
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.4rem" }}
                    onClick={() => setNewPermissions(availablePermissions.map((p) => p.id))}
                  >
                    Pilih Semua
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.4rem" }}
                    onClick={() => setNewPermissions([])}
                  >
                    Hapus Semua
                  </Button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.5rem", maxHeight: "200px", overflowY: "auto", border: "1px solid var(--border-color)", padding: "0.75rem", borderRadius: "0.375rem" }}>
                {availablePermissions.map((perm) => {
                  const checked = newPermissions.includes(perm.id);
                  return (
                    <label
                      key={perm.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.5rem",
                        fontSize: "0.8125rem",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewPermissions([...newPermissions, perm.id]);
                          } else {
                            setNewPermissions(newPermissions.filter((id) => id !== perm.id));
                          }
                        }}
                        style={{ marginTop: "0.2rem" }}
                      />
                      <div>
                        <strong>{perm.label}</strong>
                        <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>{perm.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="default" disabled={savingNewUser}>
                {savingNewUser ? "Menyimpan..." : "Buat Akun"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: DETAIL LENGKAP AKUN */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent style={{ maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
          <DialogHeader>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {detailUser?.role === "superadmin" ? (
                <Shield size={20} style={{ color: "#3b82f6" }} />
              ) : (
                <UserCog size={20} />
              )}
              <DialogTitle>Detail Akun: {detailUser?.username}</DialogTitle>
            </div>
            <DialogDescription>
              Informasi lengkap akun, kredensial password, dan daftar rincian hak akses fitur.
            </DialogDescription>
          </DialogHeader>

          {detailUser && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginTop: "1rem" }}>
              {/* Data Umum Akun */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "0.75rem",
                  padding: "1rem",
                  background: "var(--muted-bg)",
                  borderRadius: "0.5rem",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>Username</div>
                  <div style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{detailUser.username}</div>
                </div>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>Peran / Role</div>
                  <div>
                    <Badge variant={detailUser.role === "superadmin" ? "default" : "secondary"}>
                      {detailUser.role === "superadmin" ? "Superadmin (Root)" : "Admin Tefa"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>Nama Kelas / Kelompok</div>
                  <div style={{ fontWeight: 500 }}>{detailUser.className || "Sistem Administrator"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>Status Akun</div>
                  <div>
                    <Badge
                      variant={detailUser.status === "blocked" ? "destructive" : "outline"}
                      style={{ color: detailUser.status === "blocked" ? "#ffffff" : "#10b981", borderColor: detailUser.status === "blocked" ? undefined : "#10b981" }}
                    >
                      {detailUser.status === "blocked" ? "Diblokir" : "Aktif"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Password Plaintext Section */}
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "0.5rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--card-bg)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ fontSize: "0.8125rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <KeyRound size={15} style={{ color: "#f59e0b" }} />
                    Password Akun (Plaintext)
                  </label>
                  {detailUser.passwordPlain && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyPassword(detailUser.id, detailUser.passwordPlain)}
                      style={{ fontSize: "0.75rem", height: "1.75rem", padding: "0 0.5rem" }}
                    >
                      {copiedId === detailUser.id ? (
                        <>
                          <CheckCheck size={13} style={{ color: "#10b981", marginRight: "0.25rem" }} />
                          Tersalin!
                        </>
                      ) : (
                        <>
                          <Copy size={13} style={{ marginRight: "0.25rem" }} />
                          Salin Password
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {detailUser.passwordPlain ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "0.375rem",
                      background: "var(--muted-bg)",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "ui-monospace, monospace",
                        fontSize: "0.9375rem",
                        letterSpacing: showDetailPassword ? "normal" : "0.2em",
                        fontWeight: 600,
                      }}
                    >
                      {showDetailPassword ? detailUser.passwordPlain : "••••••••••••"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDetailPassword(!showDetailPassword)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--muted-foreground)",
                        display: "flex",
                        alignItems: "center",
                        padding: "0.25rem",
                      }}
                      title={showDetailPassword ? "Sembunyikan password" : "Lihat password"}
                    >
                      {showDetailPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: "0.8125rem", color: "var(--muted-foreground)", fontStyle: "italic", padding: "0.5rem 0" }}>
                    {detailUser.role === "superadmin"
                      ? "Password Superadmin tersimpan aman dalam bentuk hash enkripsi (PBKDF2-SHA512). Anda dapat mengatur ulang password di tab \"Password Superadmin\"."
                      : "Password akun ini belum tercatat dalam format plaintext (dibuat sebelum pembaruan sistem). Silakan klik tombol Edit untuk memperbarui password."}
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                  <div>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700 }}>Mode Password</div>
                    <div style={{ fontSize: "0.6875rem", color: "var(--muted-foreground)", marginTop: "0.15rem" }}>
                      {detailUser.passwordRotation?.mode === "random"
                        ? `Acak aktif · siklus ${detailUser.passwordRotation.cycleStart} · reset berikutnya ${detailUser.passwordRotation.nextCycleStart}`
                        : "Password default Admin12345678_"}
                    </div>
                  </div>
                  <div style={{ display: "inline-flex", padding: "0.1875rem", gap: "0.1875rem", borderRadius: "0.5rem", border: "1px solid var(--border-color)", background: "var(--muted-bg)" }}>
                    <Button
                      type="button"
                      size="sm"
                      variant={detailUser.passwordRotation?.mode === "default" ? "default" : "ghost"}
                      onClick={() => handleSetPasswordMode("default")}
                      style={{ height: "1.875rem", fontSize: "0.75rem" }}
                    >
                      Default
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={detailUser.passwordRotation?.mode === "random" ? "default" : "ghost"}
                      onClick={() => handleSetPasswordMode("random")}
                      style={{ height: "1.875rem", fontSize: "0.75rem" }}
                    >
                      Acak 3 Hari
                    </Button>
                  </div>
                </div>

                <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                  ℹ️ Sistem otomatis menyimpan enkripsi hash untuk login dan menampilkan password plaintext kepada Superadmin. Mode acak berubah saat hari ke-1 siklus 3 hari baru.
                </div>
              </div>

              {/* Rincian Hak Akses Fitur */}
              <div>
                <h4 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                  Matriks Hak Akses Halaman & Fitur:
                </h4>
                {detailUser.role === "superadmin" ? (
                  <div
                    style={{
                      padding: "0.75rem",
                      borderRadius: "0.375rem",
                      background: "rgba(16, 185, 129, 0.08)",
                      border: "1px solid rgba(16, 185, 129, 0.2)",
                      color: "#047857",
                      fontSize: "0.8125rem",
                      fontWeight: 500,
                    }}
                  >
                    ✓ Akun Superadmin memiliki akses penuh tanpa batas ke semua halaman, modul laporan, data finansial, dan pengaturan sistem.
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                      gap: "0.5rem",
                      maxHeight: "220px",
                      overflowY: "auto",
                      border: "1px solid var(--border-color)",
                      padding: "0.75rem",
                      borderRadius: "0.375rem",
                    }}
                  >
                    {availablePermissions.map((perm) => {
                      const hasAccess = detailUser.permissions.includes(perm.id);
                      return (
                        <div
                          key={perm.id}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "0.5rem",
                            fontSize: "0.8125rem",
                            padding: "0.35rem 0.5rem",
                            borderRadius: "0.25rem",
                            background: hasAccess ? "rgba(16, 185, 129, 0.05)" : "transparent",
                            border: `1px solid ${hasAccess ? "rgba(16, 185, 129, 0.2)" : "var(--border-color)"}`,
                          }}
                        >
                          <span style={{ color: hasAccess ? "#10b981" : "#9ca3af", marginTop: "0.1rem" }}>
                            {hasAccess ? <Check size={14} /> : <X size={14} />}
                          </span>
                          <div>
                            <div style={{ fontWeight: hasAccess ? 600 : 400, color: hasAccess ? "inherit" : "var(--muted-foreground)" }}>
                              {perm.label}
                            </div>
                            <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>{perm.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDetailDialogOpen(false)}>
                  Tutup
                </Button>
                {detailUser.role !== "superadmin" && (
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      setDetailDialogOpen(false);
                      openEditModal(detailUser);
                    }}
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
                  >
                    <Pencil size={14} />
                    Edit Akun Ini
                  </Button>
                )}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: EDIT USER ADMIN TEFA */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent style={{ maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
          <DialogHeader>
            <DialogTitle>Edit Akun "{editingUser?.username}"</DialogTitle>
            <DialogDescription>
              Ubah username, nama kelas, hak akses fitur, atau reset password akun ini.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEditUser} style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Username Akun
              </label>
              <input
                type="text"
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                placeholder="misal: tefa_rpl1"
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Nama Kelas / Kelompok Tefa
              </label>
              <input
                type="text"
                required
                value={editClassName}
                onChange={(e) => setEditClassName(e.target.value)}
                placeholder="misal: XII RPL 1"
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px solid var(--border-color)",
                  background: "var(--input-bg, transparent)",
                  color: "inherit",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.35rem" }}>
                Ubah Password (Kosongkan jika tidak ingin mengubah password)
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showEditPassword ? "text" : "password"}
                  minLength={8}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Ketik password baru (min 8 karakter)..."
                  style={{
                    width: "100%",
                    padding: "0.5rem 2.5rem 0.5rem 0.75rem",
                    borderRadius: "0.375rem",
                    border: "1px solid var(--border-color)",
                    background: "var(--input-bg, transparent)",
                    color: "inherit",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                  style={{
                    position: "absolute",
                    right: "0.75rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--muted-foreground)",
                    display: "flex",
                    alignItems: "center",
                  }}
                  title={showEditPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showEditPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: "0.25rem" }}>
                Password baru otomatis diperbarui ke hash enkripsi (untuk login) dan plaintext (untuk admin).
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <label style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                  Hak Akses Halaman & Fitur:
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.4rem" }}
                    onClick={() => setEditPermissions(availablePermissions.map((p) => p.id))}
                  >
                    Pilih Semua
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.4rem" }}
                    onClick={() => setEditPermissions([])}
                  >
                    Hapus Semua
                  </Button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.5rem", maxHeight: "200px", overflowY: "auto", border: "1px solid var(--border-color)", padding: "0.75rem", borderRadius: "0.375rem" }}>
                {availablePermissions.map((perm) => {
                  const checked = editPermissions.includes(perm.id);
                  return (
                    <label
                      key={perm.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.5rem",
                        fontSize: "0.8125rem",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEditPermissions([...editPermissions, perm.id]);
                          } else {
                            setEditPermissions(editPermissions.filter((id) => id !== perm.id));
                          }
                        }}
                        style={{ marginTop: "0.2rem" }}
                      />
                      <div>
                        <strong>{perm.label}</strong>
                        <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>{perm.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="default" disabled={savingEditUser}>
                {savingEditUser ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
