import PDFDocument from 'pdfkit';

export function streamOrderInvoicePdf(res, order) {
  const companyName = process.env.COMPANY_LEGAL_NAME || 'Od Roots Beverages & Packaging Pvt. Ltd.';
  const gstin = process.env.COMPANY_GSTIN || '21AAACO1234F1Z5';
  const companyAddress =
    process.env.COMPANY_ADDRESS || 'Plot 18, Industrial Estate, Rasulgarh, Bhubaneswar, Odisha 751010';
  const companyPhone = process.env.COMPANY_PHONE || '1800-120-7668';
  const companyEmail = process.env.COMPANY_EMAIL || 'care@odroots.in';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="OdRoots-Invoice-${order.id}.pdf"`);

  const doc = new PDFDocument({ size: 'A4', margin: 45 });
  doc.pipe(res);

  // Header Banner
  doc.rect(45, 45, 505, 76).fill('#0F292E');
  doc.fillColor('#00D2B8').fontSize(22).font('Helvetica-Bold').text('Od Roots', 62, 60);
  doc.fillColor('#CBD5E1').fontSize(9).font('Helvetica').text('TAX / GST INVOICE', 62, 88);

  doc
    .fillColor('#FFFFFF')
    .fontSize(10)
    .font('Helvetica-Bold')
    .text(`Invoice #: INV-${order.id}`, 340, 62, { width: 195, align: 'right' });
  doc
    .fillColor('#CBD5E1')
    .fontSize(9)
    .font('Helvetica')
    .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 340, 78, {
      width: 195,
      align: 'right',
    })
    .text(`Order Status: ${order.orderStatus}`, 340, 92, { width: 195, align: 'right' });

  // Seller & Buyer Blocks
  let y = 140;
  doc.fillColor('#0F292E').fontSize(10).font('Helvetica-Bold').text('Sold By:', 45, y);
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#334155')
    .text(companyName, 45, y + 15)
    .text(`GSTIN: ${gstin}`, 45, y + 28)
    .text(companyAddress, 45, y + 41, { width: 240 })
    .text(`Helpline: ${companyPhone} | ${companyEmail}`, 45, y + 68);

  doc.fillColor('#0F292E').fontSize(10).font('Helvetica-Bold').text('Billed & Shipped To:', 315, y);
  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#334155')
    .text(order.customerName, 315, y + 15)
    .text(`Phone: ${order.phone}`, 315, y + 28)
    .text(`${order.address}, ${order.city} - ${order.pincode}`, 315, y + 41, { width: 235 })
    .text(`Payment: ${order.paymentMethod} (${order.paymentStatus})`, 315, y + 68);

  if (order.upiReference) {
    doc.text(`UPI Ref / UTR: ${order.upiReference}`, 315, y + 81);
  }

  // Table Header
  y = 248;
  doc.rect(45, y, 505, 24).fill('#E6F7F5');
  doc.fillColor('#0F292E').fontSize(9).font('Helvetica-Bold');
  doc.text('Item & Pack Size', 54, y + 7);
  doc.text('Qty', 310, y + 7, { width: 45, align: 'right' });
  doc.text('Unit (INR)', 365, y + 7, { width: 75, align: 'right' });
  doc.text('Amount (INR)', 450, y + 7, { width: 90, align: 'right' });

  y += 30;
  doc.font('Helvetica').fillColor('#1E293B').fontSize(9);

  for (const item of order.items) {
    const lineTotal = item.unitPrice * item.quantity;
    doc.text(`${item.name} (${item.packSize})`, 54, y, { width: 250 });
    doc.text(String(item.quantity), 310, y, { width: 45, align: 'right' });
    doc.text(`Rs. ${item.unitPrice.toFixed(2)}`, 365, y, { width: 75, align: 'right' });
    doc.text(`Rs. ${lineTotal.toFixed(2)}`, 450, y, { width: 90, align: 'right' });
    y += 22;
  }

  // Summary Block
  y += 10;
  doc.moveTo(45, y).lineTo(550, y).strokeColor('#CBD5E1').stroke();
  y += 14;

  const taxableBase = Math.max(0, order.subtotal - order.discount) / 1.18;
  const gstAmount = Math.max(0, order.subtotal - order.discount) - taxableBase;
  const halfGst = gstAmount / 2;

  const summaryRows = [
    ['Items Subtotal (Incl. GST)', `Rs. ${order.subtotal.toFixed(2)}`],
    ['Taxable Value (HSN 2201)', `Rs. ${taxableBase.toFixed(2)}`],
    ['CGST (9%) + SGST (9%)', `Rs. ${halfGst.toFixed(2)} + Rs. ${halfGst.toFixed(2)}`],
  ];

  if (order.discount > 0) {
    summaryRows.push(['Promo Discount', `- Rs. ${order.discount.toFixed(2)}`]);
  }
  if (order.depositTotal > 0) {
    summaryRows.push(['Refundable 20L Jar Security Deposit (Non-GST)', `Rs. ${order.depositTotal.toFixed(2)}`]);
  }
  summaryRows.push([
    'Doorstep Delivery Charge',
    order.deliveryFee === 0 ? 'FREE' : `Rs. ${order.deliveryFee.toFixed(2)}`,
  ]);

  for (const [label, val] of summaryRows) {
    doc.fillColor('#475569').font('Helvetica').fontSize(9).text(label, 270, y, { width: 170, align: 'right' });
    doc.fillColor('#0F292E').font('Helvetica-Bold').text(val, 450, y, { width: 90, align: 'right' });
    y += 17;
  }

  y += 6;
  doc.rect(280, y, 270, 28).fill('#00A896');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
  doc.text('GRAND TOTAL', 292, y + 8);
  doc.text(`Rs. ${order.total.toFixed(2)}`, 440, y + 8, { width: 100, align: 'right' });

  // Footer
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(8)
    .text(
      'This is a computer-generated GST tax invoice by Od Roots. Refundable 20L jar deposits are returned in full upon empty jar handover.',
      45,
      740,
      { width: 505, align: 'center' }
    );

  doc.end();
}
