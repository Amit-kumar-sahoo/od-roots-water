import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Repeat, Shield } from 'lucide-react';
import { api } from '../api';
import type { CityInfo, Product, SubscriptionRecord, UserProfile } from '../types';

interface SubscriptionSectionProps {
  user: UserProfile | null;
  products: Product[];
  selectedCity: CityInfo;
  pincode: string;
  onRequireAuth: () => void;
  onSubscriptionCreated: (sub: SubscriptionRecord) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FREQUENCIES = ['Daily (Mon–Sat)', 'Alternate Days', 'Weekly', 'Custom Days'];
const DURATIONS = [1, 3, 6, 12];

export const SubscriptionSection: React.FC<SubscriptionSectionProps> = ({
  user,
  products,
  selectedCity,
  pincode,
  onRequireAuth,
  onSubscriptionCreated,
}) => {
  const subscribableProducts = useMemo(
    () => products.filter((p) => p.subscribable),
    [products]
  );

  const [productId, setProductId] = useState('od-mineral-20l');
  const [quantity, setQuantity] = useState(2);
  const [frequency, setFrequency] = useState('Alternate Days');
  const [durationMonths, setDurationMonths] = useState(3);
  const [deliveryDays, setDeliveryDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [slot, setSlot] = useState('Morning (7 AM – 10 AM)');
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.defaultAddress || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdSub, setCreatedSub] = useState<SubscriptionRecord | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setPhone((prev) => prev || user.phone);
      setAddress((prev) => prev || user.defaultAddress);
    }
  }, [user]);

  const selectedProduct =
    subscribableProducts.find((p) => p.id === productId) || subscribableProducts[0];

  const toggleDay = (day: string) => {
    setDeliveryDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handleFrequencyChange = (freq: string) => {
    setFrequency(freq);
    if (freq === 'Daily (Mon–Sat)') setDeliveryDays(WEEKDAYS);
    if (freq === 'Alternate Days') setDeliveryDays(['Mon', 'Wed', 'Fri']);
    if (freq === 'Weekly') setDeliveryDays(['Mon']);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!selectedProduct) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createSubscription({
        productId: selectedProduct.id,
        quantity,
        frequency,
        durationMonths,
        deliveryDays,
        slot,
        city: selectedCity.name,
        pincode,
        address,
        customerName,
        phone,
      });
      setCreatedSub(res.subscription);
      onSubscriptionCreated(res.subscription);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start subscription.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedProduct) return null;

  const perDeliveryTotal = selectedProduct.subscriptionPrice * quantity;
  const savingsPerDelivery = (selectedProduct.price - selectedProduct.subscriptionPrice) * quantity;

  return (
    <section
      id="subscriptions"
      className="bg-gradient-to-b from-[#F2FBF9] to-white py-16 border-y border-teal-100/70"
    >
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-10 lg:grid-cols-12 items-start">
          {/* Left Explainer */}
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F5] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#008577]">
              <Repeat className="h-3.5 w-3.5" /> Od Roots @ Doorstep
            </span>
            <h2 className="font-display text-3xl font-extrabold text-[#0F292E] sm:text-4xl">
              Subscribe &amp; Save 15% on Every Hydration Refill
            </h2>
            <p className="text-sm text-slate-600 sm:text-base leading-relaxed">
              Automate your home or office drinking water supply with flexible Mon–Sat schedules.
              Pause when travelling, change bottle counts anytime, and enjoy priority morning slots.
            </p>

            <div className="space-y-3.5">
              {[
                {
                  icon: Calendar,
                  title: '1, 3, 6 & 12 Month Flexible Plans',
                  desc: 'Zero lock-in. Pause, skip a date, or reschedule anytime from your Account.',
                },
                {
                  icon: Clock,
                  title: 'Fixed Morning, Mid-Day & Evening Slots',
                  desc: 'Dedicated route riders deliver Monday–Saturday (Sundays off).',
                },
                {
                  icon: Shield,
                  title: 'Automated Empty Jar Exchange',
                  desc: '20L jars are sanitized through our 7-stage hot wash & ozone tunnel.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex gap-3.5 rounded-2xl border border-teal-100 bg-white p-4 shadow-xs"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#00A896]">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#0F292E]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Live Configurator */}
          <div className="lg:col-span-7 rounded-3xl border border-teal-100 bg-white p-6 shadow-xl shadow-teal-900/5 sm:p-8">
            {createdSub ? (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F7F5] text-[#00A896]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#00A896]">
                  Plan ID: {createdSub.id}
                </div>
                <h3 className="font-display text-2xl font-extrabold text-[#0F292E]">
                  Subscription Activated!
                </h3>
                <p className="text-sm text-slate-600">
                  {createdSub.quantity} × <strong>{createdSub.productName}</strong> ({createdSub.frequency}) starting{' '}
                  <strong>{createdSub.nextDelivery}</strong> in the {createdSub.slot} slot.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setCreatedSub(null)}
                    className="rounded-full bg-[#00A896] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#008577] cursor-pointer"
                  >
                    Create Another Plan
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-[#0F292E]">
                      Build Your Doorstep Plan
                    </h3>
                    <p className="text-xs text-slate-500">
                      Delivering to {selectedCity.name} ({pincode})
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-extrabold text-[#00A896]">
                      ₹{perDeliveryTotal}
                      <span className="text-xs font-semibold text-slate-500"> / delivery</span>
                    </div>
                    <div className="text-[11px] font-bold text-[#008577]">
                      You save ₹{savingsPerDelivery} per delivery
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">Select Product</label>
                    <select
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F292E] outline-none focus:border-[#00A896] focus:bg-white"
                    >
                      {subscribableProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.subscriptionPrice}/pack (MRP ₹{p.mrp})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Qty / Delivery</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#0F292E] outline-none focus:border-[#00A896] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Delivery Frequency</label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {FREQUENCIES.map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => handleFrequencyChange(freq)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                            frequency === freq
                              ? 'border-[#00A896] bg-[#E6F7F5] text-[#008577]'
                              : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Plan Duration</label>
                    <div className="mt-1.5 grid grid-cols-4 gap-2">
                      {DURATIONS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDurationMonths(m)}
                          className={`rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                            durationMonths === m
                              ? 'border-[#00A896] bg-[#E6F7F5] text-[#008577]'
                              : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {m}M
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Active Delivery Days (Mon–Sat)
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const active = deliveryDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            setFrequency('Custom Days');
                            toggleDay(day);
                          }}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                            active
                              ? 'bg-[#0F292E] text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                  />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile Number *"
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                  />
                  <select
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                  >
                    <option>Morning (7 AM – 10 AM)</option>
                    <option>Mid-Day (11 AM – 2 PM)</option>
                    <option>Evening (4 PM – 8 PM)</option>
                  </select>
                </div>

                <input
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={`Complete Delivery Address in ${selectedCity.name} (${pincode}) *`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#00A896] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-teal-600/20 transition hover:bg-[#008577] disabled:opacity-60 cursor-pointer"
                >
                  {!user
                    ? 'Sign In to Start Subscription'
                    : submitting
                    ? 'Activating Subscription...'
                    : `Start ${durationMonths}-Month Subscription (₹${perDeliveryTotal}/delivery)`}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
