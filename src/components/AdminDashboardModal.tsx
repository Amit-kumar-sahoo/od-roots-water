import React, { useEffect, useState } from 'react';
import {
  Building2,
  Download,
  IndianRupee,
  MapPin,
  Package,
  Plus,
  Repeat,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { AdminOverview, CityInfo, Product } from '../types';

interface AdminDashboardModalProps {
  open: boolean;
  currentUserId?: number;
  onClose: () => void;
  onCatalogUpdated: () => Promise<void>;
}

const ORDER_STATUSES = ['Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['Pay on Delivery', 'UPI Verification Pending', 'Paid'];
const LEAD_STATUSES = ['New Lead', 'Mockup Sent', 'Quoted', 'Closed Won', 'Closed Lost'];

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  currentUserId,
  onClose,
  onCatalogUpdated,
}) => {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'orders' | 'products' | 'subscriptions' | 'leads' | 'cities' | 'users'>('orders');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // New city state
  const [cityForm, setCityForm] = useState({
    name: '',
    state: '',
    samplePincode: '',
    hub: '',
    etaHours: '3–5 hrs',
    prefix: '',
  });

  // Editable product draft map
  const [prodEdits, setProdEdits] = useState<
    Record<string, { price: number; subscriptionPrice: number; stockQty: number }>
  >({});
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [adminUserNotice, setAdminUserNotice] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminOverview();
      setData(res);
      const map: Record<string, { price: number; subscriptionPrice: number; stockQty: number }> = {};
      for (const p of res.products) {
        map[p.id] = {
          price: p.price,
          subscriptionPrice: p.subscriptionPrice,
          stockQty: p.stockQty ?? 200,
        };
      }
      setProdEdits(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadOverview();
    }
  }, [open]);

  if (!open) return null;

  const handleOrderChange = async (
    orderId: string,
    patch: { orderStatus?: string; paymentStatus?: string }
  ) => {
    await api.updateAdminOrder(orderId, patch);
    await loadOverview();
  };

  const handleSaveProduct = async (p: Product) => {
    const draft = prodEdits[p.id];
    if (!draft) return;
    await api.updateAdminProduct(p.id, draft);
    await Promise.all([loadOverview(), onCatalogUpdated()]);
  };

  const handleToggleProductActive = async (p: Product) => {
    await api.updateAdminProduct(p.id, { isActive: !p.isActive });
    await Promise.all([loadOverview(), onCatalogUpdated()]);
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addAdminCity(cityForm);
    setCityForm({ name: '', state: '', samplePincode: '', hub: '', etaHours: '3–5 hrs', prefix: '' });
    await Promise.all([loadOverview(), onCatalogUpdated()]);
  };

  const handleToggleCity = async (c: CityInfo) => {
    if (!c.id) return;
    await api.toggleAdminCity(c.id, !c.isActive);
    await Promise.all([loadOverview(), onCatalogUpdated()]);
  };

  const handleLeadStatus = async (id: string, status: string) => {
    await api.updateAdminBulkInquiry(id, status);
    await loadOverview();
  };

  const handleToggleUserRole = async (userId: number, currentRole: 'admin' | 'customer') => {
    const nextRole = currentRole === 'admin' ? 'customer' : 'admin';
    try {
      await api.updateAdminUserRole(userId, nextRole);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update role.');
    }
  };

  const handleAdminResetPassword = async (userId: number) => {
    if (tempPassword.length < 6) {
      setAdminUserNotice('Temporary password must be at least 6 characters.');
      return;
    }
    try {
      const res = await api.resetAdminUserPassword(userId, tempPassword);
      setAdminUserNotice(`Temporary password saved for ${res.email}.`);
      setResetUserId(null);
      setTempPassword('');
    } catch (err) {
      setAdminUserNotice(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0F292E] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00A896]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold sm:text-xl">
                Od Roots Admin Console
              </h2>
              <p className="text-xs text-teal-200">
                Connected to SQL Server (OdRootsDB) • Live Business Operations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* KPI Cards */}
        {data && (
          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4 sm:grid-cols-5">
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <IndianRupee className="h-3.5 w-3.5 text-[#00A896]" /> Revenue
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#0F292E]">
                ₹{data.stats.totalRevenue}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <Package className="h-3.5 w-3.5 text-[#00A896]" /> Orders
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#0F292E]">
                {data.stats.totalOrders}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <Repeat className="h-3.5 w-3.5 text-[#00A896]" /> Active Plans
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#0F292E]">
                {data.stats.activeSubscriptions}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-[#00A896]" /> New B2B Leads
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#0F292E]">
                {data.stats.openBulkLeads}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-xs border border-slate-100 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <Users className="h-3.5 w-3.5 text-[#00A896]" /> Customers
              </div>
              <div className="mt-1 font-display text-xl font-extrabold text-[#0F292E]">
                {data.stats.totalCustomers}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-6 py-3">
          {[
            { id: 'orders', label: 'Orders & UPI Verification' },
            { id: 'products', label: 'Products & Stock' },
            { id: 'subscriptions', label: 'Subscriptions' },
            { id: 'leads', label: 'Bulk & Custom Leads' },
            { id: 'cities', label: 'Serviceable Cities' },
            { id: 'users', label: 'Users & Admin Access' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[#00A896] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && !data ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading dashboard...</div>
          ) : error ? (
            <div className="rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700">
              {error}
            </div>
          ) : data ? (
            <>
              {/* ORDERS TAB */}
              {tab === 'orders' && (
                <div className="space-y-3">
                  {data.orders.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">No orders yet.</p>
                  ) : (
                    data.orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl border border-slate-200 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-display text-sm font-extrabold text-[#0F292E]">
                              {o.id}
                            </span>
                            <span className="ml-2 text-xs text-slate-500">
                              {o.customerName} ({o.phone}) • {o.city} {o.pincode}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-extrabold text-[#0F292E]">
                              ₹{o.total}
                            </span>
                            <a
                              href={api.getInvoicePdfUrl(o.id)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-[#E6F7F5] px-3 py-1 text-xs font-bold text-[#008577] hover:bg-teal-100"
                            >
                              <Download className="h-3.5 w-3.5" /> PDF
                            </a>
                          </div>
                        </div>

                        <div className="text-xs text-slate-600">
                          {o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                          {o.upiReference && (
                            <span className="ml-2 rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                              UTR: {o.upiReference}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs">
                          <label className="flex items-center gap-2 font-bold text-slate-600">
                            Order Status:
                            <select
                              value={o.orderStatus || o.status}
                              onChange={(e) =>
                                handleOrderChange(o.id, { orderStatus: e.target.value })
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-[#0F292E]"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="flex items-center gap-2 font-bold text-slate-600">
                            Payment:
                            <select
                              value={o.paymentStatus || 'Pay on Delivery'}
                              onChange={(e) =>
                                handleOrderChange(o.id, { paymentStatus: e.target.value })
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-[#0F292E]"
                            >
                              {PAYMENT_STATUSES.map((pst) => (
                                <option key={pst} value={pst}>
                                  {pst}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* PRODUCTS TAB */}
              {tab === 'products' && (
                <div className="space-y-3">
                  {data.products.map((p) => {
                    const draft = prodEdits[p.id] || {
                      price: p.price,
                      subscriptionPrice: p.subscriptionPrice,
                      stockQty: p.stockQty ?? 200,
                    };
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="min-w-48 flex-1">
                          <div className="font-display text-sm font-extrabold text-[#0F292E]">
                            {p.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {p.category} • {p.packSize} • MRP ₹{p.mrp}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <label className="font-bold text-slate-600">
                            Price (₹)
                            <input
                              type="number"
                              value={draft.price}
                              onChange={(e) =>
                                setProdEdits((m) => ({
                                  ...m,
                                  [p.id]: { ...draft, price: Number(e.target.value) },
                                }))
                              }
                              className="ml-1.5 w-20 rounded-lg border border-slate-200 px-2 py-1 font-bold"
                            />
                          </label>
                          <label className="font-bold text-slate-600">
                            Sub (₹)
                            <input
                              type="number"
                              value={draft.subscriptionPrice}
                              onChange={(e) =>
                                setProdEdits((m) => ({
                                  ...m,
                                  [p.id]: { ...draft, subscriptionPrice: Number(e.target.value) },
                                }))
                              }
                              className="ml-1.5 w-20 rounded-lg border border-slate-200 px-2 py-1 font-bold"
                            />
                          </label>
                          <label className="font-bold text-slate-600">
                            Stock
                            <input
                              type="number"
                              value={draft.stockQty}
                              onChange={(e) =>
                                setProdEdits((m) => ({
                                  ...m,
                                  [p.id]: { ...draft, stockQty: Number(e.target.value) },
                                }))
                              }
                              className="ml-1.5 w-20 rounded-lg border border-slate-200 px-2 py-1 font-bold"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleSaveProduct(p)}
                            className="rounded-lg bg-[#00A896] px-3 py-1.5 font-bold text-white hover:bg-[#008577] cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProductActive(p)}
                            className={`rounded-lg px-3 py-1.5 font-bold cursor-pointer ${
                              p.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {p.isActive ? 'Active' : 'Hidden'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SUBSCRIPTIONS TAB */}
              {tab === 'subscriptions' && (
                <div className="space-y-3">
                  {data.subscriptions.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">No subscriptions yet.</p>
                  ) : (
                    data.subscriptions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 text-xs"
                      >
                        <div>
                          <div className="font-display text-sm font-extrabold text-[#0F292E]">
                            {s.quantity} × {s.productName} ({s.id})
                          </div>
                          <div className="text-slate-500">
                            {s.customerName} ({s.phone}) • {s.frequency} • {s.city} ({s.pincode})
                          </div>
                        </div>
                        <span className="rounded-full bg-[#E6F7F5] px-3 py-1 font-bold text-[#008577]">
                          {s.status} • Next: {s.nextDelivery}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* BULK LEADS TAB */}
              {tab === 'leads' && (
                <div className="space-y-3">
                  {data.bulkInquiries.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">No B2B inquiries yet.</p>
                  ) : (
                    data.bulkInquiries.map((lead) => (
                      <div
                        key={lead.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="font-display text-sm font-extrabold text-[#0F292E]">
                            {lead.companyName} — {lead.inquiryType} ({lead.id})
                          </div>
                          <div className="text-slate-600">
                            {lead.contactName} ({lead.phone}) • {lead.city} • {lead.monthlyCases}{' '}
                            cases/mo of {lead.bottleSize}
                            {lead.customBranding ? ' • Custom Logo' : ''}
                          </div>
                          {lead.notes && <div className="text-slate-500">Note: {lead.notes}</div>}
                        </div>
                        <select
                          value={lead.status}
                          onChange={(e) => handleLeadStatus(lead.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-[#0F292E]"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* CITIES TAB */}
              {tab === 'cities' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddCity}
                    className="grid gap-2.5 rounded-2xl border border-teal-100 bg-[#F4FBF9] p-4 sm:grid-cols-6"
                  >
                    <input
                      required
                      placeholder="City Name"
                      value={cityForm.name}
                      onChange={(e) => setCityForm((f) => ({ ...f, name: e.target.value }))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <input
                      required
                      placeholder="State"
                      value={cityForm.state}
                      onChange={(e) => setCityForm((f) => ({ ...f, state: e.target.value }))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <input
                      required
                      maxLength={6}
                      placeholder="Sample Pin"
                      value={cityForm.samplePincode}
                      onChange={(e) => setCityForm((f) => ({ ...f, samplePincode: e.target.value }))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <input
                      required
                      maxLength={3}
                      placeholder="Prefix (754)"
                      value={cityForm.prefix}
                      onChange={(e) => setCityForm((f) => ({ ...f, prefix: e.target.value }))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <input
                      required
                      placeholder="Hub Name"
                      value={cityForm.hub}
                      onChange={(e) => setCityForm((f) => ({ ...f, hub: e.target.value }))}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#00A896] px-3 py-2 text-xs font-bold text-white hover:bg-[#008577] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add City
                    </button>
                  </form>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {data.cities.map((c) => (
                      <div
                        key={c.name}
                        className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 text-[#00A896]" />
                          <div>
                            <div className="font-display text-sm font-extrabold text-[#0F292E]">
                              {c.name}, {c.state}
                            </div>
                            <div className="text-slate-500">
                              Pin {c.samplePincode} (Prefix {c.prefix}) • {c.hub}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleCity(c)}
                          className={`rounded-full px-3 py-1 font-bold cursor-pointer ${
                            c.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {c.isActive ? 'Live' : 'Paused'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* USERS & ADMIN ACCESS TAB */}
              {tab === 'users' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-teal-100 bg-[#F4FBF9] p-3.5 text-xs text-slate-600">
                    Ask your team member to <strong>Register</strong> a normal account first, then click{' '}
                    <strong>Make Admin</strong> below to grant them full Admin Console access.
                  </div>
                  {adminUserNotice && (
                    <div className="rounded-xl bg-[#E6F7F5] p-3 text-xs font-bold text-[#008577]">
                      {adminUserNotice}
                    </div>
                  )}
                  {data.users.map((u) => {
                    const isSelf = u.id === currentUserId;
                    const isAdmin = u.role === 'admin';
                    const isResetting = resetUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        className="rounded-2xl border border-slate-200 p-4 text-xs space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display text-sm font-extrabold text-[#0F292E]">
                                {u.fullName}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                  isAdmin
                                    ? 'bg-[#0F292E] text-[#00D2B8]'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {u.role}
                              </span>
                              {isSelf && (
                                <span className="text-[11px] font-bold text-[#008577]">(You)</span>
                              )}
                            </div>
                            <div className="mt-0.5 text-slate-500">
                              {u.email} • {u.phone} • {u.defaultCity}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setResetUserId(isResetting ? null : u.id);
                                setTempPassword('');
                                setAdminUserNotice('');
                              }}
                              className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
                            >
                              {isResetting ? 'Cancel Reset' : 'Reset Password'}
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleToggleUserRole(u.id, u.role)}
                                className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                                  isAdmin
                                    ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'bg-[#00A896] text-white hover:bg-[#008577]'
                                }`}
                              >
                                {isAdmin ? 'Revoke Admin' : 'Make Admin'}
                              </button>
                            )}
                          </div>
                        </div>

                        {isResetting && (
                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                            <input
                              type="text"
                              value={tempPassword}
                              onChange={(e) => setTempPassword(e.target.value)}
                              placeholder="Enter new temporary password (min 6 chars)"
                              className="flex-1 min-w-48 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[#00A896]"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdminResetPassword(u.id)}
                              className="rounded-xl bg-[#0F292E] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#00A896] cursor-pointer"
                            >
                              Save Password
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
