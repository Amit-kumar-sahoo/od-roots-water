import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  if (!to) return { sent: false, reason: 'No recipient email' };
  const tx = getTransporter();
  const from = process.env.SMTP_FROM || `"Od Roots" <${process.env.COMPANY_EMAIL || 'care@odroots.in'}>`;

  if (!tx) {
    console.log(`[Email Preview] To: ${to} | Subject: ${subject}\n${text}`);
    return { sent: false, previewLogged: true };
  }

  try {
    await tx.sendMail({ from, to, subject, html, text });
    return { sent: true };
  } catch (err) {
    console.error('[Email Error]', err.message);
    return { sent: false, error: err.message };
  }
}

export async function sendWelcomeEmail(user) {
  return sendMail({
    to: user.email,
    subject: 'Welcome to Od Roots — Pure Hydration Account Ready',
    text: `Hi ${user.fullName}, welcome to Od Roots! Your account (${user.email}) is active for fast orders, 20L subscriptions, and GST invoice downloads.`,
    html: `<div style="font-family:sans-serif;max-width:560px">
      <h2 style="color:#00A896">Welcome to Od Roots, ${user.fullName}!</h2>
      <p>Your personal hydration account is active. You can now track deliveries, pause or resume subscriptions, and download GST invoices anytime.</p>
      <p style="color:#475569;font-size:13px">Care Helpline: ${process.env.COMPANY_PHONE || '1800-120-7668'} • ${process.env.COMPANY_EMAIL || 'care@odroots.in'}</p>
    </div>`,
  });
}

export async function sendOrderConfirmationEmail(order) {
  if (!order.email) return { sent: false };
  const itemsList = order.items
    .map((i) => `<li>${i.quantity} × ${i.name} — ₹${i.unitPrice * i.quantity}</li>`)
    .join('');
  return sendMail({
    to: order.email,
    subject: `Od Roots Order Confirmed: ${order.id}`,
    text: `Thank you ${order.customerName}! Order ${order.id} for ₹${order.total} (${order.paymentStatus}) is confirmed via ${order.hub}. Slot: ${order.deliverySlot}.`,
    html: `<div style="font-family:sans-serif;max-width:580px">
      <h2 style="color:#00A896">Order Confirmed — ${order.id}</h2>
      <p>Hi ${order.customerName}, thank you for ordering with <strong>Od Roots</strong>.</p>
      <ul>${itemsList}</ul>
      <p><strong>Total:</strong> ₹${order.total} (${order.paymentMethod} — ${order.paymentStatus})</p>
      <p><strong>Delivery Hub:</strong> ${order.hub} (${order.eta})<br/><strong>Slot:</strong> ${order.deliverySlot}</p>
    </div>`,
  });
}

export async function sendBulkInquiryAlert(inquiry) {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@odroots.in';
  return sendMail({
    to: adminEmail,
    subject: `New Bulk / Custom Packaging Lead: ${inquiry.id} (${inquiry.companyName})`,
    text: `New lead ${inquiry.id} from ${inquiry.contactName} (${inquiry.phone}) in ${inquiry.city}: ${inquiry.monthlyCases} cases/mo of ${inquiry.bottleSize}.`,
    html: `<div style="font-family:sans-serif;max-width:580px">
      <h2 style="color:#0F292E">New B2B / Custom Packaging Lead — ${inquiry.id}</h2>
      <p><strong>Type:</strong> ${inquiry.inquiryType}<br/>
      <strong>Company/Event:</strong> ${inquiry.companyName}<br/>
      <strong>Contact:</strong> ${inquiry.contactName} (${inquiry.phone})<br/>
      <strong>City:</strong> ${inquiry.city}<br/>
      <strong>Volume:</strong> ${inquiry.monthlyCases} cases/month (${inquiry.bottleSize})</p>
    </div>`,
  });
}

export async function sendPasswordResetEmail(user, code) {
  return sendMail({
    to: user.email,
    subject: 'Od Roots Password Reset Code (Valid for 15 Minutes)',
    text: `Hi ${user.fullName}, your Od Roots password reset code is: ${code}. It expires in 15 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:sans-serif;max-width:560px">
      <h2 style="color:#00A896">Reset Your Od Roots Password</h2>
      <p>Hi ${user.fullName}, use the 6-digit verification code below to reset your password:</p>
      <div style="margin:18px 0;padding:14px 20px;background:#E6F7F5;border-radius:12px;font-size:26px;font-weight:800;letter-spacing:6px;color:#0F292E;display:inline-block">${code}</div>
      <p style="color:#475569;font-size:13px">This code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.</p>
    </div>`,
  });
}
