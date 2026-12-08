import bcrypt from 'bcryptjs';
import { INITIAL_CITIES, INITIAL_PRODUCTS } from './data/seed.js';

let sqlModule = null;
let poolPromise = null;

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

export async function getPool() {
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
  const pool = await getPool();
  const req = pool.request();
  for (const [key, value] of Object.entries(params)) {
    req.input(key, value === undefined ? null : value);
  }
  return req.query(sqlText);
}

export async function seedDatabase() {
  const citiesCount = await query('SELECT COUNT(*) AS cnt FROM dbo.Cities');
  if (citiesCount.recordset[0].cnt === 0) {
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
  if (productsCount.recordset[0].cnt === 0) {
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
    volumeMl: row.VolumeMl,
    mrp: row.Mrp,
    price: row.Price,
    subscriptionPrice: row.SubscriptionPrice,
    jarDeposit: row.JarDeposit,
    isReturnableJar: Boolean(row.IsReturnableJar),
    subscribable: Boolean(row.Subscribable),
    bestseller: Boolean(row.Bestseller),
    badge: row.Badge,
    image: row.Image,
    tds: row.Tds,
    ph: row.Ph,
    minerals,
    description: row.Description,
    stockQty: row.StockQty,
    isActive: Boolean(row.IsActive),
  };
}

export function mapCityRow(row) {
  return {
    id: row.Id,
    name: row.Name,
    state: row.State,
    samplePincode: row.SamplePincode,
    hub: row.Hub,
    etaHours: row.EtaHours,
    prefix: row.Prefix,
    isActive: Boolean(row.IsActive),
  };
}
