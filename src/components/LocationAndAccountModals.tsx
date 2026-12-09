import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import type { CityInfo, OrderRecord, SubscriptionRecord, UserProfile } from '../types';

interface LocationModalProps {
  open: boolean;
  cities: CityInfo[];
  selectedCity: CityInfo;
  pincode: string;
  onClose: () => void;
  onSelectLocation: (city: CityInfo, pin: string) => Promise<void>;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  open,
  cities,
  selectedCity,
  pincode,
  onClose,
  onSelectLocation,
}) => {
  const [pinInput, setPinInput] = useState(pincode);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleCityPick = async (city: CityInfo) => {
    setLoading(true);
    setError('');
    try {
      await onSelectLocation(city, city.samplePincode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch city.');
    } finally {
      setLoading(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const matched =
        cities.find((c) => pinInput.startsWith(c.prefix)) || selectedCity;
      await onSelectLocation(matched, pinInput);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid pincode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#00A896]">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#0F292E]">
              Select Your Delivery City or Pincode
            </h3>
            <p className="text-xs text-slate-500">
              Delivery ETA, hub routing, and slots adapt to your location.
            </p>
          </div>
        </div>

        <form onSubmit={handlePinSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            maxLength={6}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter 6-digit pincode"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#00A896]"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#00A896] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#008577] cursor-pointer"
          >
            Apply
          </button>
        </form>

        {error && (
          <div className="mt-2 rounded-lg bg-rose-50 p-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
            Active Express Cities
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {cities.map((c) => {
              const active = c.name === selectedCity.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleCityPick(c)}
                  className={`flex items-center justify-between rounded-2xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#00A896] bg-[#E6F7F5] text-[#008577]'
                      : 'border-slate-200 hover:border-[#00A896]'
                  }`}
                >
                  <div>
                    <div className="font-display text-sm font-extrabold text-[#0F292E]">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {c.state} • {c.etaHours}
                    </div>
                  </div>
                  {active && <CheckCircle2 className="h-4 w-4 text-[#00A896]" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AccountModalProps {
  open: boolean;
  user: UserProfile | null;
  initialTab: 'orders' | 'subscriptions' | 'jars';
  orders: OrderRecord[];
  subscriptions: SubscriptionRecord[];
  jarBalance: number;
  onClose: () => void;
  onLogout: () => void;
  onSubscriptionUpdated: (sub: SubscriptionRecord) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  user,
  initialTab,
  orders,
  subscriptions,
  jarBalance,
  onClose,
  onLogout,
  onSubscriptionUpdated,
}) => {
  const [tab, setTab] = useState<'orders' | 'subscriptions' | 'jars' | 'security'>(initialTab);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
    setPwMessage('');
    setPwError('');
  }, [initialTab, open]);

  if (!open) return null;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwMessage('');
    setPwSaving(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setPwMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleToggleSub = async (
    sub: SubscriptionRecord,
    nextStatus: 'Active' | 'Paused' | 'Cancelled'
  ) => {
    setUpdatingId(sub.id);
    try {
      const res = await api.updateSubscription(sub.id, { status: nextStatus });
      onSubscriptionUpdated(res.subscription);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[88vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="font-display text-xl font-extrabold text-[#0F292E]">
              {user ? `${user.fullName}'s Account` : 'My Od Roots Portal'}
            </h3>
            <p className="text-xs text-slate-500">
              {user ? `${user.email} • ${user.phone}` : 'Manage orders, subscriptions & GST invoices'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'orders' ? 'bg-[#00A896] text-white' : 'text-slate-600 hover:bg-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" /> My Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('subscriptions')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'subscriptions' ? 'bg-[#00A896] text-white' : 'text-slate-600 hover:bg-white'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" /> Subscriptions ({subscriptions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('jars')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'jars' ? 'bg-[#00A896] text-white' : 'text-slate-600 hover:bg-white'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Jar Balance ({jarBalance})
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              tab === 'security' ? 'bg-[#00A896] text-white' : 'text-slate-600 hover:bg-white'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Change Password
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'orders' &&
            (orders.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No orders placed yet.</p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-display text-sm font-extrabold text-[#0F292E]">
                        {order.id}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-extrabold text-[#008577]">
                        {order.orderStatus || order.status}
                      </span>
                      <a
                        href={api.getInvoicePdfUrl(order.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-[#0F292E] hover:border-[#00A896] hover:text-[#00A896]"
                      >
                        <Download className="h-3.5 w-3.5" /> GST Invoice
                      </a>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    {order.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                  </div>
                  <div className="flex flex-wrap items-center justify-between text-xs border-t border-slate-100 pt-2">
                    <span className="text-slate-500">
                      {order.address}, {order.city} ({order.pincode}) • {order.paymentStatus || order.paymentMethod}
                    </span>
                    <span className="font-display text-sm font-extrabold text-[#0F292E]">
                      ₹{order.total}
                    </span>
                  </div>
                </div>
              ))
            ))}

          {tab === 'subscriptions' &&
            (subscriptions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No active subscriptions yet.</p>
            ) : (
              subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-sm font-extrabold text-[#0F292E]">
                        {sub.quantity} × {sub.productName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {sub.id} • {sub.frequency} ({sub.deliveryDays.join(', ')}) • {sub.durationMonths}M Plan
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        sub.status === 'Active'
                          ? 'bg-[#E6F7F5] text-[#008577]'
                          : sub.status === 'Paused'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div className="text-slate-600">
                      Next Delivery: <strong>{sub.nextDelivery}</strong> ({sub.slot}) • ₹
                      {sub.unitPrice * sub.quantity}/delivery
                    </div>
                    <div className="flex items-center gap-2">
                      {sub.status === 'Active' && (
                        <button
                          type="button"
                          disabled={updatingId === sub.id}
                          onClick={() => handleToggleSub(sub, 'Paused')}
                          className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                        >
                          <Pause className="h-3 w-3" /> Pause
                        </button>
                      )}
                      {sub.status === 'Paused' && (
                        <button
                          type="button"
                          disabled={updatingId === sub.id}
                          onClick={() => handleToggleSub(sub, 'Active')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#00A896] px-3 py-1 font-bold text-white hover:bg-[#008577] cursor-pointer"
                        >
                          <Play className="h-3 w-3" /> Resume
                        </button>
                      )}
                      {sub.status !== 'Cancelled' && (
                        <button
                          type="button"
                          disabled={updatingId === sub.id}
                          onClick={() => handleToggleSub(sub, 'Cancelled')}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <XCircle className="h-3 w-3" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ))}

          {tab === 'jars' && (
            <div className="rounded-2xl border border-teal-100 bg-[#F2FBF9] p-6 space-y-3">
              <div className="font-display text-2xl font-extrabold text-[#0F292E]">
                {jarBalance} Active 20L Jars With You
              </div>
              <p className="text-sm text-slate-600">
                Refundable security deposit held: <strong>₹{jarBalance * 150}</strong>. Hand over
                empty jars to our rider on your next order or schedule a pickup in the{' '}
                <strong>Greener Promise</strong> section for an instant refund.
              </p>
            </div>
          )}

          {tab === 'security' && (
            <form onSubmit={handleChangePassword} className="max-w-md space-y-3.5 rounded-2xl border border-slate-200 p-5">
              <div className="font-display text-base font-extrabold text-[#0F292E]">
                Update Your Password
              </div>
              {pwMessage && (
                <div className="rounded-xl bg-[#E6F7F5] p-3 text-xs font-semibold text-[#008577]">
                  {pwMessage}
                </div>
              )}
              {pwError && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  {pwError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700">Current Password *</label>
                <input
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#00A896]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">New Password *</label>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#00A896]"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="rounded-full bg-[#00A896] px-6 py-2.5 text-xs font-extrabold text-white hover:bg-[#008577] disabled:opacity-60 cursor-pointer"
              >
                {pwSaving ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
