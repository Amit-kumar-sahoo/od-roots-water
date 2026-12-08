import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Lock,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { CartItem, CityInfo, OrderRecord, UpiQrResponse, UserProfile } from '../types';

interface CartDrawerProps {
  open: boolean;
  user: UserProfile | null;
  items: CartItem[];
  selectedCity: CityInfo;
  pincode: string;
  onClose: () => void;
  onRequireAuth: () => void;
  onUpdateQty: (productId: string, isSubscription: boolean, delta: number) => void;
  onRemoveItem: (productId: string, isSubscription: boolean) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord, newJarBalance: number) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  user,
  items,
  selectedCity,
  pincode,
  onClose,
  onRequireAuth,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState(user?.defaultAddress || '');
  const [pin, setPin] = useState(pincode);
  const [deliverySlot, setDeliverySlot] = useState('Morning (7 AM – 10 AM)');
  const [paymentMode, setPaymentMode] = useState<'cod' | 'upi_qr'>('cod');
  const [upiReference, setUpiReference] = useState('');
  const [qrData, setQrData] = useState<UpiQrResponse | null>(null);
  const [emptyJarsReturned, setEmptyJarsReturned] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setPhone((prev) => prev || user.phone);
      setEmail((prev) => prev || user.email);
      setAddress((prev) => prev || user.defaultAddress);
    }
  }, [user]);

  useEffect(() => {
    setPin(pincode);
  }, [pincode]);

  const summary = useMemo(() => {
    let subtotal = 0;
    let totalJars = 0;
    for (const item of items) {
      const price = item.isSubscription
        ? item.product.subscriptionPrice
        : item.product.price;
      subtotal += price * item.quantity;
      if (item.product.isReturnableJar) totalJars += item.quantity;
    }
    const returned = Math.min(totalJars, Math.max(0, emptyJarsReturned));
    const chargeableJars = Math.max(0, totalJars - returned);
    const depositTotal = chargeableJars * 150;
    const deliveryFee = subtotal === 0 || subtotal >= 199 ? 0 : 25;
    let discount = 0;
    const upperCoupon = couponCode.trim().toUpperCase();
    if (upperCoupon === 'ODROOTS10') discount = Math.round(subtotal * 0.1);
    if (upperCoupon === 'PURE50' && subtotal >= 300) discount = 50;
    const total = Math.max(0, subtotal - discount + depositTotal + deliveryFee);
    return { subtotal, totalJars, returned, depositTotal, deliveryFee, discount, total };
  }, [items, emptyJarsReturned, couponCode]);

  useEffect(() => {
    if (open && step === 'checkout' && paymentMode === 'upi_qr' && summary.total > 0) {
      api
        .getUpiQr(summary.total)
        .then(setQrData)
        .catch(() => setQrData(null));
    }
  }, [open, step, paymentMode, summary.total]);

  if (!open) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const methodLabel =
        paymentMode === 'upi_qr'
          ? 'UPI QR Scan (Prepaid)'
          : 'Pay on Delivery (Cash / UPI at Doorstep)';
      const res = await api.createOrder({
        customerName,
        phone,
        email,
        city: selectedCity.name,
        pincode: pin || pincode,
        address,
        deliverySlot,
        paymentMethod: methodLabel,
        upiReference: paymentMode === 'upi_qr' ? upiReference : undefined,
        emptyJarsReturned: summary.returned,
        couponCode,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          isSubscription: i.isSubscription,
        })),
      });
      setPlacedOrder(res.order);
      onOrderCreated(res.order, res.jarBalance);
      onClearCart();
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#00A896]">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0F292E]">
                {step === 'cart'
                  ? 'Your Od Roots Cart'
                  : step === 'checkout'
                  ? 'Doorstep Checkout'
                  : 'Order Confirmed!'}
              </h2>
              <p className="text-xs text-slate-500">
                Delivering to {selectedCity.name} ({pincode})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'success' && placedOrder ? (
            <div className="space-y-5 text-center py-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F7F5] text-[#00A896]">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-widest text-[#00A896]">
                  Order ID: {placedOrder.id}
                </div>
                <h3 className="mt-1 font-display text-2xl font-extrabold text-[#0F292E]">
                  Thank You, {placedOrder.customerName}!
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Routed to <strong>{placedOrder.hub}</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Status</span>
                  <span className="font-bold text-[#008577]">{placedOrder.orderStatus || placedOrder.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment</span>
                  <span className="font-semibold text-[#0F292E]">
                    {placedOrder.paymentStatus || placedOrder.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Slot</span>
                  <span className="font-semibold text-[#0F292E]">{placedOrder.deliverySlot}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-[#0F292E]">
                  <span>Total</span>
                  <span>₹{placedOrder.total}</span>
                </div>
              </div>

              <a
                href={api.getInvoicePdfUrl(placedOrder.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#00A896] bg-[#E6F7F5] py-3 text-sm font-extrabold text-[#008577] hover:bg-teal-100"
              >
                <Download className="h-4 w-4" /> Download GST Tax Invoice (PDF)
              </a>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full rounded-full bg-[#00A896] py-3 text-sm font-bold text-white hover:bg-[#008577] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <ShoppingCart className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold text-[#0F292E]">
                Your cart is empty
              </h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Add 20L water jars, mineral bottle packs, or spring glass cases for doorstep delivery.
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="mt-5 rounded-full bg-[#00A896] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map((item) => {
                const unitPrice = item.isSubscription
                  ? item.product.subscriptionPrice
                  : item.product.price;
                return (
                  <div
                    key={`${item.product.id}-${item.isSubscription}`}
                    className="flex gap-3.5 rounded-2xl border border-slate-100 p-3"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="h-18 w-18 rounded-xl bg-[#F4FBF9] object-contain p-1.5"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-display text-sm font-extrabold text-[#0F292E]">
                            {item.product.name}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {item.product.packSize}
                            {item.isSubscription && (
                              <span className="ml-2 rounded-full bg-[#E6F7F5] px-2 py-0.5 text-[10px] font-bold text-[#008577]">
                                Subscription (-15%)
                              </span>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.isSubscription)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.isSubscription, -1)}
                            className="p-1.5 text-slate-600 hover:text-[#00A896] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.isSubscription, 1)}
                            className="p-1.5 text-slate-600 hover:text-[#00A896] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="font-display text-sm font-extrabold text-[#0F292E]">
                          ₹{unitPrice * item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {summary.totalJars > 0 && (
                <div className="rounded-2xl border border-teal-100 bg-[#F4FBF9] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F292E]">
                      <RefreshCw className="h-4 w-4 text-[#00A896]" />
                      <span>Empty 20L jars to exchange?</span>
                    </div>
                    <select
                      value={summary.returned}
                      onChange={(e) => setEmptyJarsReturned(Number(e.target.value))}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs font-bold text-[#0F292E]"
                    >
                      {Array.from({ length: summary.totalJars + 1 }, (_, n) => (
                        <option key={n} value={n}>
                          {n} empty {n === 1 ? 'jar' : 'jars'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-600">
                    Each exchanged empty Od Roots jar waives the ₹150 refundable security deposit.
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 p-3">
                <label className="block text-xs font-bold text-slate-700">
                  Promo Code (Try <code className="text-[#008577]">ODROOTS10</code> or{' '}
                  <code className="text-[#008577]">PURE50</code>)
                </label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter promo code"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase outline-none focus:border-[#00A896] focus:bg-white"
                />
              </div>

              <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal</span>
                  <span>₹{summary.subtotal}</span>
                </div>
                {summary.depositTotal > 0 && (
                  <div className="flex justify-between text-amber-800">
                    <span>Refundable 20L Jar Deposit</span>
                    <span>₹{summary.depositTotal}</span>
                  </div>
                )}
                {summary.discount > 0 && (
                  <div className="flex justify-between font-bold text-[#008577]">
                    <span>Promo Discount</span>
                    <span>-₹{summary.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span>
                    {summary.deliveryFee === 0 ? (
                      <strong className="text-[#008577]">FREE</strong>
                    ) : (
                      `₹${summary.deliveryFee}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 font-display text-base font-extrabold text-[#0F292E]">
                  <span>Total Payable</span>
                  <span>₹{summary.total}</span>
                </div>
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {!user && (
                <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Please sign in or register to place and track your order.</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="shrink-0 rounded-full bg-[#0F292E] px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Login
                  </button>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Amit Sahoo"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Pincode *</label>
                  <input
                    required
                    maxLength={6}
                    type="text"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Email (for GST Invoice)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Complete Delivery Address ({selectedCity.name}) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat / House No., Street, Landmark"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Preferred Delivery Slot</label>
                <select
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                >
                  <option>Morning (7 AM – 10 AM)</option>
                  <option>Mid-Day (11 AM – 2 PM)</option>
                  <option>Evening (4 PM – 8 PM)</option>
                </select>
              </div>

              {/* Payment Mode Selector: Pay on Delivery OR UPI QR Scan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('cod')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold transition cursor-pointer ${
                      paymentMode === 'cod'
                        ? 'border-[#00A896] bg-[#E6F7F5] text-[#008577]'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <Truck className="h-4 w-4 shrink-0" />
                    <span>Pay on Delivery (Cash / UPI)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('upi_qr')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold transition cursor-pointer ${
                      paymentMode === 'upi_qr'
                        ? 'border-[#00A896] bg-[#E6F7F5] text-[#008577]'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <QrCode className="h-4 w-4 shrink-0" />
                    <span>Pay Now via UPI QR</span>
                  </button>
                </div>
              </div>

              {paymentMode === 'upi_qr' && (
                <div className="rounded-2xl border border-teal-200 bg-[#F4FBF9] p-4 space-y-3">
                  <div className="flex items-center gap-4">
                    {qrData?.qrDataUrl ? (
                      <img
                        src={qrData.qrDataUrl}
                        alt="Od Roots UPI QR Code"
                        className="h-32 w-32 rounded-xl border border-teal-100 bg-white p-1.5 shrink-0"
                      />
                    ) : (
                      <div className="flex h-32 w-32 items-center justify-center rounded-xl bg-white text-xs text-slate-400">
                        Loading QR...
                      </div>
                    )}
                    <div className="text-xs space-y-1.5">
                      <div className="font-display text-sm font-extrabold text-[#0F292E]">
                        Scan &amp; Pay ₹{summary.total}
                      </div>
                      <p className="text-slate-600">
                        Use GPay, PhonePe, Paytm, or BHIM.
                      </p>
                      <div className="font-semibold text-[#008577]">
                        UPI ID: {qrData?.vpa || 'odroots@upi'}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      UPI Transaction / UTR Reference (12 digits) *
                    </label>
                    <input
                      required
                      type="text"
                      value={upiReference}
                      onChange={(e) => setUpiReference(e.target.value)}
                      placeholder="e.g., 434298172635"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#00A896]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#00A896]" />
                <span>Saved in SQL Server • Instant downloadable GST PDF invoice.</span>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && step !== 'success' && (
          <div className="border-t border-slate-100 bg-white p-5">
            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onRequireAuth();
                    return;
                  }
                  setStep('checkout');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#00A896] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-[#008577] cursor-pointer"
              >
                {user ? `Proceed to Checkout (₹${summary.total})` : 'Sign In to Checkout'}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-full border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-full bg-[#00A896] py-3 text-sm font-extrabold text-white hover:bg-[#008577] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Confirming Order...' : `Confirm Order (₹${summary.total})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
