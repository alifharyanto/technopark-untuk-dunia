import "server-only";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import type { Booking, CatalogItem, ContactMessage } from "@/lib/data";

type DatabaseGlobal = typeof globalThis & { untukDuniaPoolPromise?: Promise<Pool> };
type CatalogRow = RowDataPacket & CatalogItem;
type BookingRow = RowDataPacket & {
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  problem: string;
  mode: Booking["mode"];
  media: string[] | string;
  createdAt: string | Date;
  status: Booking["status"];
};
type ContactMessageRow = RowDataPacket & {
  id: number;
  name: string;
  contactMethod: ContactMessage["contactMethod"];
  contactValue: string;
  message: string;
  createdAt: string | Date;
};
export type AdminLoginHistory = {
  id: number;
  username: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  createdAt: string;
};

const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "untuk_dunia",
};

function getConfig() {
  if (!/^[a-zA-Z0-9_]+$/.test(MYSQL_CONFIG.database)) throw new Error("MYSQL_DATABASE hanya boleh berisi huruf, angka, dan garis bawah.");
  if (!Number.isInteger(MYSQL_CONFIG.port) || MYSQL_CONFIG.port < 1 || MYSQL_CONFIG.port > 65535) throw new Error("MYSQL_PORT tidak valid.");
  return MYSQL_CONFIG;
}

async function initializePool(): Promise<Pool> {
  const config = getConfig();
  const adminPool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    waitForConnections: true,
    connectionLimit: 2,
  });
  try {
    await adminPool.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } catch (error) {
    await adminPool.end();
    throw new Error(`Tidak dapat menyiapkan database MySQL "${config.database}". Pastikan MySQL aktif dan akun dapat membuat database. ${getErrorMessage(error)}`);
  }
  await adminPool.end();

  const pool = mysql.createPool({
    ...config,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    dateStrings: true,
  });
  try {
    await runMigrations(pool);
    return pool;
  } catch (error) {
    await pool.end();
    throw new Error(`Inisialisasi database MySQL gagal. Periksa file migrations dan hak akses database. ${getErrorMessage(error)}`);
  }
}

async function getPool() {
  const global = globalThis as DatabaseGlobal;
  const poolPromise = global.untukDuniaPoolPromise ?? initializePool();
  global.untukDuniaPoolPromise = poolPromise;
  try {
    return await poolPromise;
  } catch (error) {
    if (global.untukDuniaPoolPromise === poolPromise) {
      delete global.untukDuniaPoolPromise;
    }
    throw error;
  }
}

async function runMigrations(pool: Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(255) NOT NULL PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  const directory = path.join(process.cwd(), "db", "migrations");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    const [appliedRows] = await pool.execute<RowDataPacket[]>(
      "SELECT version FROM schema_migrations WHERE version = ?",
      [file],
    );
    if (appliedRows.length) continue;

    const sql = await readFile(path.join(directory, file), "utf8");
    for (const statement of sql.split(";").map((part) => part.trim()).filter(Boolean)) {
      await pool.query(statement);
    }
    await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Kesalahan database tidak diketahui.";
}

export async function listCatalog() {
  const [rows] = await (await getPool()).query<CatalogRow[]>(`
    SELECT id, name, description, price, category, image
    FROM catalog ORDER BY created_at DESC, name
  `);
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}

export async function createCatalogItem(item: CatalogItem) {
  await (await getPool()).execute(
    "INSERT INTO catalog (id, name, description, price, category, image) VALUES (?, ?, ?, ?, ?, ?)",
    [item.id, item.name, item.description, item.price, item.category, item.image],
  );
  return item;
}

export async function findCatalogItem(id: string) {
  const [rows] = await (await getPool()).execute<CatalogRow[]>(
    "SELECT id, name, description, price, category, image FROM catalog WHERE id = ?",
    [id],
  );
  const item = rows[0];
  return item ? { ...item, price: Number(item.price) } : null;
}

export async function updateCatalogItem(id: string, item: Omit<CatalogItem, "id">) {
  const pool = await getPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "UPDATE catalog SET name = ?, description = ?, price = ?, category = ?, image = ? WHERE id = ?",
    [item.name, item.description, item.price, item.category, item.image, id],
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await pool.execute<RowDataPacket[]>("SELECT id FROM catalog WHERE id = ?", [id]);
  return rows.length > 0;
}

export async function removeCatalogItem(id: string) {
  const [result] = await (await getPool()).execute<ResultSetHeader>("DELETE FROM catalog WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

function mapBooking(row: BookingRow): Booking {
  const createdAt = row.createdAt instanceof Date ? row.createdAt : new Date(`${row.createdAt.replace(" ", "T")}Z`);
  const media = typeof row.media === "string" ? JSON.parse(row.media) as string[] : row.media;
  return { ...row, createdAt: createdAt.toISOString(), media };
}

const bookingFields = `code, name, phone, email, address, problem, mode, media,
  created_at AS createdAt, status`;

export async function listBookings() {
  const [rows] = await (await getPool()).query<BookingRow[]>(`SELECT ${bookingFields} FROM bookings ORDER BY created_at DESC`);
  return rows.map(mapBooking);
}

export async function findBooking(code: string) {
  const [rows] = await (await getPool()).execute<BookingRow[]>(
    `SELECT ${bookingFields} FROM bookings WHERE code = ?`,
    [code],
  );
  return rows[0] ? mapBooking(rows[0]) : null;
}

export async function createBooking(booking: Booking) {
  await (await getPool()).execute(
    `INSERT INTO bookings (code, name, phone, email, address, problem, mode, media, created_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      booking.code, booking.name, booking.phone, booking.email, booking.address,
      booking.problem, booking.mode, JSON.stringify(booking.media),
      booking.createdAt.slice(0, 23).replace("T", " "), booking.status,
    ],
  );
  return booking;
}

export async function createContactMessage(
  input: Omit<ContactMessage, "id" | "createdAt">,
): Promise<ContactMessage> {
  const createdAt = new Date();
  const [result] = await (await getPool()).execute<ResultSetHeader>(
    `INSERT INTO contact_messages (name, contact_method, contact_value, message, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.name,
      input.contactMethod,
      input.contactValue,
      input.message,
      createdAt.toISOString().slice(0, 23).replace("T", " "),
    ],
  );
  return { ...input, id: Number(result.insertId), createdAt: createdAt.toISOString() };
}

export async function listContactMessages(limit = 200): Promise<ContactMessage[]> {
  const [rows] = await (await getPool()).execute<ContactMessageRow[]>(
    `SELECT id, name, contact_method AS contactMethod, contact_value AS contactValue,
            message, created_at AS createdAt
     FROM contact_messages ORDER BY created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => ({
    ...row,
    id: Number(row.id),
    createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
  }));
}

export async function changeBookingStatus(code: string, status: Booking["status"]) {
  const pool = await getPool();
  const [result] = await pool.execute<ResultSetHeader>("UPDATE bookings SET status = ? WHERE code = ?", [status, code]);
  if (result.affectedRows > 0) return true;
  const [rows] = await pool.execute<RowDataPacket[]>("SELECT code FROM bookings WHERE code = ?", [code]);
  return rows.length > 0;
}

export async function getDashboardSummary() {
  const pool = await getPool();
  const [totals] = await pool.query<RowDataPacket[]>(`
    SELECT COUNT(*) AS bookings,
      SUM(CASE WHEN status != 'Selesai' THEN 1 ELSE 0 END) AS openBookings,
      SUM(CASE WHEN status = 'Selesai' THEN 1 ELSE 0 END) AS completedBookings
    FROM bookings
  `);
  const [catalogRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS count FROM catalog");
  return {
    bookings: Number(totals[0].bookings),
    openBookings: Number(totals[0].openBookings ?? 0),
    completedBookings: Number(totals[0].completedBookings ?? 0),
    catalogItems: Number(catalogRows[0].count),
  };
}

export async function isLoginIpBlocked(ipAddress: string) {
  const [rows] = await (await getPool()).execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS failures FROM admin_login_history
     WHERE ip_address = ? AND success = 0 AND created_at >= NOW() - INTERVAL 15 MINUTE`,
    [ipAddress],
  );
  return Number(rows[0].failures) >= 10;
}

export async function recordAdminLogin(input: {
  username: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
}) {
  await (await getPool()).execute(
    `INSERT INTO admin_login_history (username, ip_address, user_agent, success)
     VALUES (?, ?, ?, ?)`,
    [input.username.slice(0, 100), input.ipAddress.slice(0, 45), input.userAgent.slice(0, 512), input.success],
  );
}

export async function listAdminLoginHistory(limit = 100): Promise<AdminLoginHistory[]> {
  const [rows] = await (await getPool()).execute<RowDataPacket[]>(
    `SELECT id, username, ip_address AS ipAddress, user_agent AS userAgent,
            success, created_at AS createdAt
     FROM admin_login_history ORDER BY created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    username: String(row.username),
    ipAddress: String(row.ipAddress),
    userAgent: String(row.userAgent),
    success: Boolean(row.success),
    createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
  }));
}
