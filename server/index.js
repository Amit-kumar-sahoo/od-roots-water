import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import {
  attachUser,
  clearAuthCookie,
  comparePassword,
  hashPassword,
  mapUserRow,
  requireAdmin,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from './auth.js';
import { JOURNAL_ARTICLES, PURIFICATION_STEPS } from './data/seed.js';
import { getDbLabel, getPool, mapCityRow, mapProductRow, query, seedDatabase } from './db.js';
import { streamOrderInvoicePdf } from './invoice.js';
import {
  sendBulkInquiryAlert,
  sendOrderConfirmationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
} from './mailer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 3001);

async function resolveServiceability(pincode, cityName) {
  const cleanPin = String(pincode || '').trim();
  if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
    return {
      serviceable: false,
      pincode: cleanPin,
      message: 'Please enter a valid 6-digit Indian pincode.',
    };
  }

  const citiesResult = await query('SELECT * FROM dbo.Cities WHERE IsActive = 1 ORDER BY Id ASC');
  const cities = citiesResult.recordset.map(mapCityRow);

  const matchedByPrefix = cleanPin
    ? cities.find((c) => cleanPin.startsWith(c.prefix))
    : undefined;
  const matchedByName = cityName
    ? cities.find((c) => c.name.toLowerCase() === String(cityName).trim().toLowerCase())
    : undefined;

  const city = matchedByPrefix || matchedByName || {
    name: cityName || 'Pan-India Express Zone',
    state: 'India',
    hub: 'Regional Authorized Od Roots Depot',
    etaHours: 'Within 24 hrs',
    samplePincode: cleanPin || '751001',
  };

  return {
    serviceable: true,
    pincode: cleanPin || city.samplePincode,
    city: city.name,
    state: city.state,
    hub: city.hub,
    eta: city.etaHours,
    freeDeliveryThreshold: 199,
    sundayDelivery: false,
    slots: [
      'Morning (7 AM – 10 AM)',
      'Mid-Day (11 AM – 2 PM)',
      'Evening (4 PM – 8 PM)',
    ],
    message: `Doorstep delivery available in ${city.name} (${cleanPin || city.samplePincode}) via ${city.hub}.`,
  };
}

function mapOrderRow(row, items = []) {
  return {
    id: row.Id,
    userId: row.UserId,
    customerName: row.CustomerName,
    phone: row.Phone,
    email: row.Email || '',
    city: row.City,
    pincode: row.Pincode,
    address: row.Address,
    deliverySlot: row.DeliverySlot,
    paymentMethod: row.PaymentMethod,
    paymentStatus: row.PaymentStatus,
    upiReference: row.UpiReference || '',
    orderStatus: row.OrderStatus,
    status: row.OrderStatus,
    hub: row.Hub,
    eta: row.Eta,
    emptyJarsReturned: row.EmptyJarsReturned,
    subtotal: row.Subtotal,
    depositTotal: row.DepositTotal,
    discount: row.Discount,
    deliveryFee: row.DeliveryFee,
    total: row.Total,
    createdAt: row.CreatedAt,
    items: items.map((i) => ({
      productId: i.ProductId,
      name: i.ProductName,
      packSize: i.PackSize,
      quantity: i.Quantity,
      isSubscription: Boolean(i.IsSubscription),
      unitPrice: i.UnitPrice,
      jarDeposit: i.JarDeposit,
    })),
  };
}

function mapSubscriptionRow(row) {
  let days = ['Mon', 'Wed', 'Fri'];
  try {
    days = JSON.parse(row.DeliveryDaysJson || '["Mon","Wed","Fri"]');
  } catch {
    days = ['Mon', 'Wed', 'Fri'];
  }
  return {
    id: row.Id,
    userId: row.UserId,
    productId: row.ProductId,
    productName: row.ProductName,
    quantity: row.Quantity,
    frequency: row.Frequency,
    durationMonths: row.DurationMonths,
    deliveryDays: days,
    slot: row.Slot,
    city: row.City,
    pincode: row.Pincode,
    address: row.Address,
    customerName: row.CustomerName,
    phone: row.Phone,
    unitPrice: row.UnitPrice,
    status: row.Status,
    nextDelivery: row.NextDelivery,
    createdAt: row.CreatedAt,
  };
}

function mapBulkRow(row) {
  return {
    id: row.Id,
    userId: row.UserId,
    inquiryType: row.InquiryType,
    companyName: row.CompanyName,
    contactName: row.ContactName,
    phone: row.Phone,
    email: row.Email || '',
    city: row.City,
    monthlyCases: row.MonthlyCases,
    bottleSize: row.BottleSize,
    customBranding: Boolean(row.CustomBranding),
    notes: row.Notes || '',
    status: row.Status,
    createdAt: row.CreatedAt,
  };
}

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(attachUser);

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1 AS ok');
    res.json({ ok: true, brand: 'Od Roots', db: getDbLabel(), timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ======================== AUTH ROUTES ========================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, email, phone, password, defaultCity, defaultPincode, defaultAddress } =
      req.body || {};
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ error: 'Full name, email, phone, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await query('SELECT Id FROM dbo.Users WHERE Email = @Email', {
      Email: cleanEmail,
    });
    if (existing.recordset.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await hashPassword(String(password));
    const inserted = await query(
      `INSERT INTO dbo.Users (FullName, Email, Phone, PasswordHash, Role, DefaultCity, DefaultPincode, DefaultAddress)
       OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.Email, INSERTED.Phone, INSERTED.Role,
              INSERTED.DefaultCity, INSERTED.DefaultPincode, INSERTED.DefaultAddress, INSERTED.JarBalance, INSERTED.CreatedAt
       VALUES (@FullName, @Email, @Phone, @PasswordHash, 'customer', @DefaultCity, @DefaultPincode, @DefaultAddress)`,
      {
        FullName: String(fullName).trim(),
        Email: cleanEmail,
        Phone: String(phone).trim(),
        PasswordHash: passwordHash,
        DefaultCity: String(defaultCity || 'Bhubaneswar').trim(),
        DefaultPincode: String(defaultPincode || '751001').trim(),
        DefaultAddress: String(defaultAddress || '').trim(),
      }
    );

    const user = mapUserRow(inserted.recordset[0]);
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    sendWelcomeEmail(user).catch(() => {});

    return res.status(201).json({ user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body || {};
    const loginKey = String(identifier || email || '').trim().toLowerCase();
    if (!loginKey || !password) {
      return res.status(400).json({ error: 'Email/phone and password are required.' });
    }

    const result = await query(
      `SELECT * FROM dbo.Users WHERE LOWER(Email) = @Key OR Phone = @RawKey`,
      { Key: loginKey, RawKey: String(identifier || email || '').trim() }
    );
    const row = result.recordset[0];
    if (!row) {
      return res.status(401).json({ error: 'Invalid email/phone or password.' });
    }

    const valid = await comparePassword(String(password), row.PasswordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email/phone or password.' });
    }

    const user = mapUserRow(row);
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user || null });
});

app.patch('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const { fullName, phone, defaultCity, defaultPincode, defaultAddress } = req.body || {};
    const updated = await query(
      `UPDATE dbo.Users
       SET FullName = COALESCE(NULLIF(@FullName, ''), FullName),
           Phone = COALESCE(NULLIF(@Phone, ''), Phone),
           DefaultCity = COALESCE(NULLIF(@DefaultCity, ''), DefaultCity),
           DefaultPincode = COALESCE(NULLIF(@DefaultPincode, ''), DefaultPincode),
           DefaultAddress = COALESCE(@DefaultAddress, DefaultAddress)
       OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.Email, INSERTED.Phone, INSERTED.Role,
              INSERTED.DefaultCity, INSERTED.DefaultPincode, INSERTED.DefaultAddress, INSERTED.JarBalance, INSERTED.CreatedAt
       WHERE Id = @Id`,
      {
        Id: req.user.id,
        FullName: fullName ? String(fullName).trim() : '',
        Phone: phone ? String(phone).trim() : '',
        DefaultCity: defaultCity ? String(defaultCity).trim() : '',
        DefaultPincode: defaultPincode ? String(defaultPincode).trim() : '',
        DefaultAddress: defaultAddress !== undefined ? String(defaultAddress).trim() : req.user.defaultAddress,
      }
    );
    res.json({ user: mapUserRow(updated.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const rawIdentifier = String(req.body?.identifier || req.body?.email || '').trim();
    if (!rawIdentifier) {
      return res.status(400).json({ error: 'Please enter your registered email or mobile number.' });
    }

    const userRes = await query(
      `SELECT Id, FullName, Email, Phone FROM dbo.Users WHERE LOWER(Email) = @Key OR Phone = @RawKey`,
      { Key: rawIdentifier.toLowerCase(), RawKey: rawIdentifier }
    );
    const userRow = userRes.recordset[0];

    if (!userRow) {
      return res.json({
        ok: true,
        emailSent: true,
        message: 'If an account matches that email or phone, a 6-digit reset code has been sent.',
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = await hashPassword(code);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await query(
      `UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME() WHERE UserId = @UserId AND UsedAt IS NULL`,
      { UserId: userRow.Id }
    );

    await query(
      `INSERT INTO dbo.PasswordResetTokens (UserId, Email, CodeHash, ExpiresAt)
       VALUES (@UserId, @Email, @CodeHash, @ExpiresAt)`,
      {
        UserId: userRow.Id,
        Email: userRow.Email,
        CodeHash: codeHash,
        ExpiresAt: expiresAt,
      }
    );

    const mailRes = await sendPasswordResetEmail(
      { fullName: userRow.FullName, email: userRow.Email },
      code
    );

    const isProd = process.env.NODE_ENV === 'production';
    return res.json({
      ok: true,
      emailSent: Boolean(mailRes.sent),
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      ...(!mailRes.sent && !isProd ? { devPreviewCode: code } : {}),
      message: mailRes.sent
        ? `A 6-digit reset code has been sent to ${userRow.Email}.`
        : isProd
        ? 'Reset code generated. Email delivery (SMTP) is not configured yet—ask Admin to reset or configure SMTP in Render.'
        : `Local dev preview: use reset code ${code} (configure SMTP in .env for real emails).`,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const rawIdentifier = String(req.body?.identifier || req.body?.email || '').trim();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!rawIdentifier || !code || !newPassword) {
      return res.status(400).json({ error: 'Email/phone, 6-digit code, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const userRes = await query(
      `SELECT * FROM dbo.Users WHERE LOWER(Email) = @Key OR Phone = @RawKey`,
      { Key: rawIdentifier.toLowerCase(), RawKey: rawIdentifier }
    );
    const userRow = userRes.recordset[0];
    if (!userRow) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    const tokenRes = await query(
      `SELECT * FROM dbo.PasswordResetTokens
       WHERE UserId = @UserId AND UsedAt IS NULL
       ORDER BY CreatedAt DESC`,
      { UserId: userRow.Id }
    );
    const tokenRow = tokenRes.recordset[0];
    if (!tokenRow || new Date(tokenRow.ExpiresAt) <= new Date()) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new code.' });
    }

    const validCode = await comparePassword(code, tokenRow.CodeHash);
    if (!validCode) {
      return res.status(400).json({ error: 'Invalid reset code. Please check and try again.' });
    }

    const nextHash = await hashPassword(newPassword);
    await query(`UPDATE dbo.Users SET PasswordHash = @PasswordHash WHERE Id = @Id`, {
      Id: userRow.Id,
      PasswordHash: nextHash,
    });
    await query(`UPDATE dbo.PasswordResetTokens SET UsedAt = SYSUTCDATETIME() WHERE Id = @Id`, {
      Id: tokenRow.Id,
    });

    const user = mapUserRow(userRow);
    const authToken = signAuthToken(user);
    setAuthCookie(res, authToken);

    return res.json({ ok: true, user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const userRes = await query(`SELECT PasswordHash FROM dbo.Users WHERE Id = @Id`, {
      Id: req.user.id,
    });
    const row = userRes.recordset[0];
    if (!row || !(await comparePassword(currentPassword, row.PasswordHash))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const nextHash = await hashPassword(newPassword);
    await query(`UPDATE dbo.Users SET PasswordHash = @PasswordHash WHERE Id = @Id`, {
      Id: req.user.id,
      PasswordHash: nextHash,
    });

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ======================== CATALOG & SERVICEABILITY ========================

app.get('/api/catalog', async (_req, res) => {
  try {
    const [citiesRes, productsRes] = await Promise.all([
      query('SELECT * FROM dbo.Cities WHERE IsActive = 1 ORDER BY Id ASC'),
      query('SELECT * FROM dbo.Products WHERE IsActive = 1 ORDER BY Bestseller DESC, Name ASC'),
    ]);
    res.json({
      cities: citiesRes.recordset.map(mapCityRow),
      products: productsRes.recordset.map(mapProductRow),
      purificationSteps: PURIFICATION_STEPS,
      articles: JOURNAL_ARTICLES,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const { category, q } = req.query;
    const result = await query('SELECT * FROM dbo.Products WHERE IsActive = 1');
    let list = result.recordset.map(mapProductRow);

    if (category && category !== 'All') {
      list = list.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
    }
    if (q) {
      const term = String(q).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.subtitle.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          p.brandLine.toLowerCase().includes(term)
      );
    }
    res.json({ products: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/serviceability', async (req, res) => {
  try {
    const { pincode, city } = req.query;
    const result = await resolveServiceability(pincode, city);
    res.status(result.serviceable ? 200 : 400).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================== UPI QR GENERATOR ========================

app.get('/api/payment/upi-qr', async (req, res) => {
  try {
    const amount = Math.max(1, Number(req.query.amount || 0));
    const ref = String(req.query.ref || `ODR-${Date.now().toString().slice(-6)}`);
    const vpa = process.env.UPI_VPA || 'odroots@upi';
    const payeeName = process.env.UPI_PAYEE_NAME || 'Od Roots Beverages';

    const upiUri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Od Roots Order ${ref}`)}`;

    const qrDataUrl = await QRCode.toDataURL(upiUri, { width: 240, margin: 1 });
    res.json({ vpa, payeeName, amount, ref, upiUri, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ======================== ORDERS & PDF INVOICE ========================

app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const ordersRes =
      req.user.role === 'admin'
        ? await query('SELECT * FROM dbo.Orders ORDER BY CreatedAt DESC')
        : await query('SELECT * FROM dbo.Orders WHERE UserId = @UserId ORDER BY CreatedAt DESC', {
            UserId: req.user.id,
          });

    const orders = [];
    for (const row of ordersRes.recordset) {
      const itemsRes = await query('SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId', {
        OrderId: row.Id,
      });
      orders.push(mapOrderRow(row, itemsRes.recordset));
    }

    res.json({ orders, jarBalance: req.user.jarBalance ?? 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/orders', requireAuth, async (req, res) => {
  try {
    const {
      customerName,
      phone,
      email,
      city,
      pincode,
      address,
      deliverySlot,
      paymentMethod,
      upiReference,
      items,
      emptyJarsReturned = 0,
      couponCode,
    } = req.body || {};

    if (!customerName || !phone || !address || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ error: 'Customer details, address, and at least one item are required.' });
    }

    const serviceCheck = await resolveServiceability(pincode, city);
    if (!serviceCheck.serviceable) {
      return res.status(400).json({ error: serviceCheck.message });
    }

    const isUpiPrepaid = String(paymentMethod || '').toLowerCase().includes('upi qr');
    if (isUpiPrepaid && (!upiReference || String(upiReference).trim().length < 6)) {
      return res
        .status(400)
        .json({ error: 'Please enter the 12-digit UPI Transaction / UTR Reference after scanning QR.' });
    }

    let subtotal = 0;
    let jarCount = 0;
    const normalizedItems = [];

    for (const item of items) {
      const prodRes = await query('SELECT * FROM dbo.Products WHERE Id = @Id AND IsActive = 1', {
        Id: item.productId,
      });
      const prodRow = prodRes.recordset[0];
      if (!prodRow) {
        return res.status(400).json({ error: `Product not available: ${item.productId}` });
      }
      const product = mapProductRow(prodRow);
      const qty = Math.max(1, Number(item.quantity || 1));
      if (product.stockQty < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name}.` });
      }

      const isSub = Boolean(item.isSubscription && product.subscribable);
      const unitPrice = isSub ? product.subscriptionPrice : product.price;
      subtotal += unitPrice * qty;
      if (product.isReturnableJar) jarCount += qty;

      normalizedItems.push({
        productId: product.id,
        name: product.name,
        packSize: product.packSize,
        quantity: qty,
        isSubscription: isSub,
        unitPrice,
        jarDeposit: product.isReturnableJar ? product.jarDeposit : 0,
      });
    }

    const returned = Math.max(0, Math.min(jarCount, Number(emptyJarsReturned || 0)));
    const chargeableJars = Math.max(0, jarCount - returned);
    const depositTotal = chargeableJars * 150;
    const deliveryFee = subtotal >= 199 ? 0 : 25;

    let discount = 0;
    const upperCoupon = String(couponCode || '').trim().toUpperCase();
    if (upperCoupon === 'ODROOTS10') {
      discount = Math.round(subtotal * 0.1);
    } else if (upperCoupon === 'PURE50' && subtotal >= 300) {
      discount = 50;
    }

    const total = Math.max(0, subtotal - discount + depositTotal + deliveryFee);
    const orderId = `ODR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentStatus = isUpiPrepaid ? 'UPI Verification Pending' : 'Pay on Delivery';

    await query(
      `INSERT INTO dbo.Orders
       (Id, UserId, CustomerName, Phone, Email, City, Pincode, Address, DeliverySlot,
        PaymentMethod, PaymentStatus, UpiReference, OrderStatus, Hub, Eta, EmptyJarsReturned,
        Subtotal, DepositTotal, Discount, DeliveryFee, Total)
       VALUES
       (@Id, @UserId, @CustomerName, @Phone, @Email, @City, @Pincode, @Address, @DeliverySlot,
        @PaymentMethod, @PaymentStatus, @UpiReference, 'Confirmed', @Hub, @Eta, @EmptyJarsReturned,
        @Subtotal, @DepositTotal, @Discount, @DeliveryFee, @Total)`,
      {
        Id: orderId,
        UserId: req.user.id,
        CustomerName: String(customerName).trim(),
        Phone: String(phone).trim(),
        Email: String(email || req.user.email || '').trim(),
        City: serviceCheck.city,
        Pincode: serviceCheck.pincode,
        Address: String(address).trim(),
        DeliverySlot: deliverySlot || 'Morning (7 AM – 10 AM)',
        PaymentMethod: paymentMethod || 'Pay on Delivery (Cash / UPI at Doorstep)',
        PaymentStatus: paymentStatus,
        UpiReference: upiReference ? String(upiReference).trim() : null,
        Hub: serviceCheck.hub,
        Eta: serviceCheck.eta,
        EmptyJarsReturned: returned,
        Subtotal: subtotal,
        DepositTotal: depositTotal,
        Discount: discount,
        DeliveryFee: deliveryFee,
        Total: total,
      }
    );

    for (const item of normalizedItems) {
      await query(
        `INSERT INTO dbo.OrderItems
         (OrderId, ProductId, ProductName, PackSize, Quantity, IsSubscription, UnitPrice, JarDeposit)
         VALUES (@OrderId, @ProductId, @ProductName, @PackSize, @Quantity, @IsSubscription, @UnitPrice, @JarDeposit)`,
        {
          OrderId: orderId,
          ProductId: item.productId,
          ProductName: item.name,
          PackSize: item.packSize,
          Quantity: item.quantity,
          IsSubscription: item.isSubscription ? 1 : 0,
          UnitPrice: item.unitPrice,
          JarDeposit: item.jarDeposit,
        }
      );

      await query(
        `UPDATE dbo.Products SET StockQty = CASE WHEN StockQty >= @Qty THEN StockQty - @Qty ELSE 0 END WHERE Id = @Id`,
        { Id: item.productId, Qty: item.quantity }
      );
    }

    const updatedUserRes = await query(
      `UPDATE dbo.Users
       SET JarBalance = JarBalance + @AddedJars,
           DefaultCity = @City,
           DefaultPincode = @Pincode,
           DefaultAddress = @Address
       OUTPUT INSERTED.JarBalance
       WHERE Id = @Id`,
      {
        Id: req.user.id,
        AddedJars: chargeableJars,
        City: serviceCheck.city,
        Pincode: serviceCheck.pincode,
        Address: String(address).trim(),
      }
    );

    const orderRes = await query('SELECT * FROM dbo.Orders WHERE Id = @Id', { Id: orderId });
    const itemsRes = await query('SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId', {
      OrderId: orderId,
    });
    const order = mapOrderRow(orderRes.recordset[0], itemsRes.recordset);
    sendOrderConfirmationEmail(order).catch(() => {});

    return res.status(201).json({
      order,
      jarBalance: updatedUserRes.recordset[0]?.JarBalance ?? req.user.jarBalance,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/orders/:id/invoice.pdf', requireAuth, async (req, res) => {
  try {
    const orderRes = await query('SELECT * FROM dbo.Orders WHERE Id = @Id', { Id: req.params.id });
    const row = orderRes.recordset[0];
    if (!row) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (row.UserId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to download this invoice.' });
    }
    const itemsRes = await query('SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId', {
      OrderId: row.Id,
    });
    const order = mapOrderRow(row, itemsRes.recordset);
    return streamOrderInvoicePdf(res, order);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ======================== SUBSCRIPTIONS ========================

app.get('/api/subscriptions', requireAuth, async (req, res) => {
  try {
    const result =
      req.user.role === 'admin'
        ? await query('SELECT * FROM dbo.Subscriptions ORDER BY CreatedAt DESC')
        : await query('SELECT * FROM dbo.Subscriptions WHERE UserId = @UserId ORDER BY CreatedAt DESC', {
            UserId: req.user.id,
          });
    res.json({ subscriptions: result.recordset.map(mapSubscriptionRow) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subscriptions', requireAuth, async (req, res) => {
  try {
    const {
      productId,
      quantity = 1,
      frequency = 'Alternate Days',
      durationMonths = 3,
      deliveryDays = ['Mon', 'Wed', 'Fri'],
      slot = 'Morning (7 AM – 10 AM)',
      city = 'Bhubaneswar',
      pincode = '751001',
      address,
      customerName,
      phone,
    } = req.body || {};

    const prodRes = await query('SELECT * FROM dbo.Products WHERE Id = @Id AND IsActive = 1', {
      Id: productId,
    });
    if (prodRes.recordset.length === 0) {
      return res.status(400).json({ error: 'Selected product was not found.' });
    }
    const product = mapProductRow(prodRes.recordset[0]);

    if (!address || !customerName || !phone) {
      return res.status(400).json({ error: 'Name, phone, and delivery address are required.' });
    }

    const serviceCheck = await resolveServiceability(pincode, city);
    if (!serviceCheck.serviceable) {
      return res.status(400).json({ error: serviceCheck.message });
    }

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 1);
    if (nextDate.getDay() === 0) nextDate.setDate(nextDate.getDate() + 1);

    const subId = `SUB-2026-${Math.floor(100 + Math.random() * 900)}`;
    const days = Array.isArray(deliveryDays) && deliveryDays.length > 0 ? deliveryDays : ['Mon', 'Wed', 'Fri'];

    const inserted = await query(
      `INSERT INTO dbo.Subscriptions
       (Id, UserId, ProductId, ProductName, Quantity, Frequency, DurationMonths, DeliveryDaysJson,
        Slot, City, Pincode, Address, CustomerName, Phone, UnitPrice, Status, NextDelivery)
       OUTPUT INSERTED.*
       VALUES
       (@Id, @UserId, @ProductId, @ProductName, @Quantity, @Frequency, @DurationMonths, @DeliveryDaysJson,
        @Slot, @City, @Pincode, @Address, @CustomerName, @Phone, @UnitPrice, 'Active', @NextDelivery)`,
      {
        Id: subId,
        UserId: req.user.id,
        ProductId: product.id,
        ProductName: product.name,
        Quantity: Math.max(1, Number(quantity)),
        Frequency: frequency,
        DurationMonths: Number(durationMonths),
        DeliveryDaysJson: JSON.stringify(days),
        Slot: slot,
        City: serviceCheck.city,
        Pincode: serviceCheck.pincode,
        Address: String(address).trim(),
        CustomerName: String(customerName).trim(),
        Phone: String(phone).trim(),
        UnitPrice: product.subscriptionPrice,
        NextDelivery: nextDate.toISOString().slice(0, 10),
      }
    );

    return res.status(201).json({ subscription: mapSubscriptionRow(inserted.recordset[0]) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const existing = await query('SELECT * FROM dbo.Subscriptions WHERE Id = @Id', {
      Id: req.params.id,
    });
    const row = existing.recordset[0];
    if (!row) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }
    if (row.UserId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to modify this subscription.' });
    }

    const { status, nextDelivery, slot, quantity } = req.body || {};
    const updated = await query(
      `UPDATE dbo.Subscriptions
       SET Status = COALESCE(@Status, Status),
           NextDelivery = COALESCE(@NextDelivery, NextDelivery),
           Slot = COALESCE(@Slot, Slot),
           Quantity = COALESCE(@Quantity, Quantity)
       OUTPUT INSERTED.*
       WHERE Id = @Id`,
      {
        Id: req.params.id,
        Status: status || null,
        NextDelivery: nextDelivery || null,
        Slot: slot || null,
        Quantity: quantity ? Math.max(1, Number(quantity)) : null,
      }
    );

    return res.json({ subscription: mapSubscriptionRow(updated.recordset[0]) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ======================== BULK INQUIRIES, JAR RETURNS & NEWSLETTER ========================

app.post('/api/bulk-inquiries', async (req, res) => {
  try {
    const {
      inquiryType,
      companyName,
      contactName,
      phone,
      email,
      city,
      monthlyCases,
      bottleSize,
      customBranding,
      notes,
    } = req.body || {};

    if (!contactName || !phone || !city) {
      return res.status(400).json({ error: 'Contact name, phone, and city are required.' });
    }

    const id = `B2B-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const inserted = await query(
      `INSERT INTO dbo.BulkInquiries
       (Id, UserId, InquiryType, CompanyName, ContactName, Phone, Email, City, MonthlyCases, BottleSize, CustomBranding, Notes, Status)
       OUTPUT INSERTED.*
       VALUES
       (@Id, @UserId, @InquiryType, @CompanyName, @ContactName, @Phone, @Email, @City, @MonthlyCases, @BottleSize, @CustomBranding, @Notes, 'New Lead')`,
      {
        Id: id,
        UserId: req.user?.id || null,
        InquiryType: inquiryType || 'Corporate Supply',
        CompanyName: String(companyName || 'Individual / Event').trim(),
        ContactName: String(contactName).trim(),
        Phone: String(phone).trim(),
        Email: String(email || '').trim(),
        City: String(city).trim(),
        MonthlyCases: Number(monthlyCases || 25),
        BottleSize: bottleSize || '500ml',
        CustomBranding: customBranding ? 1 : 0,
        Notes: String(notes || '').trim(),
      }
    );

    const inquiry = mapBulkRow(inserted.recordset[0]);
    sendBulkInquiryAlert(inquiry).catch(() => {});
    return res.status(201).json({ inquiry });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/jar-returns', requireAuth, async (req, res) => {
  try {
    const { jarCount = 1, address, phone, pickupSlot } = req.body || {};
    if (!address || !phone) {
      return res.status(400).json({ error: 'Address and phone number are required.' });
    }
    const count = Math.max(1, Number(jarCount));
    const id = `JAR-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const inserted = await query(
      `INSERT INTO dbo.JarReturns (Id, UserId, JarCount, EstimatedRefund, Address, Phone, PickupSlot, Status)
       OUTPUT INSERTED.*
       VALUES (@Id, @UserId, @JarCount, @EstimatedRefund, @Address, @Phone, @PickupSlot, 'Pickup Scheduled')`,
      {
        Id: id,
        UserId: req.user.id,
        JarCount: count,
        EstimatedRefund: count * 150,
        Address: String(address).trim(),
        Phone: String(phone).trim(),
        PickupSlot: pickupSlot || 'Morning (7 AM – 10 AM)',
      }
    );

    const updatedUser = await query(
      `UPDATE dbo.Users
       SET JarBalance = CASE WHEN JarBalance >= @Count THEN JarBalance - @Count ELSE 0 END
       OUTPUT INSERTED.JarBalance
       WHERE Id = @Id`,
      { Id: req.user.id, Count: count }
    );

    return res.status(201).json({
      jarReturn: {
        id: inserted.recordset[0].Id,
        estimatedRefund: inserted.recordset[0].EstimatedRefund,
      },
      jarBalance: updatedUser.recordset[0]?.JarBalance ?? 0,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/newsletter', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const clean = String(email).trim().toLowerCase();
    const existing = await query('SELECT Id FROM dbo.NewsletterSubscribers WHERE Email = @Email', {
      Email: clean,
    });
    if (existing.recordset.length === 0) {
      await query('INSERT INTO dbo.NewsletterSubscribers (Email) VALUES (@Email)', {
        Email: clean,
      });
    }
    return res.json({ subscribed: true, email: clean });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ======================== ADMIN DASHBOARD API ========================

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const [ordersRes, subsRes, bulkRes, productsRes, citiesRes, usersRes] = await Promise.all([
      query('SELECT * FROM dbo.Orders ORDER BY CreatedAt DESC'),
      query('SELECT * FROM dbo.Subscriptions ORDER BY CreatedAt DESC'),
      query('SELECT * FROM dbo.BulkInquiries ORDER BY CreatedAt DESC'),
      query('SELECT * FROM dbo.Products ORDER BY Name ASC'),
      query('SELECT * FROM dbo.Cities ORDER BY Id ASC'),
      query('SELECT Id, FullName, Email, Phone, Role, DefaultCity, JarBalance, CreatedAt FROM dbo.Users ORDER BY CreatedAt DESC'),
    ]);

    const orders = [];
    for (const row of ordersRes.recordset) {
      const itemsRes = await query('SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId', {
        OrderId: row.Id,
      });
      orders.push(mapOrderRow(row, itemsRes.recordset));
    }

    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);

    res.json({
      stats: {
        totalRevenue,
        totalOrders: orders.length,
        activeSubscriptions: subsRes.recordset.filter((s) => s.Status === 'Active').length,
        openBulkLeads: bulkRes.recordset.filter((b) => b.Status === 'New Lead').length,
        totalCustomers: usersRes.recordset.filter((u) => u.Role === 'customer').length,
      },
      orders,
      subscriptions: subsRes.recordset.map(mapSubscriptionRow),
      bulkInquiries: bulkRes.recordset.map(mapBulkRow),
      products: productsRes.recordset.map(mapProductRow),
      cities: citiesRes.recordset.map(mapCityRow),
      users: usersRes.recordset.map(mapUserRow),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  try {
    const { orderStatus, paymentStatus } = req.body || {};
    const updated = await query(
      `UPDATE dbo.Orders
       SET OrderStatus = COALESCE(@OrderStatus, OrderStatus),
           PaymentStatus = COALESCE(@PaymentStatus, PaymentStatus)
       OUTPUT INSERTED.*
       WHERE Id = @Id`,
      {
        Id: req.params.id,
        OrderStatus: orderStatus || null,
        PaymentStatus: paymentStatus || null,
      }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const itemsRes = await query('SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId', {
      OrderId: req.params.id,
    });
    res.json({ order: mapOrderRow(updated.recordset[0], itemsRes.recordset) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const { price, mrp, subscriptionPrice, stockQty, isActive, badge } = req.body || {};
    const updated = await query(
      `UPDATE dbo.Products
       SET Price = COALESCE(@Price, Price),
           Mrp = COALESCE(@Mrp, Mrp),
           SubscriptionPrice = COALESCE(@SubscriptionPrice, SubscriptionPrice),
           StockQty = COALESCE(@StockQty, StockQty),
           IsActive = COALESCE(@IsActive, IsActive),
           Badge = COALESCE(@Badge, Badge),
           UpdatedAt = SYSUTCDATETIME()
       OUTPUT INSERTED.*
       WHERE Id = @Id`,
      {
        Id: req.params.id,
        Price: price !== undefined ? Number(price) : null,
        Mrp: mrp !== undefined ? Number(mrp) : null,
        SubscriptionPrice: subscriptionPrice !== undefined ? Number(subscriptionPrice) : null,
        StockQty: stockQty !== undefined ? Number(stockQty) : null,
        IsActive: isActive !== undefined ? (isActive ? 1 : 0) : null,
        Badge: badge !== undefined ? String(badge) : null,
      }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ product: mapProductRow(updated.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/cities', requireAdmin, async (req, res) => {
  try {
    const { name, state, samplePincode, hub, etaHours, prefix } = req.body || {};
    if (!name || !state || !samplePincode || !hub || !prefix) {
      return res.status(400).json({ error: 'All city fields are required.' });
    }
    const inserted = await query(
      `INSERT INTO dbo.Cities (Name, State, SamplePincode, Hub, EtaHours, Prefix, IsActive)
       OUTPUT INSERTED.*
       VALUES (@Name, @State, @SamplePincode, @Hub, @EtaHours, @Prefix, 1)`,
      {
        Name: String(name).trim(),
        State: String(state).trim(),
        SamplePincode: String(samplePincode).trim(),
        Hub: String(hub).trim(),
        EtaHours: String(etaHours || '3–5 hrs').trim(),
        Prefix: String(prefix).trim(),
      }
    );
    res.status(201).json({ city: mapCityRow(inserted.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/cities/:id', requireAdmin, async (req, res) => {
  try {
    const { isActive } = req.body || {};
    const updated = await query(
      `UPDATE dbo.Cities SET IsActive = @IsActive OUTPUT INSERTED.* WHERE Id = @Id`,
      { Id: Number(req.params.id), IsActive: isActive ? 1 : 0 }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'City not found.' });
    }
    res.json({ city: mapCityRow(updated.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/bulk-inquiries/:id', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    const updated = await query(
      `UPDATE dbo.BulkInquiries SET Status = @Status OUTPUT INSERTED.* WHERE Id = @Id`,
      { Id: req.params.id, Status: String(status || 'Contacted') }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    res.json({ inquiry: mapBulkRow(updated.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/users/:id/role', requireAdmin, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const nextRole = req.body?.role === 'admin' ? 'admin' : 'customer';

    if (targetId === req.user.id && nextRole !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin access.' });
    }

    const updated = await query(
      `UPDATE dbo.Users
       SET Role = @Role
       OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.Email, INSERTED.Phone, INSERTED.Role,
              INSERTED.DefaultCity, INSERTED.DefaultPincode, INSERTED.DefaultAddress, INSERTED.JarBalance, INSERTED.CreatedAt
       WHERE Id = @Id`,
      { Id: targetId, Role: nextRole }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user: mapUserRow(updated.recordset[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/users/:id/reset-password', requireAdmin, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Temporary password must be at least 6 characters.' });
    }
    const nextHash = await hashPassword(newPassword);
    const updated = await query(
      `UPDATE dbo.Users SET PasswordHash = @PasswordHash OUTPUT INSERTED.Id, INSERTED.Email WHERE Id = @Id`,
      { Id: targetId, PasswordHash: nextHash }
    );
    if (updated.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ ok: true, email: updated.recordset[0].Email });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

async function startServer() {
  await getPool();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`Od Roots API + ${getDbLabel()} running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Od Roots server:', err);
  process.exit(1);
});
