import "server-only";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import type { Booking, BookingCustomerDetails, CatalogItem, CatalogOrder, CatalogOrderCustomerDetails, ContactMessage, FinanceLedger, FinanceTransaction, KaryaItem } from "@/lib/data";
import { generateUniqueKaryaSlug } from "@/lib/karya-slug";
import { createCatalogSlug } from "@/lib/catalog-slug";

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

export type AdminRole = "superadmin" | "admin_tefa";
export type AdminStatus = "active" | "blocked";

export interface AdminUserRecord {
  id: number;
  username: string;
  passwordHash: string;
  passwordPlain: string;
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
  ];
  for (const sql of alters) {
    try {
      await pool.query(sql);
    } catch {
      // Ignore jika kolom sudah ada atau sintaks ALTER berbeda
    }
  }
}

let isPasswordPlainEnsured = false;

export async function ensurePasswordPlainColumn(pool: Pool): Promise<void> {
  if (isPasswordPlainEnsured) return;
  await ensureEssentialColumns(pool);
  isPasswordPlainEnsured = true;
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
    return {
      id: Number(row.id),
      username: String(row.username),
      passwordHash: String(row.passwordHash),
      passwordPlain: String(row.passwordPlain || ""),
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
    return {
      id: Number(row.id),
      username: String(row.username),
      passwordHash: String(row.passwordHash),
      passwordPlain: String(row.passwordPlain || ""),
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
    return rows.map((row) => ({
      id: Number(row.id),
      username: String(row.username),
      passwordPlain: String(row.passwordPlain || ""),
      role: row.role === "superadmin" ? "superadmin" : "admin_tefa",
      className: String(row.className || ""),
      status: row.status === "blocked" ? "blocked" : "active",
      permissions: parsePermissionsJson(row.permissions),
      createdAt: new Date(`${String(row.createdAt).replace(" ", "T")}Z`).toISOString(),
      updatedAt: new Date(`${String(row.updatedAt).replace(" ", "T")}Z`).toISOString(),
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
