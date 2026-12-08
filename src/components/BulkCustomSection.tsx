import React, { useState } from 'react';
import { Building2, CheckCircle2, Palette, Sparkles } from 'lucide-react';
import { api } from '../api';
import type { BulkInquiryRecord, CityInfo } from '../types';

interface BulkCustomSectionProps {
  selectedCity: CityInfo;
}

export const BulkCustomSection: React.FC<BulkCustomSectionProps> = ({ selectedCity }) => {
  const [inquiryType, setInquiryType] = useState('Custom Label Bottling');
  const [companyName, setCompanyName] = useState('Odyssey Grand Hotel');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState(selectedCity.name);
  const [monthlyCases, setMonthlyCases] = useState(50);
  const [bottleSize, setBottleSize] = useState('500ml');
  const [customBranding, setCustomBranding] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<BulkInquiryRecord | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createBulkInquiry({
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
      });
      setSubmitted(res.inquiry);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="bulk-packaging" className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          {/* Left Custom Label Live Preview */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F5] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#008577]">
              <Palette className="h-3.5 w-3.5" /> Od Roots Packaging Studio &amp; B2B
            </span>
            <h2 className="font-display text-3xl font-extrabold text-[#0F292E] sm:text-4xl">
              Bulk Supply &amp; Custom Branded Bottle Packaging
            </h2>
            <p className="text-sm text-slate-600 sm:text-base leading-relaxed">
              Elevate your hotel, restaurant, corporate office, or wedding with custom-labeled{' '}
              <strong>Od Roots</strong> water bottles—or partner with us as an authorized regional
              distributor.
            </p>

            {/* Live Bottle Label Preview */}
            <div className="rounded-3xl border border-teal-100 bg-gradient-to-br from-[#F0FBF9] to-white p-6 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-[#008577] mb-3">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> Live Custom Label Preview
                </span>
                <span>{bottleSize} Format</span>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative flex h-48 w-28 shrink-0 flex-col items-center justify-center rounded-3xl border-2 border-[#008577] bg-gradient-to-b from-[#D7F8F3] to-[#91E7DC] p-2 shadow-inner">
                  <div className="absolute -top-3 h-5 w-10 rounded-md bg-[#00A896] shadow-xs" />
                  <div className="w-full rounded-xl border border-[#00A896] bg-white px-2 py-3 text-center shadow-xs">
                    <div className="text-[9px] font-bold uppercase tracking-widest text-[#00A896]">
                      Bottled By Od Roots
                    </div>
                    <div className="mt-1 font-display text-xs font-extrabold text-[#0F292E] break-words leading-tight">
                      {companyName || 'Your Brand'}
                    </div>
                    <div className="mt-1 text-[9px] font-semibold text-slate-500">
                      {bottleSize} • Pure Mineral
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="font-display text-sm font-extrabold text-[#0F292E]">
                    What You Get:
                  </div>
                  <p>• Waterproof glossy or matte BOPP custom wrap label</p>
                  <p>• Low MOQ starting at 10 cases (240 bottles)</p>
                  <p>• Free 48-hour digital label mockup before printing</p>
                  <p>• Dedicated territory manager &amp; GST billing</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right B2B & Custom Quote Form */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
            {submitted ? (
              <div className="space-y-4 py-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F7F5] text-[#00A896]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#00A896]">
                  Reference: {submitted.id}
                </div>
                <h3 className="font-display text-2xl font-extrabold text-[#0F292E]">
                  Bulk &amp; Packaging Request Received!
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Thank you, <strong>{submitted.contactName}</strong>. Our Od Roots B2B desk for{' '}
                  <strong>{submitted.city}</strong> will reach out on <strong>{submitted.phone}</strong>{' '}
                  with wholesale pricing and label mockups.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="rounded-full bg-[#00A896] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
                  <Building2 className="h-5 w-5 text-[#00A896]" />
                  <h3 className="font-display text-xl font-extrabold text-[#0F292E]">
                    Request Wholesale / Custom Packaging Quote
                  </h3>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Requirement Type</label>
                    <select
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#00A896]"
                    >
                      <option>Custom Label Bottling</option>
                      <option>Corporate Office Supply (20L / 500ml)</option>
                      <option>Wedding &amp; Event Hydration</option>
                      <option>Hotels, Cafes &amp; HoReCa</option>
                      <option>Authorized Distributorship</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Brand / Company / Event Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g., Grand Palace Hotel"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Contact Person *</label>
                    <input
                      required
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full Name"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Phone *</label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">City *</label>
                    <input
                      required
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Bottle Format</label>
                    <select
                      value={bottleSize}
                      onChange={(e) => setBottleSize(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    >
                      <option value="200ml">200ml Mini (48/case)</option>
                      <option value="300ml">300ml Event (30/case)</option>
                      <option value="500ml">500ml Standard (24/case)</option>
                      <option value="750ml Glass">750ml Spring Glass</option>
                      <option value="1L">1 Litre (12/case)</option>
                      <option value="20L Jar">20L Dispenser Jars</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Monthly Volume (Cases)</label>
                    <input
                      type="number"
                      min={10}
                      value={monthlyCases}
                      onChange={(e) => setMonthlyCases(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-[#00A896]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Work Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="procurement@company.com"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A896]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customBranding}
                    onChange={(e) => setCustomBranding(e.target.checked)}
                    className="h-4 w-4 accent-[#00A896]"
                  />
                  Include custom logo label design &amp; waterproof BOPP printing
                </label>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share event dates, delivery frequency, or custom label requirements..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#00A896]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#0F292E] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#00A896] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting Inquiry...' : 'Get Wholesale & Custom Quote'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
