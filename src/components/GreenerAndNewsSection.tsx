import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Leaf,
  Recycle,
  RefreshCw,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { JournalArticle, UserProfile } from '../types';

interface GreenerAndNewsSectionProps {
  user: UserProfile | null;
  articles: JournalArticle[];
  jarBalance: number;
  onRequireAuth: () => void;
  onJarReturned: (newBalance: number) => void;
}

const FAQS = [
  {
    q: 'How does the ₹150 refundable 20L jar security deposit work?',
    a: 'If you are ordering a 20L Od Roots jar for the first time without an empty jar to exchange, a ₹150 refundable deposit per jar applies. On repeat deliveries, hand over your empty Od Roots jar to pay zero deposit. When you discontinue, schedule a pickup below for a full refund.',
  },
  {
    q: 'Can I pause, skip, or change my subscription delivery schedule?',
    a: 'Yes! Log in and open your Account → Subscriptions anytime to pause your plan while away, resume deliveries, or cancel with zero penalties.',
  },
  {
    q: 'Do you deliver on Sundays and public holidays?',
    a: 'Our doorstep delivery routes operate Monday through Saturday across morning, mid-day, and evening slots. Subscriptions automatically skip Sundays and roll to Monday.',
  },
  {
    q: 'What is the minimum order for custom-labeled Od Roots bottles?',
    a: 'Custom private-label bottles (200ml, 500ml, or 750ml glass) start at just 10 cases (240 bottles) with a 48-hour digital artwork proof.',
  },
];

export const GreenerAndNewsSection: React.FC<GreenerAndNewsSectionProps> = ({
  user,
  articles,
  jarBalance,
  onRequireAuth,
  onJarReturned,
}) => {
  const [jarCount, setJarCount] = useState(1);
  const [pickupAddress, setPickupAddress] = useState(user?.defaultAddress || '');
  const [pickupPhone, setPickupPhone] = useState(user?.phone || '');
  const [pickupSlot, setPickupSlot] = useState('Morning (7 AM – 10 AM)');
  const [jarLoading, setJarLoading] = useState(false);
  const [jarSuccess, setJarSuccess] = useState<string | null>(null);
  const [jarError, setJarError] = useState('');

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeArticle, setActiveArticle] = useState<JournalArticle | null>(null);

  useEffect(() => {
    if (user) {
      setPickupAddress((prev) => prev || user.defaultAddress);
      setPickupPhone((prev) => prev || user.phone);
    }
  }, [user]);

  const handleJarPickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setJarError('');
    setJarLoading(true);
    try {
      const res = await api.scheduleJarReturn({
        jarCount,
        address: pickupAddress,
        phone: pickupPhone,
        pickupSlot,
      });
      onJarReturned(res.jarBalance);
      setJarSuccess(
        `Pickup ${res.jarReturn.id} scheduled! Estimated deposit refund: ₹${res.jarReturn.estimatedRefund}.`
      );
      setPickupAddress('');
    } catch (err) {
      setJarError(err instanceof Error ? err.message : 'Unable to schedule pickup.');
    } finally {
      setJarLoading(false);
    }
  };

  return (
    <>
      <section id="greener-promise" className="bg-[#F2FBF9] py-16 border-y border-teal-100/70">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                <Leaf className="h-3.5 w-3.5" /> Od Roots Greener Promise
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#0F292E] sm:text-4xl">
                Bottles for Earth: 100% Recyclable &amp; Circular Refills
              </h2>
              <p className="text-sm text-slate-600 sm:text-base leading-relaxed">
                Every Od Roots PET bottle is engineered with lightweight food-grade rPET-ready resin
                and collected back through our partner plastic recovery network. Meanwhile, our
                20L dispenser jars complete up to 60 sanitized refill loops.
              </p>

              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl bg-white p-4 shadow-xs border border-teal-100">
                  <Recycle className="h-6 w-6 text-[#00A896]" />
                  <div className="mt-2 font-display text-2xl font-extrabold text-[#0F292E]">95%</div>
                  <div className="text-xs text-slate-500">PET Recovery Rate</div>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-xs border border-teal-100">
                  <RefreshCw className="h-6 w-6 text-[#00A896]" />
                  <div className="mt-2 font-display text-2xl font-extrabold text-[#0F292E]">60×</div>
                  <div className="text-xs text-slate-500">20L Jar Reuse Cycles</div>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-xs border border-teal-100">
                  <Leaf className="h-6 w-6 text-[#00A896]" />
                  <div className="mt-2 font-display text-2xl font-extrabold text-[#0F292E]">100%</div>
                  <div className="text-xs text-slate-500">BPA-Free Packaging</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl border border-teal-100 bg-white p-6 shadow-lg shadow-teal-900/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#0F292E]">
                    Schedule Empty 20L Jar Return
                  </h3>
                  <p className="text-xs text-slate-500">
                    Active Jar Balance: <strong>{jarBalance} Jars</strong>
                  </p>
                </div>
                <span className="rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-extrabold text-[#008577]">
                  ₹150 / Jar
                </span>
              </div>

              {jarSuccess ? (
                <div className="mt-4 space-y-3 rounded-2xl bg-[#E6F7F5] p-4 text-sm text-[#008577]">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Pickup Confirmed</span>
                  </div>
                  <p className="text-xs">{jarSuccess}</p>
                  <button
                    type="button"
                    onClick={() => setJarSuccess(null)}
                    className="rounded-full bg-[#00A896] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Schedule Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleJarPickup} className="mt-4 space-y-3">
                  {jarError && (
                    <div className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
                      {jarError}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Empty Jars</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={jarCount}
                        onChange={(e) => setJarCount(Math.max(1, Number(e.target.value)))}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#00A896]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Pickup Slot</label>
                      <select
                        value={pickupSlot}
                        onChange={(e) => setPickupSlot(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-[#00A896]"
                      >
                        <option>Morning (7 AM – 10 AM)</option>
                        <option>Mid-Day (11 AM – 2 PM)</option>
                        <option>Evening (4 PM – 8 PM)</option>
                      </select>
                    </div>
                  </div>
                  <input
                    required
                    type="tel"
                    value={pickupPhone}
                    onChange={(e) => setPickupPhone(e.target.value)}
                    placeholder="Registered Mobile Number *"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#00A896]"
                  />
                  <input
                    required
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="Pickup Address *"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#00A896]"
                  />
                  <button
                    type="submit"
                    disabled={jarLoading}
                    className="w-full rounded-full bg-[#00A896] py-2.5 text-sm font-bold text-white hover:bg-[#008577] disabled:opacity-60 cursor-pointer"
                  >
                    {!user
                      ? 'Sign In to Schedule Return'
                      : jarLoading
                      ? 'Scheduling...'
                      : `Schedule Pickup & Refund ₹${jarCount * 150}`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="newsroom" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#00A896]">
              <BookOpen className="h-3.5 w-3.5" /> Hydration Journal &amp; News Room
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-[#0F292E]">
              Water Science, Sustainability &amp; Updates
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {articles.map((art) => (
              <article
                key={art.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-slate-50/70 p-6 transition hover:border-teal-200 hover:bg-white hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#008577]">
                    <span className="rounded-full bg-[#E6F7F5] px-2.5 py-0.5">{art.tag}</span>
                    <span className="text-slate-400">
                      {art.date} • {art.readTime}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-extrabold text-[#0F292E] leading-snug">
                    {art.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{art.excerpt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArticle(art)}
                  className="mt-5 text-left text-xs font-extrabold uppercase tracking-wider text-[#00A896] hover:text-[#0F292E] cursor-pointer"
                >
                  Read Full Article →
                </button>
              </article>
            ))}
          </div>

          <div className="mt-16 rounded-3xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8">
            <h3 className="font-display text-2xl font-extrabold text-[#0F292E]">
              Frequently Asked Questions
            </h3>
            <div className="mt-5 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-[#0F292E] sm:text-base cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#00A896] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {activeArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-extrabold text-[#008577]">
              {activeArticle.tag} • {activeArticle.date}
            </span>
            <h3 className="mt-3 font-display text-2xl font-extrabold text-[#0F292E]">
              {activeArticle.title}
            </h3>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{activeArticle.content}</p>
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              className="mt-6 rounded-full bg-[#00A896] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
