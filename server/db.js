import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_CITIES, INITIAL_PRODUCTS } from './data/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let sqlModule = null;
let poolPromise = null;
let pgPool = null;

export function isPostgresMode() {
  return Boolean(process.env.DATABASE_URL) || (process.env.DB_DRIVER || '').toLowerCase() === 'postgres';
}

export function getDbLabel() {
  return isPostgresMode() ? 'PostgreSQL (Cloud)' : 'SQL Server (OdRootsDB)';
}

async function getSqlModule() {
  if (sqlModule) return sqlModule;
  const driver = (process.env.DB_DRIVER || 'msnodesqlv8').toLowerCase();
  if (driver === 'msnodesqlv8') {
    const mod = await import('mssql/msnodesqlv8.js');
    sqlModule = mod.default;
  } else {
    const mod = await import('mssql');
    sqlModule = mod.default;
  }
  return sqlModule;
}

function wrapCaseInsensitiveRow(row) {
  if (!row || typeof row !== 'object') return row;
  return new Proxy(row, {
    get(target, prop) {
      if (typeof prop === 'string') {
        if (prop in target) return target[prop];
        const lower = prop.toLowerCase();
        if (lower in target) return target[lower];
      }
      return Reflect.get(target, prop);
    },
  });
}

function translateSqlForPostgres(sqlText, params = {}) {
  let pgSql = sqlText.replace(/SYSUTCDATETIME\(\)/gi, 'NOW()');

  // Move SQL Server "OUTPUT INSERTED.<cols>" (single or multi-line) to PostgreSQL trailing "RETURNING <cols>"
  const outputRegex = /\bOUTPUT\s+(INSERTED\.[\s\S]+?)(?=\s+(?:VALUES|WHERE)\b|$)/i;
  const outputMatch = pgSql.match(outputRegex);
  let returningClause = '';
  if (outputMatch) {
    const cleanedCols = outputMatch[1].replace(/\bINSERTED\./gi, '').replace(/\s+/g, ' ').trim();
    returningClause = ` RETURNING ${cleanedCols}`;
    pgSql = pgSql.replace(outputRegex, '');
  }
  if (returningClause) {
    pgSql = `${pgSql.trim()}${returningClause}`;
  }

  // Replace @Param placeholders outside single-quoted literals with $1, $2, ...
  const values = [];
  const paramIndex = new Map();
  let out = '';
  let inString = false;

  for (let i = 0; i < pgSql.length; i += 1) {
    const ch = pgSql[i];
    if (ch === "'") {
      out += ch;
      if (inString && pgSql[i + 1] === "'") {
        out += "'";
        i += 1;
      } else {
        inString = !inString;
      }
      continue;
    }

    if (!inString && ch === '@') {
      const rest = pgSql.slice(i + 1);
      const match = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
      if (match) {
        const name = match[1];
        if (!paramIndex.has(name)) {
          values.push(params[name] === undefined ? null : params[name]);
          paramIndex.set(name, values.length);
        }
        out += `$${paramIndex.get(name)}`;
        i += name.length;
        continue;
      }
    }

    out += ch;
  }

  return { text: out, values };
}

export async function getPool() {
  if (isPostgresMode()) {
    if (pgPool) return pgPool;
    const { default: pg } = await import('pg');
    const useSsl =
      process.env.PGSSL === 'false'
        ? false
        : process.env.DATABASE_URL?.includes('localhost') || process.env.DATABASE_URL?.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false };
    pgPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: useSsl,
    });
    return pgPool;
  }

  if (poolPromise) return poolPromise;

  const sql = await getSqlModule();
  const driver = (process.env.DB_DRIVER || 'msnodesqlv8').toLowerCase();

  const config =
    driver === 'msnodesqlv8'
      ? {
          connectionString:
            process.env.DB_CONNECTION_STRING ||
            'Driver={ODBC Driver 17 for SQL Server};Server=(localdb)\\OdRootsDB;Database=OdRootsDB;Trusted_Connection=yes;TrustServerCertificate=yes;',
        }
      : {
          server: process.env.DB_SERVER || 'localhost',
          port: Number(process.env.DB_PORT || 1433),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME || 'OdRootsDB',
          options: {
            encrypt: process.env.DB_ENCRYPT === 'true',
            trustServerCertificate: true,
          },
        };

  poolPromise = sql.connect(config);
  return poolPromise;
}

export async function query(sqlText, params = {}) {
  if (isPostgresMode()) {
    const pool = await getPool();
    const { text, values } = translateSqlForPostgres(sqlText, params);
    const res = await pool.query(text, values);
    return {
      recordset: res.rows.map(wrapCaseInsensitiveRow),
    };
  }

  const pool = await getPool();
  const req = pool.request();
  for (const [key, value] of Object.entries(params)) {
    req.input(key, value === undefined ? null : value);
  }
  return req.query(sqlText);
}

export async function seedDatabase() {
  if (isPostgresMode()) {
    const schemaPath = path.resolve(__dirname, '..', 'database', 'schema.postgres.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      const pool = await getPool();
      await pool.query(schemaSql);
    }
  } else {
    await query(`
      IF OBJECT_ID('dbo.PasswordResetTokens', 'U') IS NULL
      CREATE TABLE dbo.PasswordResetTokens (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(Id) ON DELETE CASCADE,
        Email NVARCHAR(160) NOT NULL,
        CodeHash NVARCHAR(255) NOT NULL,
        ExpiresAt DATETIME2 NOT NULL,
        UsedAt DATETIME2 NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
      );
    `);
  }

  const citiesCount = await query('SELECT COUNT(*) AS cnt FROM dbo.Cities');
  if (Number(citiesCount.recordset[0].cnt) === 0) {
    for (const c of INITIAL_CITIES) {
      await query(
        `INSERT INTO dbo.Cities (Name, State, SamplePincode, Hub, EtaHours, Prefix, IsActive)
         VALUES (@Name, @State, @SamplePincode, @Hub, @EtaHours, @Prefix, 1)`,
        {
          Name: c.name,
          State: c.state,
          SamplePincode: c.samplePincode,
          Hub: c.hub,
          EtaHours: c.etaHours,
          Prefix: c.prefix,
        }
      );
    }
  }

  const productsCount = await query('SELECT COUNT(*) AS cnt FROM dbo.Products');
  if (Number(productsCount.recordset[0].cnt) === 0) {
    for (const p of INITIAL_PRODUCTS) {
      await query(
        `INSERT INTO dbo.Products
         (Id, Slug, Name, Subtitle, Category, BrandLine, PackSize, VolumeMl, Mrp, Price,
          SubscriptionPrice, JarDeposit, IsReturnableJar, Subscribable, Bestseller, Badge,
          Image, Tds, Ph, MineralsJson, Description, StockQty, IsActive)
         VALUES
         (@Id, @Slug, @Name, @Subtitle, @Category, @BrandLine, @PackSize, @VolumeMl, @Mrp, @Price,
          @SubscriptionPrice, @JarDeposit, @IsReturnableJar, @Subscribable, @Bestseller, @Badge,
          @Image, @Tds, @Ph, @MineralsJson, @Description, 200, 1)`,
        {
          Id: p.id,
          Slug: p.slug,
          Name: p.name,
          Subtitle: p.subtitle,
          Category: p.category,
          BrandLine: p.brandLine,
          PackSize: p.packSize,
          VolumeMl: p.volumeMl,
          Mrp: p.mrp,
          Price: p.price,
          SubscriptionPrice: p.subscriptionPrice,
          JarDeposit: p.jarDeposit,
          IsReturnableJar: p.isReturnableJar ? 1 : 0,
          Subscribable: p.subscribable ? 1 : 0,
          Bestseller: p.bestseller ? 1 : 0,
          Badge: p.badge,
          Image: p.image,
          Tds: p.tds,
          Ph: p.ph,
          MineralsJson: JSON.stringify(p.minerals || []),
          Description: p.description,
        }
      );
    }
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@odroots.in').toLowerCase();
  const existingAdmin = await query('SELECT Id FROM dbo.Users WHERE Email = @Email', {
    Email: adminEmail,
  });
  if (existingAdmin.recordset.length === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'OdRoots@Admin2026';
    const hash = await bcrypt.hash(adminPassword, 10);
    await query(
      `INSERT INTO dbo.Users (FullName, Email, Phone, PasswordHash, Role, DefaultCity, DefaultPincode)
       VALUES ('Od Roots Admin', @Email, '18001207668', @PasswordHash, 'admin', 'Bhubaneswar', '751001')`,
      { Email: adminEmail, PasswordHash: hash }
    );
  }
}

export function mapProductRow(row) {
  let minerals = [];
  try {
    minerals = JSON.parse(row.MineralsJson || '[]');
  } catch {
    minerals = [];
  }
  return {
    id: row.Id,
    slug: row.Slug,
    name: row.Name,
    subtitle: row.Subtitle,
    category: row.Category,
    brandLine: row.BrandLine,
    packSize: row.PackSize,
    volumeMl: Number(row.VolumeMl),
    mrp: Number(row.Mrp),
    price: Number(row.Price),
    subscriptionPrice: Number(row.SubscriptionPrice),
    jarDeposit: Number(row.JarDeposit),
    isReturnableJar: Boolean(row.IsReturnableJar),
    subscribable: Boolean(row.Subscribable),
    bestseller: Boolean(row.Bestseller),
    badge: row.Badge,
    image: row.Image,
    tds: row.Tds,
    ph: row.Ph,
    minerals,
    description: row.Description,
    stockQty: Number(row.StockQty),
    isActive: Boolean(row.IsActive),
  };
}

export function mapCityRow(row) {
  return {
    id: Number(row.Id),
    name: row.Name,
    state: row.State,
    samplePincode: row.SamplePincode,
    hub: row.Hub,
    etaHours: row.EtaHours,
    prefix: row.Prefix,
    isActive: Boolean(row.IsActive),
  };
}
