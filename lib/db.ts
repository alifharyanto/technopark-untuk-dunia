import "server-only";

import { pbkdf2Sync, randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import type { Booking, BookingCustomerDetails, CatalogItem, CatalogOrder, CatalogOrderCustomerDetails, ContactMessage, FinanceLedger, FinanceTransaction, KaryaItem } from "@/lib/data";
import { generateUniqueKaryaSlug } from "@/lib/karya-slug";
import { createCatalogSlug } from "@/lib/catalog-slug";
import { RATING_LINK_DURATION_MS, isRatingLinkExpired } from "@/lib/rating-link";
import { DEFAULT_ADMIN_PASSWORD, generateRandomAdminPassword } from "@/lib/admin-password";
import {
  addDaysYmd,
  calculateIncomeDistribution,
  diffDaysYmd,
  getJakartaNowParts,
  getThreeDayCycleWindowForDate,
  isValidYmd,
  type IncomeMemberInput,
} from "@/lib/tefa-petugas";

type DatabaseGlobal = typeof globalThis & { untukDuniaPoolPromise?: Promise<Pool> };
type CatalogRow = RowDataPacket & CatalogItem;
type KaryaRow = RowDataPacket & {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage: string | null;
  category: string;
  creatorName?: string;
  creatorTeam?: string;
  creatorClass?: string;
  creatorUnit?: string;
  creatorBatch?: string;
  projectDate: string | null;
  status: KaryaItem["status"];
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};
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
  serviceType?: Booking["serviceType"];
  className?: string;
  major?: string;
  printSheets?: number | string;
  printUnitPrice?: number | string;
  printTotalPrice?: number | string;
  colorMode?: string;
  color_mode?: string;
  whatsapp?: string;
  printDescription?: string;
  cancellationReason?: string;
};
type ContactMessageRow = RowDataPacket & {
  id: number;
  name: string;
  contactMethod: ContactMessage["contactMethod"];
  contactValue: string;
  message: string;
  createdAt: string | Date;
};
type FinanceTransactionRow = RowDataPacket & {
  id: number;
  type: FinanceTransaction["type"];
  amount: number | string;
  description: string;
  attachment: string | null;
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
  host: process.env.TIDB_HOST || process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.TIDB_PORT || process.env.MYSQL_PORT || (process.env.TIDB_HOST ? 4000 : 3306)),
  user: process.env.TIDB_USER || process.env.MYSQL_USER || "root",
  password: process.env.TIDB_PASSWORD || process.env.MYSQL_PASSWORD || "",
  database: process.env.TIDB_DATABASE || process.env.MYSQL_DATABASE || "untuk_dunia",
  tls: process.env.MYSQL_TLS === "true" || Boolean(process.env.TIDB_HOST),
};

function getConfig() {
  if (!/^[a-zA-Z0-9_]+$/.test(MYSQL_CONFIG.database)) throw new Error("MYSQL_DATABASE hanya boleh berisi huruf, angka, dan garis bawah.");
  if (!Number.isInteger(MYSQL_CONFIG.port) || MYSQL_CONFIG.port < 1 || MYSQL_CONFIG.port > 65535) throw new Error("MYSQL_PORT tidak valid.");
  return MYSQL_CONFIG;
}

function isTransientConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; errno?: number; syscall?: string; fatal?: boolean; message?: string };
  const transientCodes = new Set([
    "ECONNRESET",
    "PROTOCOL_CONNECTION_LOST",
    "ETIMEDOUT",
    "EPIPE",
    "ECONNREFUSED",
    "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
    "ER_NO_DB_ERROR",
    "ER_BAD_DB_ERROR",
  ]);
  if (err.code && transientCodes.has(err.code)) return true;
  if (err.errno === 1046 || err.errno === 1049 || err.errno === -4077 || err.errno === -4078) return true;
  if (err.syscall === "read" && err.fatal === true) return true;
  if (typeof err.message === "string" && (
    err.message.includes("ECONNRESET") ||
    err.message.includes("Connection lost") ||
    err.message.includes("No database selected") ||
    err.message.includes("closed")
  )) {
    return true;
  }
  return false;
}

function wrapPoolWithRetry(pool: Pool): Pool {
  const originalExecute = pool.execute.bind(pool);
  const originalQuery = pool.query.bind(pool);
  const originalGetConnection = pool.getConnection.bind(pool);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pool.execute = (async (sql: any, values: any) => {
    try {
      return await originalExecute(sql, values);
    } catch (error) {
      if (isTransientConnectionError(error)) {
        console.warn(`[database] Gangguan koneksi (${(error as { code?: string })?.code || "RECONNECT"}), mereset pool & mencoba ulang...`);
        const global = globalThis as DatabaseGlobal;
        delete global.untukDuniaPoolPromise;
        try {
          return await originalExecute(sql, values);
        } catch (retryError) {
          throw retryError;
        }
      }
      throw error;
    }
  }) as typeof pool.execute;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pool.query = (async (sql: any, values: any) => {
    try {
      return await originalQuery(sql, values);
    } catch (error) {
      if (isTransientConnectionError(error)) {
        console.warn(`[database] Gangguan koneksi (${(error as { code?: string })?.code || "RECONNECT"}), mereset pool & mencoba ulang...`);
        const global = globalThis as DatabaseGlobal;
        delete global.untukDuniaPoolPromise;
        try {
          return await originalQuery(sql, values);
        } catch (retryError) {
          throw retryError;
        }
      }
      throw error;
    }
  }) as typeof pool.query;

  pool.getConnection = (async () => {
    try {
      return await originalGetConnection();
    } catch (error) {
      if (isTransientConnectionError(error)) {
        console.warn(`[database] Gangguan saat getConnection (${(error as { code?: string })?.code || "ECONNRESET"}), mencoba ulang...`);
        return await originalGetConnection();
      }
      throw error;
    }
  }) as typeof pool.getConnection;

  return pool;
}

async function initializePool(): Promise<Pool> {
  const config = getConfig();
  const rawPool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    ...(config.tls ? { ssl: { rejectUnauthorized: true } } : {}),
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 10,
    idleTimeout: 30000,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    charset: "utf8mb4",
    dateStrings: true,
  });

  const poolTarget = ((rawPool as unknown as { pool?: { on?: (event: string, cb: (err: unknown) => void) => void } }).pool ?? rawPool) as unknown as {
    on?: (event: string, cb: (err: unknown) => void) => void;
  };
  poolTarget.on?.("error", (err: unknown) => {
    console.warn("[database pool] Connection error:", (err as Error)?.message || err);
    if (isTransientConnectionError(err)) {
      const global = globalThis as DatabaseGlobal;
      delete global.untukDuniaPoolPromise;
    }
  });

  const pool = wrapPoolWithRetry(rawPool);
  try {
    await runMigrations(pool);
    await ensureEssentialColumns(pool);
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

export async function getDatabasePool() {
  return getPool();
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
    if (file === "007_catalog_orders.sql") {
      const [catalogColumns] = await pool.execute<RowDataPacket[]>(`
        SELECT COLUMN_NAME AS columnName
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog'
          AND COLUMN_NAME IN ('slug', 'stock')
      `);
      const [orderTables] = await pool.execute<RowDataPacket[]>(`
        SELECT TABLE_NAME AS tableName
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
      `);
      const hasSlug = catalogColumns.some((row) => row.columnName === "slug");
      const hasStock = catalogColumns.some((row) => row.columnName === "stock");
      if (hasSlug && hasStock && orderTables.length) {
        await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        continue;
      }
    }
    if (file === "008_catalog_order_request_metadata.sql") {
      const [orderTables] = await pool.execute<RowDataPacket[]>(`
        SELECT TABLE_NAME AS tableName
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
      `);
      if (!orderTables.length) {
        await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        continue;
      }
      const [orderColumns] = await pool.execute<RowDataPacket[]>(`
        SELECT COLUMN_NAME AS columnName
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
          AND COLUMN_NAME IN ('ip_address', 'user_agent')
      `);
      const hasIp = orderColumns.some((row) => row.columnName === "ip_address");
      const hasAgent = orderColumns.some((row) => row.columnName === "user_agent");
      if (!hasIp) await pool.execute("ALTER TABLE catalog_orders ADD COLUMN ip_address VARCHAR(45) NOT NULL DEFAULT 'unknown' AFTER note");
      if (!hasAgent) await pool.execute("ALTER TABLE catalog_orders ADD COLUMN user_agent VARCHAR(512) NOT NULL DEFAULT '' AFTER ip_address");
      await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
      continue;
    }
    if (file === "013_karya_creator_details.sql") {
      const [karyaTables] = await pool.execute<RowDataPacket[]>(`
        SELECT TABLE_NAME AS tableName
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya'
      `);
      if (!karyaTables.length) {
        await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        continue;
      }
      const [karyaColumns] = await pool.execute<RowDataPacket[]>(`
        SELECT COLUMN_NAME AS columnName
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya'
          AND COLUMN_NAME IN ('creator_name', 'creator_class', 'creator_batch')
      `);
      const hasCreatorName = karyaColumns.some((row) => row.columnName === "creator_name");
      const hasCreatorClass = karyaColumns.some((row) => row.columnName === "creator_class");
      const hasCreatorBatch = karyaColumns.some((row) => row.columnName === "creator_batch");
      if (!hasCreatorName) await pool.execute("ALTER TABLE karya ADD COLUMN creator_name VARCHAR(120) NOT NULL DEFAULT '' AFTER category");
      if (!hasCreatorClass) await pool.execute("ALTER TABLE karya ADD COLUMN creator_class VARCHAR(60) NOT NULL DEFAULT '' AFTER creator_name");
      if (!hasCreatorBatch) await pool.execute("ALTER TABLE karya ADD COLUMN creator_batch VARCHAR(40) NOT NULL DEFAULT '' AFTER creator_class");
      await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
      continue;
    }
    if (file === "014_karya_creator_unit.sql") {
      const [karyaTables] = await pool.execute<RowDataPacket[]>(`
        SELECT TABLE_NAME AS tableName
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya'
      `);
      if (!karyaTables.length) {
        await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        continue;
      }
      const [karyaColumns] = await pool.execute<RowDataPacket[]>(`
        SELECT COLUMN_NAME AS columnName
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'karya'
          AND COLUMN_NAME = 'creator_unit'
      `);
      const hasCreatorUnit = karyaColumns.some((row) => row.columnName === "creator_unit");
      if (!hasCreatorUnit) await pool.execute("ALTER TABLE karya ADD COLUMN creator_unit VARCHAR(100) NOT NULL DEFAULT '' AFTER creator_class");
      await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
      continue;
    }
    if (file === "015_printing_color_mode.sql") {
      const [bookingTables] = await pool.execute<RowDataPacket[]>(`
        SELECT TABLE_NAME AS tableName
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings'
      `);
      if (!bookingTables.length) {
        await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        continue;
      }
      const [bookingColumns] = await pool.execute<RowDataPacket[]>(`
        SELECT COLUMN_NAME AS columnName
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings'
          AND COLUMN_NAME = 'color_mode'
      `);
      const hasColorMode = bookingColumns.some((row) => row.columnName === "color_mode");
      if (!hasColorMode) await pool.execute("ALTER TABLE bookings ADD COLUMN color_mode VARCHAR(50) NOT NULL DEFAULT 'Berwarna' AFTER print_total_price");
      await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
      continue;
    }

    const sql = await readFile(path.join(directory, file), "utf8");
    for (const statement of sql.split(";").map((part) => part.trim()).filter(Boolean)) {
      await pool.query(statement);
    }
    await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
  }

  // Pastikan kolom password_plain tersedia pada tabel admin_users
  try {
    const [adminCols] = await pool.execute<RowDataPacket[]>(`
      SELECT COLUMN_NAME AS columnName
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admin_users'
        AND COLUMN_NAME = 'password_plain'
    `);
    if (!adminCols.length) {
      await pool.execute("ALTER TABLE admin_users ADD COLUMN password_plain VARCHAR(255) NOT NULL DEFAULT '' AFTER password_hash");
    }
  } catch {
    // Abaikan jika tabel belum ada atau permission terbatas
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Kesalahan database tidak diketahui.";
}

export async function listCatalog() {
  const [rows] = await (await getPool()).query<CatalogRow[]>(`
    SELECT id, slug, name, description, price, stock, category, image
    FROM catalog ORDER BY created_at DESC, name
  `);
  return rows.map((row) => ({ ...row, slug: row.slug || row.id, price: Number(row.price), stock: Number(row.stock) }));
}

export async function createCatalogItem(item: CatalogItem) {
  const pool = await getPool();
  const [slugRows] = await pool.query<RowDataPacket[]>("SELECT slug FROM catalog");
  const used = slugRows.map((row) => String(row.slug));
  const base = createCatalogSlug(item.name);
  let slug = base;
  let suffix = 2;
  while (used.includes(slug)) slug = `${base}-${suffix++}`;
  await pool.execute(
    "INSERT INTO catalog (id, slug, name, description, price, stock, category, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [item.id, slug, item.name, item.description, item.price, item.stock, item.category, item.image],
  );
  return { ...item, slug };
}

export async function findCatalogItem(id: string) {
  const [rows] = await (await getPool()).execute<CatalogRow[]>(
    "SELECT id, slug, name, description, price, stock, category, image FROM catalog WHERE id = ?",
    [id],
  );
  const item = rows[0];
  return item ? { ...item, slug: item.slug || item.id, price: Number(item.price), stock: Number(item.stock) } : null;
}

export async function findCatalogItemBySlug(slug: string) {
  const [rows] = await (await getPool()).execute<CatalogRow[]>(
    "SELECT id, slug, name, description, price, stock, category, image FROM catalog WHERE slug = ? LIMIT 1",
    [slug],
  );
  const item = rows[0];
  return item ? { ...item, slug: item.slug || item.id, price: Number(item.price), stock: Number(item.stock) } : null;
}

export async function updateCatalogItem(id: string, item: Omit<CatalogItem, "id">) {
  const pool = await getPool();
  const [slugRows] = await pool.execute<RowDataPacket[]>("SELECT id, slug FROM catalog WHERE id = ?", [id]);
  const current = slugRows[0];
  const slug = current?.slug ? String(current.slug) : createCatalogSlug(item.name);
  const [result] = await pool.execute<ResultSetHeader>(
    "UPDATE catalog SET slug = ?, name = ?, description = ?, price = ?, stock = ?, category = ?, image = ? WHERE id = ?",
    [slug, item.name, item.description, item.price, item.stock, item.category, item.image, id],
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await pool.execute<RowDataPacket[]>("SELECT id FROM catalog WHERE id = ?", [id]);
  return rows.length > 0;
}

export async function removeCatalogItem(id: string) {
  const [result] = await (await getPool()).execute<ResultSetHeader>("DELETE FROM catalog WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

const karyaFields = `id, title, slug, summary, content, cover_image AS coverImage,
  category, creator_name AS creatorName, creator_team AS creatorTeam,
  creator_class AS creatorClass, creator_unit AS creatorUnit,
  creator_batch AS creatorBatch, project_date AS projectDate, status,
  display_order AS displayOrder, created_at AS createdAt, updated_at AS updatedAt`;

function mapKarya(row: KaryaRow): KaryaItem {
  return {
    ...row,
    creatorName: row.creatorName ? String(row.creatorName) : "",
    creatorTeam: row.creatorTeam ? String(row.creatorTeam) : "",
    creatorClass: row.creatorClass ? String(row.creatorClass) : "",
    creatorUnit: row.creatorUnit ? String(row.creatorUnit) : "",
    creatorBatch: row.creatorBatch ? String(row.creatorBatch) : "",
    projectDate: row.projectDate ? String(row.projectDate).slice(0, 10) : null,
    displayOrder: Number(row.displayOrder),
    createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
    updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
  };
}

export async function listPublishedKarya(): Promise<KaryaItem[]> {
  const [rows] = await (await getPool()).query<KaryaRow[]>(
    `SELECT ${karyaFields} FROM karya
     WHERE status = 'published'
     ORDER BY display_order, project_date DESC, created_at DESC`,
  );
  return rows.map(mapKarya);
}

export async function listAdminKarya(): Promise<KaryaItem[]> {
  const [rows] = await (await getPool()).query<KaryaRow[]>(
    `SELECT ${karyaFields} FROM karya
     ORDER BY display_order, updated_at DESC`,
  );
  return rows.map(mapKarya);
}

export async function findPublishedKaryaBySlug(slug: string): Promise<KaryaItem | null> {
  const [rows] = await (await getPool()).execute<KaryaRow[]>(
    `SELECT ${karyaFields} FROM karya WHERE slug = ? AND status = 'published' LIMIT 1`,
    [slug],
  );
  return rows[0] ? mapKarya(rows[0]) : null;
}

export async function findKaryaSlugRedirect(slug: string): Promise<string | null> {
  const [rows] = await (await getPool()).execute<RowDataPacket[]>(
    `SELECT karya.slug
     FROM karya_slug_redirects redirects
     JOIN karya ON karya.id = redirects.karya_id
     WHERE redirects.old_slug = ? AND karya.status = 'published'
     LIMIT 1`,
    [slug],
  );
  return rows[0] ? String(rows[0].slug) : null;
}

export async function saveKarya(input: {
  id?: string;
  title: string;
  summary: string;
  content: string;
  coverImage: string | null;
  category: string;
  creatorName?: string;
  creatorTeam?: string;
  creatorClass?: string;
  creatorUnit?: string;
  creatorBatch?: string;
  projectDate: string | null;
  status: KaryaItem["status"];
}) {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let existing: KaryaRow | undefined;
    if (input.id) {
      const [existingRows] = await connection.execute<KaryaRow[]>(
        `SELECT ${karyaFields} FROM karya WHERE id = ? FOR UPDATE`,
        [input.id],
      );
      existing = existingRows[0];
    }
    if (input.id && !existing) throw new Error("Karya yang akan diubah tidak ditemukan.");
    if (input.status === "published" && !input.coverImage) {
      throw new Error("Unggah gambar cover sebelum menerbitkan karya.");
    }

    const [slugRows] = await connection.query<RowDataPacket[]>(
      `SELECT slug FROM karya
       UNION SELECT old_slug AS slug FROM karya_slug_redirects`,
    );
    const usedSlugs = slugRows
      .map((row) => String(row.slug))
      .filter((slug) => slug !== existing?.slug);
    const slug = generateUniqueKaryaSlug(input.title, usedSlugs);
    let displayOrder = Number(existing?.displayOrder ?? 0);
    if (!existing) {
      const [orderRows] = await connection.query<RowDataPacket[]>(
        "SELECT COALESCE(MAX(display_order), 0) + 1 AS nextOrder FROM karya",
      );
      displayOrder = Number(orderRows[0].nextOrder);
    }
    const id = existing?.id ?? crypto.randomUUID();

    if (existing && existing.slug !== slug) {
      await connection.execute(
        "INSERT INTO karya_slug_redirects (old_slug, karya_id) VALUES (?, ?)",
        [existing.slug, existing.id],
      );
    }

    if (existing) {
      await connection.execute(
        `UPDATE karya
         SET title = ?, slug = ?, summary = ?, content = ?, cover_image = ?,
             category = ?, creator_name = ?, creator_team = ?, creator_class = ?, creator_unit = ?, creator_batch = ?,
             project_date = ?, status = ?
         WHERE id = ?`,
        [
          input.title, slug, input.summary, input.content, input.coverImage,
          input.category, input.creatorName?.trim() || "", input.creatorTeam?.trim() || "",
          input.creatorClass?.trim() || "", input.creatorUnit?.trim() || "",
          input.creatorBatch?.trim() || "", input.projectDate, input.status, existing.id,
        ],
      );
    } else {
      await connection.execute(
        `INSERT INTO karya
         (id, title, slug, summary, content, cover_image, category, creator_name, creator_team, creator_class, creator_unit, creator_batch, project_date, status, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, input.title, slug, input.summary, input.content, input.coverImage,
          input.category, input.creatorName?.trim() || "", input.creatorTeam?.trim() || "",
          input.creatorClass?.trim() || "", input.creatorUnit?.trim() || "",
          input.creatorBatch?.trim() || "", input.projectDate, input.status, displayOrder,
        ],
      );
    }

    await connection.commit();
    const now = new Date().toISOString();
    return {
      item: {
        id,
        ...input,
        creatorName: input.creatorName?.trim() || "",
        creatorTeam: input.creatorTeam?.trim() || "",
        creatorClass: input.creatorClass?.trim() || "",
        creatorUnit: input.creatorUnit?.trim() || "",
        creatorBatch: input.creatorBatch?.trim() || "",
        slug,
        displayOrder,
        createdAt: existing ? mapKarya(existing).createdAt : now,
        updatedAt: now,
      } satisfies KaryaItem,
      previousCoverImage: existing?.coverImage ?? null,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteKarya(id: string) {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<KaryaRow[]>(
      `SELECT ${karyaFields} FROM karya WHERE id = ? FOR UPDATE`,
      [id],
    );
    if (!rows[0]) {
      await connection.rollback();
      return null;
    }
    await connection.execute("DELETE FROM karya WHERE id = ?", [id]);
    await connection.commit();
    return mapKarya(rows[0]);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function reorderKarya(ids: string[]) {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<RowDataPacket[]>("SELECT id FROM karya FOR UPDATE");
    const existingIds = rows.map((row) => String(row.id));
    if (ids.length !== existingIds.length || new Set(ids).size !== ids.length
      || ids.some((id) => !existingIds.includes(id))) {
      throw new Error("Urutan karya berubah. Muat ulang daftar sebelum mencoba lagi.");
    }
    for (const [index, id] of ids.entries()) {
      await connection.execute("UPDATE karya SET display_order = ? WHERE id = ?", [index + 1, id]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function mapBooking(row: BookingRow): Booking {
  const createdAt = row.createdAt instanceof Date ? row.createdAt : new Date(`${row.createdAt.replace(" ", "T")}Z`);
  const media = typeof row.media === "string" ? JSON.parse(row.media) as string[] : row.media;
  return {
    ...row,
    createdAt: createdAt.toISOString(),
    media,
    serviceType: row.serviceType ?? "general",
    className: row.className ?? "",
    major: row.major ?? "",
    printSheets: row.printSheets === undefined ? 0 : Number(row.printSheets),
    printUnitPrice: row.printUnitPrice === undefined ? 2000 : Number(row.printUnitPrice),
    printTotalPrice: row.printTotalPrice === undefined ? 0 : Number(row.printTotalPrice),
    colorMode: row.colorMode ?? row.color_mode ?? "Berwarna",
    whatsapp: row.whatsapp ?? "",
    printDescription: row.printDescription ?? "",
    cancellationReason: row.cancellationReason ?? "",
  };
}

const bookingFields = `code, name, phone, email, address, problem, mode, media,
  created_at AS createdAt, status,
  service_type AS serviceType, class_name AS className, major,
  print_sheets AS printSheets, print_unit_price AS printUnitPrice,
  print_total_price AS printTotalPrice,
  color_mode AS colorMode,
  whatsapp, print_description AS printDescription,
  cancellation_reason AS cancellationReason`;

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

export async function updateBookingCustomer(code: string, customer: BookingCustomerDetails) {
  await (await getPool()).execute(
    "UPDATE bookings SET name = ?, phone = ?, email = ?, address = ? WHERE code = ?",
    [customer.name, customer.phone, customer.email, customer.address, code],
  );
  return findBooking(code);
}

export async function createBooking(booking: Booking) {
  await (await getPool()).execute(
    `INSERT INTO bookings (
       code, name, phone, email, address, problem, mode, media, created_at, status,
       service_type, class_name, major, whatsapp, print_description,
       print_sheets, print_unit_price, print_total_price, color_mode, cancellation_reason
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      booking.code, booking.name, booking.phone, booking.email, booking.address,
      booking.problem, booking.mode, JSON.stringify(booking.media),
      booking.createdAt.slice(0, 23).replace("T", " "), booking.status,
      booking.serviceType ?? "general",
      booking.className ?? "",
      booking.major ?? "",
      booking.whatsapp ?? booking.phone ?? "",
      booking.printDescription ?? "",
      booking.printSheets ?? 0,
      booking.printUnitPrice ?? 2000,
      booking.printTotalPrice ?? 0,
      booking.colorMode ?? "Berwarna",
      booking.cancellationReason ?? "",
    ],
  );
  return booking;
}

type CatalogOrderRow = RowDataPacket & {
  code: string;
  catalogId: string;
  itemName: string;
  quantity: number | string;
  unitPrice: number | string;
  totalPrice: number | string;
  name: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: "Bayar di tempat";
  status: CatalogOrder["status"];
  createdAt: string | Date;
  ipAddress: string;
  userAgent: string;
};

function mapCatalogOrder(row: CatalogOrderRow): CatalogOrder {
  return {
    ...row,
    catalogId: row.catalogId,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
    totalPrice: Number(row.totalPrice),
    createdAt: typeof row.createdAt === "string" ? row.createdAt : row.createdAt.toISOString(),
    ipAddress: row.ipAddress || "unknown",
    userAgent: row.userAgent || "",
  };
}

export async function createCatalogOrder(order: CatalogOrder) {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [stockRows] = await connection.execute<RowDataPacket[]>(
      "SELECT stock FROM catalog WHERE id = ? LIMIT 1",
      [order.catalogId],
    );
    if (!stockRows.length) throw new Error("Produk tidak ditemukan.");
    const stock = Number(stockRows[0].stock);
    if (stock < order.quantity) throw new Error("Stok tidak mencukupi untuk jumlah pesanan ini.");
    await connection.execute(
      "UPDATE catalog SET stock = stock - ? WHERE id = ? AND stock >= ?",
      [order.quantity, order.catalogId, order.quantity],
    );
    const [metadataColumns] = await connection.execute<RowDataPacket[]>(`
      SELECT COLUMN_NAME AS columnName
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
        AND COLUMN_NAME IN ('ip_address', 'user_agent')
    `);
    const hasIp = metadataColumns.some((row) => row.columnName === "ip_address");
    const hasAgent = metadataColumns.some((row) => row.columnName === "user_agent");
    if (hasIp && hasAgent) {
      await connection.execute(
        `INSERT INTO catalog_orders
         (code, catalog_id, item_name, quantity, unit_price, total_price, name, phone, address, note, ip_address, user_agent, payment_method, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.code, order.catalogId, order.itemName, order.quantity, order.unitPrice, order.totalPrice,
          order.name, order.phone, order.address, order.note, order.ipAddress, order.userAgent, order.paymentMethod, order.status,
          order.createdAt.slice(0, 23).replace("T", " "),
        ],
      );
    } else {
      await connection.execute(
        `INSERT INTO catalog_orders
         (code, catalog_id, item_name, quantity, unit_price, total_price, name, phone, address, note, payment_method, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.code, order.catalogId, order.itemName, order.quantity, order.unitPrice, order.totalPrice,
          order.name, order.phone, order.address, order.note, order.paymentMethod, order.status,
          order.createdAt.slice(0, 23).replace("T", " "),
        ],
      );
    }
    await connection.commit();
    return order;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function findCatalogOrder(code: string) {
  const pool = await getPool();
  const [metadataColumns] = await pool.execute<RowDataPacket[]>(`
    SELECT COLUMN_NAME AS columnName
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
      AND COLUMN_NAME IN ('ip_address', 'user_agent')
  `);
  const hasIp = metadataColumns.some((row) => row.columnName === "ip_address");
  const hasAgent = metadataColumns.some((row) => row.columnName === "user_agent");
  const [rows] = await pool.execute<CatalogOrderRow[]>(`
    SELECT code, catalog_id AS catalogId, item_name AS itemName, quantity,
      unit_price AS unitPrice, total_price AS totalPrice, name, phone, address, note,
      ${hasIp ? "ip_address AS ipAddress" : "'unknown' AS ipAddress"},
      ${hasAgent ? "user_agent AS userAgent" : "'' AS userAgent"},
      payment_method AS paymentMethod, status, created_at AS createdAt
    FROM catalog_orders WHERE code = ? LIMIT 1
  `, [code]);
  return rows[0] ? mapCatalogOrder(rows[0]) : null;
}

export async function listCatalogOrders() {
  const pool = await getPool();
  const [metadataColumns] = await pool.execute<RowDataPacket[]>(`
    SELECT COLUMN_NAME AS columnName
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_orders'
      AND COLUMN_NAME IN ('ip_address', 'user_agent')
  `);
  const hasIp = metadataColumns.some((row) => row.columnName === "ip_address");
  const hasAgent = metadataColumns.some((row) => row.columnName === "user_agent");
  const [rows] = await pool.execute<CatalogOrderRow[]>(`
    SELECT code, catalog_id AS catalogId, item_name AS itemName, quantity,
      unit_price AS unitPrice, total_price AS totalPrice, name, phone, address, note,
      ${hasIp ? "ip_address AS ipAddress" : "'unknown' AS ipAddress"},
      ${hasAgent ? "user_agent AS userAgent" : "'' AS userAgent"},
      payment_method AS paymentMethod, status, created_at AS createdAt
    FROM catalog_orders ORDER BY created_at DESC
  `);
  return rows.map(mapCatalogOrder);
}

export async function updateCatalogOrderStatus(code: string, status: CatalogOrder["status"]) {
  const [result] = await (await getPool()).execute<ResultSetHeader>(
    "UPDATE catalog_orders SET status = ? WHERE code = ?",
    [status, code],
  );
  return result.affectedRows > 0;
}

export async function updateCatalogOrder(code: string, details: CatalogOrderCustomerDetails) {
  const [result] = await (await getPool()).execute<ResultSetHeader>(
    "UPDATE catalog_orders SET name = ?, phone = ?, address = ?, note = ? WHERE code = ?",
    [details.name, details.phone, details.address, details.note, code],
  );
  if (result.affectedRows === 0) return null;
  return findCatalogOrder(code);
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
  const [rows] = await (await getPool()).query<ContactMessageRow[]>(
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

export async function listFinanceTransactions(limit = 500): Promise<FinanceLedger> {
  const pool = await getPool();
  const [rows] = await pool.query<FinanceTransactionRow[]>(
    `SELECT id, type, amount, description, attachment, created_at AS createdAt
     FROM finance_transactions ORDER BY created_at DESC, id DESC LIMIT ?`,
    [limit],
  );
  const [totals] = await pool.query<RowDataPacket[]>(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS incomeTotal,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenseTotal
    FROM finance_transactions
  `);
  return {
    transactions: rows.map((row) => ({
      id: Number(row.id),
      type: row.type,
      amount: Number(row.amount),
      description: row.description,
      attachment: row.attachment,
      createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
    })),
    incomeTotal: String(totals[0].incomeTotal),
    expenseTotal: String(totals[0].expenseTotal),
  };
}

export async function createFinanceTransaction(
  input: Pick<FinanceTransaction, "type" | "amount" | "description" | "attachment">,
): Promise<FinanceTransaction> {
  const createdAt = new Date();
  const [result] = await (await getPool()).execute<ResultSetHeader>(
    `INSERT INTO finance_transactions (type, amount, description, attachment, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.type,
      input.amount,
      input.description,
      input.attachment,
      createdAt.toISOString().slice(0, 23).replace("T", " "),
    ],
  );
  return { ...input, id: Number(result.insertId), createdAt: createdAt.toISOString() };
}

export async function updateFinanceTransaction(
  id: number,
  input: {
    type?: FinanceTransaction["type"];
    amount: number;
    description: string;
    attachment?: string | null;
  },
): Promise<FinanceTransaction | null> {
  const pool = await getPool();
  const [rows] = await pool.execute<FinanceTransactionRow[]>(
    "SELECT id, type, amount, description, attachment, created_at AS createdAt FROM finance_transactions WHERE id = ? LIMIT 1",
    [id],
  );
  if (!rows.length) return null;
  const existing = rows[0];

  const type = input.type ?? existing.type;
  const amount = input.amount;
  const description = input.description;
  const attachment = input.attachment !== undefined ? input.attachment : existing.attachment;

  await pool.execute<ResultSetHeader>(
    "UPDATE finance_transactions SET type = ?, amount = ?, description = ?, attachment = ? WHERE id = ?",
    [type, amount, description, attachment, id],
  );

  return {
    id,
    type,
    amount,
    description,
    attachment,
    createdAt: typeof existing.createdAt === "string" ? existing.createdAt : new Date(existing.createdAt).toISOString(),
  };
}

export async function hasFinanceAttachment(filename: string) {
  const [rows] = await (await getPool()).execute<RowDataPacket[]>(
    "SELECT id FROM finance_transactions WHERE attachment = ? LIMIT 1",
    [filename],
  );
  return rows.length > 0;
}

export async function changeBookingStatus(
  code: string,
  status: Booking["status"],
  cancellationReason?: string,
) {
  const pool = await getPool();
  if (cancellationReason !== undefined) {
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE bookings SET status = ?, cancellation_reason = ? WHERE code = ?",
      [status, cancellationReason.slice(0, 500), code],
    );
    if (result.affectedRows > 0) return true;
  } else {
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE bookings SET status = ? WHERE code = ?",
      [status, code],
    );
    if (result.affectedRows > 0) return true;
  }
  const [rows] = await pool.execute<RowDataPacket[]>("SELECT code FROM bookings WHERE code = ?", [code]);
  return rows.length > 0;
}

export async function getDashboardSummary() {
  const pool = await getPool();
  const [totals] = await pool.query<RowDataPacket[]>(`
    SELECT COUNT(*) AS bookings,
      SUM(CASE WHEN status != 'Selesai' AND status != 'Dibatalkan' THEN 1 ELSE 0 END) AS openBookings,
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
  const [rows] = await (await getPool()).query<RowDataPacket[]>(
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

export { formatWhatsAppPhone } from "./utils";

export async function getAppSetting(key: string): Promise<string | null> {
  try {
    const pool = await getPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT setting_value FROM app_settings WHERE setting_key = ? LIMIT 1",
      [key],
    );
    if (!rows.length) return null;
    return (rows[0].setting_value as string) ?? null;
  } catch {
    return null;
  }
}

export async function setAppSetting(key: string, value: string): Promise<void> {
  const pool = await getPool();
  await pool.execute(
    `INSERT INTO app_settings (setting_key, setting_value)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, value],
  );
}

export async function getAdminNotificationPhone(): Promise<string> {
  await checkAndResetShiftWhatsApp();
  const saved = await getAppSetting("admin_whatsapp_phone");
  if (saved && saved.trim()) {
    return saved.trim();
  }
  return (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP_NUMBER || "6285899022094").trim();
}

export async function getShiftWhatsAppPhone(): Promise<string> {
  await checkAndResetShiftWhatsApp();
  const saved = await getAppSetting("admin_whatsapp_phone");
  return (saved || "").trim();
}

export type AdminRole = "superadmin" | "admin_tefa";
export type AdminStatus = "active" | "blocked";

export type AdminPasswordMode = "default" | "random";

export interface AdminPasswordRotationState {
  mode: AdminPasswordMode;
  cycleStart: string;
  passwordPlain: string;
  passwordHash: string;
  nextCycleStart: string;
}

export interface AdminUserRecord {
  id: number;
  username: string;
  passwordHash: string;
  passwordPlain: string;
  passwordRotation?: AdminPasswordRotationState;
  role: AdminRole;
  className: string;
  status: AdminStatus;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export type AdminUserPublic = Omit<AdminUserRecord, "passwordHash">;

export interface TableStorageMetric {
  tableName: string;
  tableRows: number;
  rowCount: number;
  dataBytes: number;
  indexBytes: number;
  totalBytes: number;
  totalSizeMb: number;
  dataSizeMb: number;
  indexSizeMb: number;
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

export async function ensureEssentialColumns(pool: Pool): Promise<void> {
  const alters = [
    "ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS password_plain VARCHAR(255) NOT NULL DEFAULT '' AFTER password_hash",
    `CREATE TABLE IF NOT EXISTS admin_password_rotations (
      admin_user_id INT UNSIGNED NOT NULL,
      mode ENUM('default', 'random') NOT NULL DEFAULT 'default',
      cycle_start CHAR(10) NOT NULL,
      password_plain VARCHAR(255) NOT NULL DEFAULT '',
      password_hash VARCHAR(255) NOT NULL,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (admin_user_id)
    )`,
    "ALTER TABLE karya ADD COLUMN IF NOT EXISTS creator_name VARCHAR(120) NOT NULL DEFAULT '' AFTER category",
    "ALTER TABLE karya ADD COLUMN IF NOT EXISTS creator_team VARCHAR(120) NOT NULL DEFAULT '' AFTER creator_name",
    "ALTER TABLE karya ADD COLUMN IF NOT EXISTS creator_class VARCHAR(60) NOT NULL DEFAULT '' AFTER creator_team",
    "ALTER TABLE karya ADD COLUMN IF NOT EXISTS creator_unit VARCHAR(100) NOT NULL DEFAULT '' AFTER creator_class",
    "ALTER TABLE karya ADD COLUMN IF NOT EXISTS creator_batch VARCHAR(40) NOT NULL DEFAULT '' AFTER creator_unit",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(25) NOT NULL DEFAULT '' AFTER major",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS print_description VARCHAR(1500) NOT NULL DEFAULT '' AFTER whatsapp",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS color_mode VARCHAR(50) NOT NULL DEFAULT 'Berwarna' AFTER print_total_price",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(500) NOT NULL DEFAULT '' AFTER color_mode",
    "ALTER TABLE bookings MODIFY COLUMN status ENUM('Menunggu', 'Dikonfirmasi', 'Siap diambil', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Menunggu'",
    "ALTER TABLE catalog_orders ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45) NOT NULL DEFAULT 'unknown' AFTER note",
    "ALTER TABLE catalog_orders ADD COLUMN IF NOT EXISTS user_agent VARCHAR(512) NOT NULL DEFAULT '' AFTER ip_address",
    "ALTER TABLE booking_ratings ADD COLUMN IF NOT EXISTS customer_name VARCHAR(120) NULL AFTER booking_code",
    "ALTER TABLE booking_ratings ADD COLUMN IF NOT EXISTS is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER review",
  ];
  for (const sql of alters) {
    try {
      await pool.query(sql);
    } catch {
      // Ignore jika kolom sudah ada atau sintaks ALTER berbeda
    }
  }
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_settings (
        setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
        setting_value TEXT NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS booking_ratings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_code VARCHAR(64) NOT NULL,
        token VARCHAR(64) NOT NULL UNIQUE,
        rating TINYINT UNSIGNED NULL,
        review TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NOT NULL,
        rated_at TIMESTAMP NULL,
        INDEX idx_booking_code (booking_code),
        INDEX idx_token (token)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tefa_officers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        class_unit VARCHAR(100) DEFAULT '',
        phone VARCHAR(25) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tefa_attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        officer_name VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        status ENUM('hadir', 'izin', 'sakit', 'alfa') NOT NULL DEFAULT 'hadir',
        notes VARCHAR(255) DEFAULT '',
        recorded_by VARCHAR(100) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_officer_date (officer_name, date),
        INDEX idx_date (date),
        INDEX idx_officer (officer_name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tefa_income_periods (
        id INT AUTO_INCREMENT PRIMARY KEY,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        net_balance BIGINT NOT NULL DEFAULT 0,
        total_capital BIGINT NOT NULL DEFAULT 0,
        total_distributed BIGINT NOT NULL DEFAULT 0,
        notes VARCHAR(255) DEFAULT '',
        recorded_by VARCHAR(100) DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_period_range (period_start, period_end),
        INDEX idx_period_dates (period_start, period_end)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tefa_income_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        period_id INT NOT NULL,
        officer_name VARCHAR(100) NOT NULL,
        days_present INT NOT NULL DEFAULT 0,
        total_days INT NOT NULL DEFAULT 3,
        performance_percent DECIMAL(5,2) NOT NULL DEFAULT 100.00,
        capital_amount BIGINT NOT NULL DEFAULT 0,
        weighted_score DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
        profit_share BIGINT NOT NULL DEFAULT 0,
        total_income BIGINT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_period_officer (period_id, officer_name),
        INDEX idx_period_id (period_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch {
    // Ignore jika sudah ada
  }
}

let isPasswordPlainEnsured = false;

export async function ensurePasswordPlainColumn(pool: Pool): Promise<void> {
  if (isPasswordPlainEnsured) return;
  await ensureEssentialColumns(pool);
  isPasswordPlainEnsured = true;
}

function hashAdminPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
  return `pbkdf2:sha512:100000:${salt}:${hash}`;
}

async function ensureAdminPasswordRotationsTable(pool: Pool): Promise<void> {
  await pool.execute(
    `CREATE TABLE IF NOT EXISTS admin_password_rotations (
      admin_user_id INT UNSIGNED NOT NULL,
      mode ENUM('default', 'random') NOT NULL DEFAULT 'default',
      cycle_start CHAR(10) NOT NULL,
      password_plain VARCHAR(255) NOT NULL DEFAULT '',
      password_hash VARCHAR(255) NOT NULL,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (admin_user_id)
    )`
  );
}

export async function syncAdminPasswordRotation(
  adminUserId: number,
  requestedMode?: AdminPasswordMode,
  forceRandom = false,
): Promise<AdminPasswordRotationState> {
  const pool = await getPool();
  await ensureAdminPasswordRotationsTable(pool);
  const jakartaToday = getJakartaNowParts().dateStr;
  const [todayCycleStart, todayCycleEnd] = getThreeDayCycleWindowForDate(jakartaToday);
  const nextCycleStart = addDaysYmd(todayCycleEnd, 1);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT mode, cycle_start AS cycleStart, password_plain AS passwordPlain, password_hash AS passwordHash
     FROM admin_password_rotations WHERE admin_user_id = ? LIMIT 1`,
    [adminUserId]
  );

  const existing = rows[0] ? {
    mode: rows[0].mode === "random" ? "random" as const : "default" as const,
    cycleStart: String(rows[0].cycleStart || ""),
    passwordPlain: String(rows[0].passwordPlain || ""),
    passwordHash: String(rows[0].passwordHash || ""),
  } : null;

  const [adminRows] = await pool.execute<RowDataPacket[]>(
    `SELECT password_plain AS passwordPlain, password_hash AS passwordHash FROM admin_users WHERE id = ? LIMIT 1`,
    [adminUserId]
  );
  const adminPasswordPlain = String(adminRows[0]?.passwordPlain || "");
  const adminPasswordHash = String(adminRows[0]?.passwordHash || "");

  let mode: AdminPasswordMode = requestedMode ?? existing?.mode ?? "default";
  let passwordPlain: string;

  if (mode === "default") {
    passwordPlain = DEFAULT_ADMIN_PASSWORD;
  } else if (requestedMode === "random" || forceRandom || !existing || existing.cycleStart !== todayCycleStart) {
    passwordPlain = generateRandomAdminPassword();
  } else {
    passwordPlain = String(rows[0].passwordPlain || generateRandomAdminPassword());
  }

  let passwordHash = existing && existing.mode === mode && existing.passwordPlain === passwordPlain && existing.passwordHash
    ? existing.passwordHash
    : hashAdminPassword(passwordPlain);

  let needsUpdate = !existing || existing.mode !== mode || existing.cycleStart !== todayCycleStart || requestedMode === "random" || forceRandom || requestedMode === "default";

  if (!requestedMode && existing && adminPasswordPlain && existing.passwordPlain !== adminPasswordPlain) {
    passwordPlain = adminPasswordPlain;
    passwordHash = adminPasswordHash;
    needsUpdate = true;
  }

  if (needsUpdate) {
    await pool.execute(
      `INSERT INTO admin_password_rotations
       (admin_user_id, mode, cycle_start, password_plain, password_hash)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       mode = VALUES(mode), cycle_start = VALUES(cycle_start),
       password_plain = VALUES(password_plain), password_hash = VALUES(password_hash)`,
      [adminUserId, mode, todayCycleStart, passwordPlain, passwordHash]
    );
    await pool.execute(
      `UPDATE admin_users SET password_hash = ?, password_plain = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
      [passwordHash, passwordPlain, adminUserId]
    );
  }

  return {
    mode,
    cycleStart: todayCycleStart,
    passwordPlain,
    passwordHash,
    nextCycleStart,
  };
}

export async function setAdminPasswordMode(adminUserId: number, mode: AdminPasswordMode): Promise<AdminPasswordRotationState> {
  return syncAdminPasswordRotation(adminUserId, mode, mode === "random");
}

function parsePermissionsJson(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === "string");
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === "string");
    } catch {
      return [];
    }
  }
  return [];
}

export async function getAdminUserByUsername(username: string): Promise<AdminUserRecord | null> {
  const pool = await getPool();
  await ensurePasswordPlainColumn(pool);
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, username, password_hash AS passwordHash,
              COALESCE(password_plain, '') AS passwordPlain,
              role, class_name AS className,
              status, permissions, created_at AS createdAt, updated_at AS updatedAt
       FROM admin_users WHERE username = ? LIMIT 1`,
      [username.trim()],
    );
    if (!rows.length) return null;
    const row = rows[0];
    const passwordRotation = await syncAdminPasswordRotation(Number(row.id));
    const latestRow = await getAdminUserById(Number(row.id));
    return {
      id: Number(row.id),
      username: String(row.username),
      passwordHash: latestRow?.passwordHash || String(row.passwordHash),
      passwordPlain: passwordRotation.passwordPlain,
      passwordRotation,
      role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
      className: String(row.className || ""),
      status: row.status === "blocked" ? "blocked" : "active",
      permissions: parsePermissionsJson(row.permissions),
      createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
      updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
    };
  } catch (err: any) {
    if (err?.code === "ER_BAD_FIELD_ERROR" || String(err?.message).includes("password_plain")) {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, username, password_hash AS passwordHash,
                role, class_name AS className,
                status, permissions, created_at AS createdAt, updated_at AS updatedAt
         FROM admin_users WHERE username = ? LIMIT 1`,
        [username.trim()],
      );
      if (!rows.length) return null;
      const row = rows[0];
      return {
        id: Number(row.id),
        username: String(row.username),
        passwordHash: String(row.passwordHash),
        passwordPlain: "",
        role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
        className: String(row.className || ""),
        status: row.status === "blocked" ? "blocked" : "active",
        permissions: parsePermissionsJson(row.permissions),
        createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
        updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
      };
    }
    throw err;
  }
}

export async function getAdminUserById(id: number): Promise<AdminUserRecord | null> {
  const pool = await getPool();
  await ensurePasswordPlainColumn(pool);
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, username, password_hash AS passwordHash,
              COALESCE(password_plain, '') AS passwordPlain,
              role, class_name AS className,
              status, permissions, created_at AS createdAt, updated_at AS updatedAt
       FROM admin_users WHERE id = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) return null;
    const row = rows[0];
    const passwordRotation = await syncAdminPasswordRotation(Number(row.id));
    return {
      id: Number(row.id),
      username: String(row.username),
      passwordHash: passwordRotation.passwordHash,
      passwordPlain: passwordRotation.passwordPlain,
      passwordRotation,
      role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
      className: String(row.className || ""),
      status: row.status === "blocked" ? "blocked" : "active",
      permissions: parsePermissionsJson(row.permissions),
      createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
      updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
    };
  } catch (err: any) {
    if (err?.code === "ER_BAD_FIELD_ERROR" || String(err?.message).includes("password_plain")) {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, username, password_hash AS passwordHash,
                role, class_name AS className,
                status, permissions, created_at AS createdAt, updated_at AS updatedAt
         FROM admin_users WHERE id = ? LIMIT 1`,
        [id],
      );
      if (!rows.length) return null;
      const row = rows[0];
      return {
        id: Number(row.id),
        username: String(row.username),
        passwordHash: String(row.passwordHash),
        passwordPlain: "",
        role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
        className: String(row.className || ""),
        status: row.status === "blocked" ? "blocked" : "active",
        permissions: parsePermissionsJson(row.permissions),
        createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
        updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
      };
    }
    throw err;
  }
}

export async function listAdminUsers(): Promise<AdminUserPublic[]> {
  const pool = await getPool();
  await ensurePasswordPlainColumn(pool);
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, username,
              COALESCE(password_plain, '') AS passwordPlain,
              role, class_name AS className, status, permissions,
              created_at AS createdAt, updated_at AS updatedAt
       FROM admin_users ORDER BY role DESC, created_at ASC`,
    );
    return await Promise.all(rows.map(async (row) => {
      const passwordRotation = await syncAdminPasswordRotation(Number(row.id));
      return {
      id: Number(row.id),
      username: String(row.username),
      passwordPlain: passwordRotation.passwordPlain,
      role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
      className: String(row.className || ""),
      status: row.status === "blocked" ? "blocked" : "active",
      permissions: parsePermissionsJson(row.permissions),
      passwordRotation,
      createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
      updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
      };
    }));
  } catch (err: any) {
    if (err?.code === "ER_BAD_FIELD_ERROR" || String(err?.message).includes("password_plain")) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT id, username,
                role, class_name AS className, status, permissions,
                created_at AS createdAt, updated_at AS updatedAt
         FROM admin_users ORDER BY role DESC, created_at ASC`,
      );
      return rows.map((row) => ({
        id: Number(row.id),
        username: String(row.username),
        passwordPlain: "",
        role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
        className: String(row.className || ""),
        status: row.status === "blocked" ? "blocked" : "active",
        permissions: parsePermissionsJson(row.permissions),
        createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
        updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
      }));
    }
    throw err;
  }
}

export async function createAdminUser(input: {
  username: string;
  passwordHash: string;
  passwordPlain?: string;
  role: AdminRole;
  className: string;
  permissions: string[];
  status?: AdminStatus;
}): Promise<AdminUserPublic> {
  const pool = await getPool();
  const initialStatus: AdminStatus = input.status === "blocked" ? "blocked" : "active";
  const passwordPlain = input.passwordPlain ?? "";
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO admin_users (username, password_hash, password_plain, role, class_name, status, permissions)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.username.trim(),
      input.passwordHash,
      passwordPlain,
      input.role,
      input.className.trim(),
      initialStatus,
      JSON.stringify(input.permissions),
    ],
  );
  return {
    id: result.insertId,
    username: input.username.trim(),
    role: input.role,
    className: input.className.trim(),
    status: initialStatus,
    permissions: input.permissions,
    passwordPlain,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateAdminUser(
  id: number,
  input: {
    username?: string;
    className?: string;
    status?: AdminStatus;
    permissions?: string[];
    passwordHash?: string;
    passwordPlain?: string;
  },
): Promise<AdminUserPublic | null> {
  const pool = await getPool();
  const updates: string[] = [];
  const params: (string | number | null)[] = [];

  if (typeof input.username === "string" && input.username.trim()) {
    updates.push("username = ?");
    params.push(input.username.trim().toLowerCase());
  }
  if (typeof input.className === "string") {
    updates.push("class_name = ?");
    params.push(input.className.trim());
  }
  if (input.status === "active" || input.status === "blocked") {
    updates.push("status = ?");
    params.push(input.status);
  }
  if (Array.isArray(input.permissions)) {
    updates.push("permissions = ?");
    params.push(JSON.stringify(input.permissions));
  }
  if (input.passwordHash) {
    updates.push("password_hash = ?");
    params.push(input.passwordHash);
  }
  if (typeof input.passwordPlain === "string") {
    updates.push("password_plain = ?");
    params.push(input.passwordPlain);
  }

  if (!updates.length) {
    return getAdminUserById(id);
  }

  params.push(id);
  await pool.execute(
    `UPDATE admin_users SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
    params,
  );

  return getAdminUserById(id);
}

export async function deleteAdminUser(id: number): Promise<boolean> {
  const pool = await getPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "DELETE FROM admin_users WHERE id = ? AND role != 'superadmin'",
    [id],
  );
  return result.affectedRows > 0;
}

export async function upsertSuperadminUser(username: string, passwordHash: string, passwordPlain: string = ""): Promise<void> {
  const pool = await getPool();
  await ensurePasswordPlainColumn(pool);
  const existing = await getAdminUserByUsername(username);
  if (existing) {
    try {
      await pool.execute(
        "UPDATE admin_users SET password_hash = ?, password_plain = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?",
        [passwordHash, passwordPlain, existing.id],
      );
    } catch {
      await pool.execute(
        "UPDATE admin_users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?",
        [passwordHash, existing.id],
      );
    }
  } else {
    try {
      await pool.execute(
        `INSERT INTO admin_users (username, password_hash, password_plain, role, class_name, status, permissions)
         VALUES (?, ?, ?, 'superadmin', '', 'active', '["all"]')`,
        [username.trim(), passwordHash, passwordPlain],
      );
    } catch {
      await pool.execute(
        `INSERT INTO admin_users (username, password_hash, role, class_name, status, permissions)
         VALUES (?, ?, 'superadmin', '', 'active', '["all"]')`,
        [username.trim(), passwordHash],
      );
    }
  }
}

export async function getDatabaseStorageStats(): Promise<DatabaseStorageStats> {
  const pool = await getPool();
  const dbName = process.env.TIDB_DATABASE || "untuk_dunia";
  const host = process.env.TIDB_HOST || "localhost";
  const port = Number(process.env.TIDB_PORT) || 4000;
  const tls = process.env.MYSQL_TLS !== "false";

  let serverVersion = "Unknown";
  let dbComment = "";
  try {
    const [versionRows] = await pool.query<RowDataPacket[]>("SELECT VERSION() AS version");
    if (versionRows.length && versionRows[0].version) {
      serverVersion = String(versionRows[0].version);
    }
  } catch {
    // ignore
  }

  try {
    const [commentRows] = await pool.query<RowDataPacket[]>("SELECT @@version_comment AS comment");
    if (commentRows.length && commentRows[0].comment) {
      dbComment = String(commentRows[0].comment);
    }
  } catch {
    // ignore
  }

  const combined = `${serverVersion} ${dbComment}`.toLowerCase();
  let dbType = "MySQL";
  if (combined.includes("mariadb")) {
    dbType = "MariaDB";
  } else if (combined.includes("postgres")) {
    dbType = "PostgreSQL";
  } else if (combined.includes("mysql") || combined.includes("tidb")) {
    dbType = "MySQL";
  } else {
    dbType = "SQL Database (MySQL Compatible)";
  }

  let tableRows: RowDataPacket[] = [];
  try {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT
        TABLE_NAME AS tableName,
        COALESCE(TABLE_ROWS, 0) AS tableRows,
        COALESCE(DATA_LENGTH, 0) AS dataBytes,
        COALESCE(INDEX_LENGTH, 0) AS indexBytes,
        COALESCE(DATA_LENGTH + INDEX_LENGTH, 0) AS totalBytes,
        COALESCE(ENGINE, 'InnoDB') AS engine,
        UPDATE_TIME AS updateTime
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
      ORDER BY (DATA_LENGTH + INDEX_LENGTH) DESC, TABLE_NAME ASC
    `);
    tableRows = rows;
  } catch (err) {
    console.warn("Gagal membaca information_schema.TABLES:", err);
  }

  let totalDataBytes = 0;
  let totalIndexBytes = 0;
  let totalBytes = 0;

  const tables: TableStorageMetric[] = tableRows.map((row) => {
    const dataBytes = Number(row.dataBytes) || 0;
    const indexBytes = Number(row.indexBytes) || 0;
    const itemTotal = Number(row.totalBytes) || dataBytes + indexBytes;
    totalDataBytes += dataBytes;
    totalIndexBytes += indexBytes;
    totalBytes += itemTotal;

    const rowCount = Number(row.tableRows) || 0;

    return {
      tableName: String(row.tableName),
      tableRows: rowCount,
      rowCount,
      dataBytes,
      indexBytes,
      totalBytes: itemTotal,
      dataSizeMb: Number((dataBytes / (1024 * 1024)).toFixed(3)),
      indexSizeMb: Number((indexBytes / (1024 * 1024)).toFixed(3)),
      totalSizeMb: Number((itemTotal / (1024 * 1024)).toFixed(3)),
      engine: String(row.engine || "InnoDB"),
      updateTime: row.updateTime ? new Date(row.updateTime).toISOString() : null,
    };
  });

  const totalSizeMb = Number((totalBytes / (1024 * 1024)).toFixed(2));
  const dataSizeMb = Number((totalDataBytes / (1024 * 1024)).toFixed(2));
  const indexSizeMb = Number((totalIndexBytes / (1024 * 1024)).toFixed(2));

  return {
    databaseName: dbName,
    host,
    port,
    tls,
    serverVersion,
    version: serverVersion,
    dbType,
    dbComment,
    totalDataBytes,
    totalIndexBytes,
    totalBytes,
    totalSizeMb,
    dataSizeMb,
    indexSizeMb,
    freeSpaceMb: 0,
    tables,
  };
}

export function validateAdminQuerySafety(queryStr: string): void {
  // Bersihkan komentar SQL (-- ..., /* ... */, # ...) untuk mencegah bypass komentar
  const clean = queryStr
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--.*$/gm, " ")
    .replace(/#.*$/gm, " ")
    .trim();

  if (/\bDROP\s+(DATABASE|SCHEMA)\b/i.test(clean)) {
    throw new Error(
      "Operasi 'DROP DATABASE / SCHEMA' diblokir dari antarmuka web demi keamanan. Tindakan ini hanya dapat dilakukan langsung melalui panel administrator hosting database."
    );
  }

  if (/\bDROP\s+(TEMPORARY\s+)?TABLE\b/i.test(clean)) {
    throw new Error(
      "Operasi 'DROP TABLE' diblokir dari antarmuka web demi keamanan struktur database. Penghapusan tabel hanya dapat dilakukan langsung melalui panel administrator hosting database."
    );
  }

  if (/\bTRUNCATE\s+(TABLE\s+)?/i.test(clean)) {
    throw new Error(
      "Operasi 'TRUNCATE TABLE' diblokir dari antarmuka web demi integritas relasi tabel. Gunakan 'DELETE FROM nama_tabel WHERE ...' atau lakukan melalui panel administrator hosting database."
    );
  }
}

export async function executeRawAdminQuery(queryStr: string): Promise<RawQueryResult> {
  const pool = await getPool();
  const trimmed = queryStr.trim();
  if (!trimmed) {
    throw new Error("Query SQL tidak boleh kosong.");
  }

  validateAdminQuerySafety(trimmed);

  const startTime = Date.now();
  const [result, fields] = await pool.query(trimmed);
  const durationMs = Date.now() - startTime;

  const firstWord = (trimmed.split(/\s+/)[0] || "").toUpperCase();
  let statementType: RawQueryResult["statementType"] = "OTHER";
  if (["SELECT", "SHOW", "DESCRIBE", "DESC", "EXPLAIN"].includes(firstWord)) {
    statementType = firstWord === "SHOW" ? "SHOW" : (firstWord === "DESCRIBE" || firstWord === "DESC") ? "DESCRIBE" : "SELECT";
  } else if (firstWord === "INSERT") {
    statementType = "INSERT";
  } else if (firstWord === "UPDATE") {
    statementType = "UPDATE";
  } else if (firstWord === "DELETE") {
    statementType = "DELETE";
  } else if (["ALTER", "CREATE", "DROP", "TRUNCATE"].includes(firstWord)) {
    statementType = "ALTER";
  }

  if (Array.isArray(result)) {
    const rows = result.map((r: any) => {
      if (typeof r === "object" && r !== null) {
        const rowObj: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(r)) {
          if (Buffer.isBuffer(v)) {
            rowObj[k] = v.toString("utf8");
          } else if (typeof v === "bigint") {
            rowObj[k] = v.toString();
          } else if (v instanceof Date) {
            rowObj[k] = v.toISOString();
          } else {
            rowObj[k] = v;
          }
        }
        return rowObj;
      }
      return { value: r };
    });

    let columns: string[] = [];
    if (fields && Array.isArray(fields)) {
      columns = fields.map((f: any) => f.name);
    } else if (rows.length > 0) {
      columns = Object.keys(rows[0]);
    }

    return {
      columns,
      rows,
      rowCount: rows.length,
      durationMs,
      statementType,
    };
  } else {
    const header = result as ResultSetHeader;
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      affectedRows: header.affectedRows ?? 0,
      insertId: header.insertId ? Number(header.insertId) : undefined,
      durationMs,
      statementType,
    };
  }
}

export async function wipeDatabaseData(options: { preserveAdminUsers?: boolean } = {}): Promise<{
  success: boolean;
  affectedTables: string[];
}> {
  const pool = await getPool();
  const preserveAdmins = options.preserveAdminUsers ?? true;

  const targetTables = [
    "booking_ratings",
    "bookings",
    "catalog_orders",
    "finance_transactions",
    "contact_messages",
    "admin_login_history",
    "karya_slug_redirects",
    "karya",
    "catalog",
  ];

  if (!preserveAdmins) {
    targetTables.push("admin_users");
  }

  const connection = await pool.getConnection();
  try {
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");
    const affected: string[] = [];

    for (const table of targetTables) {
      try {
        await connection.query(`TRUNCATE TABLE \`${table}\``);
        affected.push(table);
      } catch {
        // Fallback to DELETE FROM if TRUNCATE fails (e.g. TiDB restrictions on some views)
        await connection.query(`DELETE FROM \`${table}\``);
        affected.push(table);
      }
    }

    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    return { success: true, affectedTables: affected };
  } finally {
    connection.release();
  }
}

export interface BookingRating {
  id: number;
  bookingCode: string;
  token: string;
  rating: number | null;
  review: string | null;
  customerName?: string | null;
  isHidden?: boolean;
  createdAt: string;
  expiresAt: string;
  ratedAt: string | null;
}

export interface BookingRatingDetail extends BookingRating {
  serviceType?: string;
  problem?: string;
  printDescription?: string;
}

export async function getBookingRatingByCode(bookingCode: string): Promise<BookingRating | null> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, booking_code AS bookingCode, token, rating, review,
            customer_name AS customerName, is_hidden AS isHidden,
            created_at AS createdAt, UNIX_TIMESTAMP(expires_at) * 1000 AS expiresAtEpoch,
            rated_at AS ratedAt
     FROM booking_ratings
     WHERE booking_code = ?
     ORDER BY id DESC LIMIT 1`,
    [bookingCode.trim()]
  );
  if (!rows.length) return null;
  const row = rows[0];
  return {
    id: Number(row.id),
    bookingCode: String(row.bookingCode),
    token: String(row.token),
    rating: row.rating !== null ? Number(row.rating) : null,
    review: row.review !== null ? String(row.review) : null,
    customerName: row.customerName ? String(row.customerName) : null,
    isHidden: Boolean(row.isHidden),
    createdAt: new Date(row.createdAt).toISOString(),
    expiresAt: new Date(Number(row.expiresAtEpoch)).toISOString(),
    ratedAt: row.ratedAt ? new Date(row.ratedAt).toISOString() : null,
  };
}

export async function getBookingRatingByToken(token: string): Promise<BookingRatingDetail | null> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.booking_code AS bookingCode, r.token, r.rating, r.review,
            r.created_at AS createdAt, UNIX_TIMESTAMP(r.expires_at) * 1000 AS expiresAtEpoch,
            r.rated_at AS ratedAt,
            r.is_hidden AS isHidden,
            COALESCE(r.customer_name, b.name, o.name) AS customerName,
            COALESCE(b.service_type, 'catalog_order') AS serviceType,
            COALESCE(b.problem, o.item_name) AS problem,
            b.print_description AS printDescription
     FROM booking_ratings r
     LEFT JOIN bookings b ON b.code = r.booking_code
     LEFT JOIN catalog_orders o ON o.code = r.booking_code
     WHERE r.token = ?
     LIMIT 1`,
    [token.trim()]
  );
  if (!rows.length) return null;
  const row = rows[0];
  return {
    id: Number(row.id),
    bookingCode: String(row.bookingCode),
    token: String(row.token),
    rating: row.rating !== null ? Number(row.rating) : null,
    review: row.review !== null ? String(row.review) : null,
    customerName: row.customerName ? String(row.customerName) : undefined,
    isHidden: Boolean(row.isHidden),
    createdAt: new Date(row.createdAt).toISOString(),
    expiresAt: new Date(Number(row.expiresAtEpoch)).toISOString(),
    ratedAt: row.ratedAt ? new Date(row.ratedAt).toISOString() : null,
    serviceType: row.serviceType ? String(row.serviceType) : undefined,
    problem: row.problem ? String(row.problem) : undefined,
    printDescription: row.printDescription ? String(row.printDescription) : undefined,
  };
}

export async function createOrRenewRatingLink(bookingCode: string, forceRenew = false): Promise<{
  status: "active" | "completed" | "expired";
  token: string;
  expiresAt: string;
  rating?: number | null;
  review?: string | null;
  ratedAt?: string | null;
}> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const existing = await getBookingRatingByCode(bookingCode);

  // Jika sudah dinilai, tidak bisa di-renew dan tidak bisa dinilai ulang
  if (existing && existing.rating !== null) {
    return {
      status: "completed",
      token: existing.token,
      expiresAt: existing.expiresAt,
      rating: existing.rating,
      review: existing.review,
      ratedAt: existing.ratedAt,
    };
  }

  const now = Date.now();
  // Jika link masih aktif (belum 1 jam) dan tidak dipaksa renew
  if (existing && !forceRenew && !isRatingLinkExpired(existing.expiresAt, now)) {
    return {
      status: "active",
      token: existing.token,
      expiresAt: existing.expiresAt,
    };
  }

  // Buat token baru berlaku 1 jam dari sekarang
  const token = randomBytes(16).toString("hex");
  const expiresAtDate = new Date(now + RATING_LINK_DURATION_MS);

  if (existing) {
    await pool.execute(
      `UPDATE booking_ratings SET token = ?, expires_at = TIMESTAMPADD(MINUTE, 60, UTC_TIMESTAMP()), created_at = UTC_TIMESTAMP() WHERE id = ?`,
      [token, existing.id]
    );
  } else {
    await pool.execute(
      `INSERT INTO booking_ratings (booking_code, token, expires_at) VALUES (?, ?, TIMESTAMPADD(MINUTE, 60, UTC_TIMESTAMP()))`,
      [bookingCode.trim(), token]
    );
  }

  return {
    status: "active",
    token,
    expiresAt: expiresAtDate.toISOString(),
  };
}

export async function submitBookingRating(
  token: string,
  rating: number,
  review?: string,
  customerName?: string
): Promise<{
  success: boolean;
  message: string;
}> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Rating harus berupa nilai bintang 1 sampai 5.");
  }
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const detail = await getBookingRatingByToken(token);
  if (!detail) {
    throw new Error("Link rating tidak valid atau tidak ditemukan.");
  }
  if (detail.rating !== null) {
    throw new Error("Pengerjaan ini sudah pernah diberi penilaian.");
  }
  if (isRatingLinkExpired(detail.expiresAt)) {
    throw new Error("Link rating telah kadaluarsa (batas waktu 1 jam telah terlewati). Silakan hubungi admin.");
  }

  const finalName = (customerName || detail.customerName || "").trim().slice(0, 120);

  await pool.execute(
    `UPDATE booking_ratings SET rating = ?, review = ?, customer_name = ?, rated_at = CURRENT_TIMESTAMP WHERE token = ?`,
    [rating, (review || "").trim().slice(0, 1000), finalName || null, token.trim()]
  );

  return {
    success: true,
    message: "Terima kasih! Penilaian Anda berhasil disimpan.",
  };
}

export interface RatingStats {
  total: number;
  average: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export interface RatingListItem {
  id: number;
  bookingCode: string;
  customerName: string;
  rating: number;
  review: string | null;
  isHidden: boolean;
  ratedAt: string;
  serviceType?: string;
  problem?: string;
}

export async function getAdminRatings(params: {
  star?: number;
  isHidden?: boolean | "all";
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{
  items: RatingListItem[];
  total: number;
  stats: RatingStats;
}> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);

  // Ambil data statistik dari semua rating yang sudah dinilai
  const [statsRows] = await pool.execute<RowDataPacket[]>(
    `SELECT rating, COUNT(*) AS count
     FROM booking_ratings
     WHERE rating IS NOT NULL
     GROUP BY rating`
  );

  const distribution: { 1: number; 2: number; 3: number; 4: number; 5: number } = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let totalRatings = 0;
  let totalScore = 0;

  for (const row of statsRows) {
    const star = Number(row.rating);
    const count = Number(row.count);
    if (star >= 1 && star <= 5) {
      distribution[star as 1 | 2 | 3 | 4 | 5] = count;
      totalRatings += count;
      totalScore += star * count;
    }
  }

  const average = totalRatings > 0 ? Math.round((totalScore / totalRatings) * 10) / 10 : 0;

  // Filter query
  const conditions: string[] = ["r.rating IS NOT NULL"];
  const values: (string | number)[] = [];

  if (params.star && params.star >= 1 && params.star <= 5) {
    conditions.push("r.rating = ?");
    values.push(params.star);
  }

  if (params.isHidden !== "all" && typeof params.isHidden === "boolean") {
    conditions.push("r.is_hidden = ?");
    values.push(params.isHidden ? 1 : 0);
  }

  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      "(r.booking_code LIKE ? OR r.customer_name LIKE ? OR r.review LIKE ? OR b.name LIKE ? OR o.name LIKE ?)"
    );
    values.push(q, q, q, q, q);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM booking_ratings r
     LEFT JOIN bookings b ON b.code = r.booking_code
     LEFT JOIN catalog_orders o ON o.code = r.booking_code
     ${whereClause}`,
    values
  );
  const total = Number(countRows[0]?.total ?? 0);

  const limit = Math.min(Math.max(params.limit ?? 50, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.booking_code AS bookingCode, r.rating, r.review,
            r.is_hidden AS isHidden, r.rated_at AS ratedAt,
            COALESCE(r.customer_name, b.name, o.name, 'Pelanggan') AS customerName,
            COALESCE(b.service_type, 'catalog_order') AS serviceType,
            COALESCE(b.problem, o.item_name) AS problem
     FROM booking_ratings r
     LEFT JOIN bookings b ON b.code = r.booking_code
     LEFT JOIN catalog_orders o ON o.code = r.booking_code
     ${whereClause}
     ORDER BY r.rated_at DESC, r.id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    values
  );

  const items: RatingListItem[] = rows.map((row) => ({
    id: Number(row.id),
    bookingCode: String(row.bookingCode),
    customerName: String(row.customerName),
    rating: Number(row.rating),
    review: row.review ? String(row.review) : null,
    isHidden: Boolean(row.isHidden),
    ratedAt: row.ratedAt ? new Date(row.ratedAt).toISOString() : new Date().toISOString(),
    serviceType: row.serviceType ? String(row.serviceType) : undefined,
    problem: row.problem ? String(row.problem) : undefined,
  }));

  return {
    items,
    total,
    stats: {
      total: totalRatings,
      average,
      distribution,
    },
  };
}

export async function updateRatingModeration(
  id: number,
  data: {
    review?: string;
    customerName?: string;
    isHidden?: boolean;
    rating?: number;
  }
): Promise<{ success: boolean; message: string }> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);

  const updates: string[] = [];
  const values: (string | number)[] = [];

  if (typeof data.review === "string") {
    updates.push("review = ?");
    values.push(data.review.trim().slice(0, 1000));
  }

  if (typeof data.customerName === "string") {
    updates.push("customer_name = ?");
    values.push(data.customerName.trim().slice(0, 120));
  }

  if (typeof data.isHidden === "boolean") {
    updates.push("is_hidden = ?");
    values.push(data.isHidden ? 1 : 0);
  }

  if (Number.isInteger(data.rating) && (data.rating as number) >= 1 && (data.rating as number) <= 5) {
    updates.push("rating = ?");
    values.push(data.rating as number);
  }

  if (!updates.length) {
    return { success: true, message: "Tidak ada data yang diperbarui." };
  }

  values.push(id);
  await pool.execute(
    `UPDATE booking_ratings SET ${updates.join(", ")} WHERE id = ?`,
    values
  );

  return { success: true, message: "Ulasan rating berhasil diperbarui." };
}

export async function deleteRating(id: number): Promise<{ success: boolean; message: string }> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);

  await pool.execute(`DELETE FROM booking_ratings WHERE id = ?`, [id]);
  return { success: true, message: "Rating berhasil dihapus." };
}

export async function getPublicRatings(params?: {
  star?: number;
  limit?: number;
  offset?: number;
}): Promise<{
  items: RatingListItem[];
  total: number;
  stats: RatingStats;
}> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);

  // Hitung stats hanya untuk yang tidak disembunyikan (is_hidden = 0)
  const [statsRows] = await pool.execute<RowDataPacket[]>(
    `SELECT rating, COUNT(*) AS count
     FROM booking_ratings
     WHERE rating IS NOT NULL AND is_hidden = 0
     GROUP BY rating`
  );

  const distribution: { 1: number; 2: number; 3: number; 4: number; 5: number } = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let totalRatings = 0;
  let totalScore = 0;

  for (const row of statsRows) {
    const star = Number(row.rating);
    const count = Number(row.count);
    if (star >= 1 && star <= 5) {
      distribution[star as 1 | 2 | 3 | 4 | 5] = count;
      totalRatings += count;
      totalScore += star * count;
    }
  }

  const average = totalRatings > 0 ? Math.round((totalScore / totalRatings) * 10) / 10 : 0;

  const conditions: string[] = ["r.rating IS NOT NULL", "r.is_hidden = 0"];
  const values: (string | number)[] = [];

  if (params?.star && params.star >= 1 && params.star <= 5) {
    conditions.push("r.rating = ?");
    values.push(params.star);
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM booking_ratings r ${whereClause}`,
    values
  );
  const total = Number(countRows[0]?.total ?? 0);

  const limit = Math.min(Math.max(params?.limit ?? 30, 1), 60);
  const offset = Math.max(params?.offset ?? 0, 0);

  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.booking_code AS bookingCode, r.rating, r.review,
            r.is_hidden AS isHidden, r.rated_at AS ratedAt,
            COALESCE(r.customer_name, b.name, o.name, 'Pelanggan') AS customerName,
            COALESCE(b.service_type, 'catalog_order') AS serviceType,
            COALESCE(b.problem, o.item_name) AS problem
     FROM booking_ratings r
     LEFT JOIN bookings b ON b.code = r.booking_code
     LEFT JOIN catalog_orders o ON o.code = r.booking_code
     ${whereClause}
     ORDER BY r.rated_at DESC, r.id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    values
  );

  const items: RatingListItem[] = rows.map((row) => ({
    id: Number(row.id),
    bookingCode: String(row.bookingCode),
    customerName: String(row.customerName),
    rating: Number(row.rating),
    review: row.review ? String(row.review) : null,
    isHidden: Boolean(row.isHidden),
    ratedAt: row.ratedAt ? new Date(row.ratedAt).toISOString() : new Date().toISOString(),
    serviceType: row.serviceType ? String(row.serviceType) : undefined,
    problem: row.problem ? String(row.problem) : undefined,
  }));

  return {
    items,
    total,
    stats: {
      total: totalRatings,
      average,
      distribution,
    },
  };
}

export async function getLatestPublicRatings(limit = 3): Promise<RatingListItem[]> {
  const result = await getPublicRatings({ limit });
  return result.items;
}

export function getJakartaDateParts(d = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(d);
  const p: Record<string, string> = {};
  for (const part of parts) {
    p[part.type] = part.value;
  }
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    hour: parseInt(p.hour, 10),
    minute: parseInt(p.minute, 10),
    second: parseInt(p.second, 10),
    dateStr: `${p.year}-${p.month}-${p.day}`,
  };
}

export async function checkAndResetShiftWhatsApp(): Promise<boolean> {
  try {
    const pool = await getPool();
    await ensureEssentialColumns(pool);
    const jakarta = getJakartaDateParts();
    // Shift reset terjadi tepat pada pukul 14:00 WIB
    if (jakarta.hour >= 14) {
      const lastResetDate = await getAppSetting("last_shift_reset_date");
      if (lastResetDate !== jakarta.dateStr) {
        await setAppSetting("admin_whatsapp_phone", "");
        await setAppSetting("last_shift_reset_date", jakarta.dateStr);
        return true;
      }
    }
  } catch (err) {
    console.error("Gagal memeriksa reset shift whatsapp:", err);
  }
  return false;
}

export interface TefaOfficer {
  id: number;
  name: string;
  classUnit: string;
  phone: string;
  createdAt: string;
}

export type TefaAttendanceStatus = "hadir" | "izin" | "sakit" | "alfa";

export interface TefaAttendanceRecord {
  id: number;
  officerName: string;
  date: string;
  status: TefaAttendanceStatus;
  notes: string;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
}

export async function getTefaOfficers(): Promise<TefaOfficer[]> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, name, class_unit as classUnit, phone, created_at as createdAt FROM tefa_officers ORDER BY name ASC`
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name || ""),
    classUnit: String(r.classUnit || ""),
    phone: String(r.phone || ""),
    createdAt: String(r.createdAt || ""),
  }));
}

export async function addTefaOfficer(name: string, classUnit = "", phone = ""): Promise<TefaOfficer> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error("Nama petugas tidak boleh kosong.");
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tefa_officers (name, class_unit, phone) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE class_unit = VALUES(class_unit), phone = VALUES(phone)`,
    [cleanName, classUnit.trim(), phone.trim()]
  );
  return {
    id: result.insertId || 0,
    name: cleanName,
    classUnit: classUnit.trim(),
    phone: phone.trim(),
    createdAt: new Date().toISOString(),
  };
}

export async function deleteTefaOfficer(id: number): Promise<void> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  await pool.execute(`DELETE FROM tefa_officers WHERE id = ?`, [id]);
}

export async function getTefaAttendance(startDate?: string, endDate?: string): Promise<TefaAttendanceRecord[]> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  let sql = `SELECT id, officer_name as officerName, DATE_FORMAT(date, '%Y-%m-%d') as date, status, notes, recorded_by as recordedBy, created_at as createdAt, updated_at as updatedAt FROM tefa_attendance`;
  const params: (string | number)[] = [];
  if (startDate && endDate) {
    sql += ` WHERE date >= ? AND date <= ?`;
    params.push(startDate, endDate);
  } else if (startDate) {
    sql += ` WHERE date >= ?`;
    params.push(startDate);
  }
  sql += ` ORDER BY date DESC, officer_name ASC`;
  const [rows] = await pool.execute<RowDataPacket[]>(sql, params);
  return rows.map((r) => ({
    id: Number(r.id),
    officerName: String(r.officerName || ""),
    date: String(r.date || ""),
    status: r.status as TefaAttendanceStatus,
    notes: String(r.notes || ""),
    recordedBy: String(r.recordedBy || ""),
    createdAt: String(r.createdAt || ""),
    updatedAt: String(r.updatedAt || ""),
  }));
}

export async function saveTefaAttendanceBatch(
  records: Array<{
    officerName: string;
    date: string;
    status: TefaAttendanceStatus;
    notes?: string;
    recordedBy?: string;
  }>
): Promise<void> {
  if (!records.length) return;
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  for (const rec of records) {
    if (!rec.officerName || !rec.date) continue;
    await pool.execute(
      `INSERT INTO tefa_attendance (officer_name, date, status, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         notes = VALUES(notes),
         recorded_by = VALUES(recorded_by),
         updated_at = CURRENT_TIMESTAMP`,
      [rec.officerName.trim(), rec.date, rec.status, (rec.notes || "").trim(), (rec.recordedBy || "").trim()]
    );
  }
}

export interface TefaCycleState {
  jakartaToday: string;
  jakartaHour: number;
  cycleStartDate: string;
  cycleEndDate: string;
  nextResetDate: string;
  resetHourWib: number;
  lastResetAt: string;
  wasAutoReset: boolean;
}

export async function checkAndResetTefaOfficers(): Promise<TefaCycleState> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const jakarta = getJakartaNowParts();

  let cycleStartDate: string = (await getAppSetting("tefa_cycle_start_date")) ?? "";
  let lastResetAt: string = (await getAppSetting("tefa_last_cycle_reset_at")) ?? "";
  let wasAutoReset = false;

  const [todayCycleStart, todayCycleEnd] = getThreeDayCycleWindowForDate(jakarta.dateStr);

  if (!isValidYmd(cycleStartDate)) {
    cycleStartDate = todayCycleStart;
    await setAppSetting("tefa_cycle_start_date", cycleStartDate);
  }

  const [storedCycleStart] = getThreeDayCycleWindowForDate(cycleStartDate);
  const nextResetDate = todayCycleStart;
  const shouldAutoReset =
    storedCycleStart !== todayCycleStart &&
    (jakarta.dateStr > todayCycleStart ||
      (jakarta.dateStr === todayCycleStart && jakarta.hour >= 14));

  if (shouldAutoReset) {
    await pool.execute(`DELETE FROM tefa_officers`);
    lastResetAt = new Date().toISOString();
    await setAppSetting("tefa_cycle_start_date", todayCycleStart);
    await setAppSetting("tefa_last_cycle_reset_at", lastResetAt);
    wasAutoReset = true;
  }

  return {
    jakartaToday: jakarta.dateStr,
    jakartaHour: jakarta.hour,
    cycleStartDate: todayCycleStart,
    cycleEndDate: todayCycleEnd,
    nextResetDate,
    resetHourWib: 14,
    lastResetAt,
    wasAutoReset,
  };
}

export async function resetTefaOfficersCycleNow(): Promise<TefaCycleState> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  const jakarta = getJakartaNowParts();
  const nowIso = new Date().toISOString();

  const [cycleStartDate, cycleEndDate] = getThreeDayCycleWindowForDate(jakarta.dateStr);

  await pool.execute(`DELETE FROM tefa_officers`);
  await setAppSetting("tefa_cycle_start_date", cycleStartDate);
  await setAppSetting("tefa_last_cycle_reset_at", nowIso);

  return {
    jakartaToday: jakarta.dateStr,
    jakartaHour: jakarta.hour,
    cycleStartDate,
    cycleEndDate,
    nextResetDate: addDaysYmd(cycleEndDate, 1),
    resetHourWib: 14,
    lastResetAt: nowIso,
    wasAutoReset: false,
  };
}

export interface TefaIncomeMemberRecord {
  id: number;
  periodId: number;
  officerName: string;
  daysPresent: number;
  totalDays: number;
  performancePercent: number;
  capitalAmount: number;
  weightedScore: number;
  profitShare: number;
  totalIncome: number;
}

export interface TefaIncomePeriodRecord {
  id: number;
  periodStart: string;
  periodEnd: string;
  netBalance: number;
  totalCapital: number;
  totalDistributed: number;
  notes: string;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  members: TefaIncomeMemberRecord[];
}

export async function getTefaIncomeRecords(
  startDate?: string,
  endDate?: string
): Promise<TefaIncomePeriodRecord[]> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);

  let sql = `SELECT id, DATE_FORMAT(period_start, '%Y-%m-%d') as periodStart, DATE_FORMAT(period_end, '%Y-%m-%d') as periodEnd, net_balance as netBalance, total_capital as totalCapital, total_distributed as totalDistributed, notes, recorded_by as recordedBy, created_at as createdAt, updated_at as updatedAt FROM tefa_income_periods`;
  const params: (string | number)[] = [];
  if (startDate && endDate) {
    sql += ` WHERE period_end >= ? AND period_start <= ?`;
    params.push(startDate, endDate);
  }
  sql += ` ORDER BY period_start DESC, id DESC`;

  const [periodRows] = await pool.execute<RowDataPacket[]>(sql, params);
  if (periodRows.length === 0) return [];

  const periodIds = periodRows.map((r) => Number(r.id));
  const placeholders = periodIds.map(() => "?").join(",");
  const [memberRows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, period_id as periodId, officer_name as officerName, days_present as daysPresent, total_days as totalDays, performance_percent as performancePercent, capital_amount as capitalAmount, weighted_score as weightedScore, profit_share as profitShare, total_income as totalIncome FROM tefa_income_members WHERE period_id IN (${placeholders}) ORDER BY total_income DESC, officer_name ASC`,
    periodIds
  );

  const membersByPeriod = new Map<number, TefaIncomeMemberRecord[]>();
  for (const row of memberRows) {
    const pid = Number(row.periodId);
    const list = membersByPeriod.get(pid) ?? [];
    list.push({
      id: Number(row.id),
      periodId: pid,
      officerName: String(row.officerName || ""),
      daysPresent: Number(row.daysPresent || 0),
      totalDays: Number(row.totalDays || 3),
      performancePercent: Number(row.performancePercent || 0),
      capitalAmount: Number(row.capitalAmount || 0),
      weightedScore: Number(row.weightedScore || 0),
      profitShare: Number(row.profitShare || 0),
      totalIncome: Number(row.totalIncome || 0),
    });
    membersByPeriod.set(pid, list);
  }

  return periodRows.map((r) => {
    const id = Number(r.id);
    return {
      id,
      periodStart: String(r.periodStart || ""),
      periodEnd: String(r.periodEnd || ""),
      netBalance: Number(r.netBalance || 0),
      totalCapital: Number(r.totalCapital || 0),
      totalDistributed: Number(r.totalDistributed || 0),
      notes: String(r.notes || ""),
      recordedBy: String(r.recordedBy || ""),
      createdAt: String(r.createdAt || ""),
      updatedAt: String(r.updatedAt || ""),
      members: membersByPeriod.get(id) ?? [],
    };
  });
}

export async function saveTefaIncomePeriod(input: {
  periodStart: string;
  periodEnd: string;
  netBalance: number;
  notes?: string;
  recordedBy?: string;
  members: IncomeMemberInput[];
}): Promise<TefaIncomePeriodRecord> {
  if (!isValidYmd(input.periodStart) || !isValidYmd(input.periodEnd) || input.periodStart > input.periodEnd) {
    throw new Error("Rentang tanggal periode income tidak valid.");
  }

  const cleanMembers = input.members.filter((m) => m.officerName.trim().length > 0);
  if (cleanMembers.length === 0) {
    throw new Error("Minimal harus ada 1 petugas untuk perhitungan income.");
  }

  const totalDays = Math.max(1, diffDaysYmd(input.periodStart, input.periodEnd) + 1);
  const calc = calculateIncomeDistribution(input.netBalance, totalDays, cleanMembers);

  const pool = await getPool();
  await ensureEssentialColumns(pool);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO tefa_income_periods (period_start, period_end, net_balance, total_capital, total_distributed, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         net_balance = VALUES(net_balance),
         total_capital = VALUES(total_capital),
         total_distributed = VALUES(total_distributed),
         notes = VALUES(notes),
         recorded_by = VALUES(recorded_by),
         updated_at = CURRENT_TIMESTAMP`,
      [
        input.periodStart,
        input.periodEnd,
        calc.netBalance,
        calc.totalCapital,
        calc.totalDistributed,
        (input.notes || "").trim(),
        (input.recordedBy || "").trim(),
      ]
    );

    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM tefa_income_periods WHERE period_start = ? AND period_end = ? LIMIT 1`,
      [input.periodStart, input.periodEnd]
    );
    const periodId = Number(rows[0]?.id || 0);
    if (!periodId) {
      throw new Error("Gagal mendapatkan ID periode income.");
    }

    await conn.execute(`DELETE FROM tefa_income_members WHERE period_id = ?`, [periodId]);

    for (const m of calc.members) {
      await conn.execute(
        `INSERT INTO tefa_income_members (period_id, officer_name, days_present, total_days, performance_percent, capital_amount, weighted_score, profit_share, total_income)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          periodId,
          m.officerName,
          m.daysPresent,
          m.totalDays,
          m.performancePercent,
          m.capitalAmount,
          m.weightedScore,
          m.profitShare,
          m.totalIncome,
        ]
      );
    }

    await conn.commit();
    const saved = await getTefaIncomeRecords(input.periodStart, input.periodEnd);
    const matched = saved.find((p) => p.id === periodId);
    if (!matched) {
      throw new Error("Data periode income gagal dimuat setelah disimpan.");
    }
    return matched;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteTefaIncomePeriod(id: number): Promise<void> {
  const pool = await getPool();
  await ensureEssentialColumns(pool);
  await pool.execute(`DELETE FROM tefa_income_members WHERE period_id = ?`, [id]);
  await pool.execute(`DELETE FROM tefa_income_periods WHERE id = ?`, [id]);
}
