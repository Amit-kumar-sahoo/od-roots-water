import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Droplets, Mail, Phone } from 'lucide-react';
import { api } from '../api';

interface FooterProps {
  onNavigateSection: (id: string, category?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateSection }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await api.subscribeNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch {
      // ignore invalid email
    }
  };

  return (
    <footer className="bg-[#0B2024] text-slate-300 pt-14 pb-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00A896] text-white">
                <Droplets className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-xl font-extrabold text-white leading-none">
                  Od <span className="text-[#00D2B8]">Roots</span>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300 mt-0.5">
                  Rooted in Purity
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Od Roots Beverages &amp; Packaging Pvt. Ltd. delivers mineral-balanced packaged
              drinking water, mountain spring glass bottles, sparkling beverages, and custom
              private-label bottle packaging across India.
            </p>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-teal-200">
                <Phone className="h-3.5 w-3.5" /> 1800-120-ROOT (7668) • Mon–Sat, 7 AM – 9 PM
              </div>
              <div className="flex items-center gap-2 text-teal-200">
                <Mail className="h-3.5 w-3.5" /> care@odroots.in
              </div>
            </div>
          </div>

          {/* About Us */}
          <div className="lg:col-span-2 space-y-2.5 text-xs">
            <h4 className="font-display text-sm font-extrabold text-white">About Od Roots</h4>
            <ul className="space-y-2">
              <li>
                <button type="button" onClick={() => onNavigateSection('promise-of-10')} className="hover:text-[#00D2B8] cursor-pointer">
                  The Promise of 10
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('promise-of-10')} className="hover:text-[#00D2B8] cursor-pointer">
                  90 Quality Checks
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('greener-promise')} className="hover:text-[#00D2B8] cursor-pointer">
                  Bottles for Earth
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('newsroom')} className="hover:text-[#00D2B8] cursor-pointer">
                  Hydration Journal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('bulk-packaging')} className="hover:text-[#00D2B8] cursor-pointer">
                  Become a Distributor
                </button>
              </li>
            </ul>
          </div>

          {/* Brands */}
          <div className="lg:col-span-3 space-y-2.5 text-xs">
            <h4 className="font-display text-sm font-extrabold text-white">Our Products</h4>
            <ul className="space-y-2">
              <li>
                <button type="button" onClick={() => onNavigateSection('products', '20L Jars')} className="hover:text-[#00D2B8] cursor-pointer">
                  Od Roots 20L Water Jars
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('products', 'Mineral Water')} className="hover:text-[#00D2B8] cursor-pointer">
                  Mineral Bottles (200ml – 5L)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('products', 'Spring Water')} className="hover:text-[#00D2B8] cursor-pointer">
                  Od Roots Reserve Spring Glass
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('products', 'Soda & Mixers')} className="hover:text-[#00D2B8] cursor-pointer">
                  Club Soda &amp; Flavored Fizz
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('bulk-packaging')} className="hover:text-[#00D2B8] cursor-pointer">
                  Custom Label Bottle Studio
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3 space-y-3 text-xs">
            <h4 className="font-display text-sm font-extrabold text-white">
              Subscribe to Hydration Updates
            </h4>
            <p className="text-slate-400">
              Get seasonal subscription offers, plant quality reports, and recycling milestones.
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 rounded-xl bg-[#00A896]/20 p-3 text-teal-200 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>You are subscribed to Od Roots updates!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-400 outline-none focus:border-[#00D2B8]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#00A896] px-4 py-2 text-xs font-bold text-white hover:bg-[#008577] cursor-pointer"
                >
                  Join
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Consumer Caution Notice (like Bisleri's anti-fraud disclaimer) */}
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-[11px] text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>
            <strong>Consumer Caution:</strong> Od Roots never charges upfront registration fees for
            dealerships or jobs via personal UPI accounts. Always verify official communication from{' '}
            <code>@odroots.in</code> or call <strong>1800-120-7668</strong>.
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div>© {new Date().getFullYear()} Od Roots Beverages &amp; Packaging Pvt. Ltd. All rights reserved.</div>
          <div className="flex gap-4">
            <span>BIS IS:14543 Certified</span>
            <span>•</span>
            <span>FSSAI Lic. 12026000001847</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
