import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { ServiceabilityResult } from '../types';

interface HeroSectionProps {
  pincode: string;
  serviceInfo: ServiceabilityResult | null;
  onCheckPincode: (pin: string) => Promise<void>;
  onNavigateSection: (id: string, category?: string) => void;
}

const SLIDES = [
  {
    id: 'pure-hydration',
    tag: 'OD ROOTS @ DOORSTEP',
    title: 'Pure Mineral Hydration, Delivered Direct From Our Plant.',
    subtitle:
      'From 200ml event packs to 20L sanitized home jars—every drop passes our 10-step purification and 90 quality checks before reaching your doorstep.',
    ctaPrimary: { label: 'Shop All Bottles', target: 'products', category: 'All' },
    ctaSecondary: { label: 'Subscribe & Save 15%', target: 'subscriptions' },
    bgClass: 'from-[#E6F7F5] via-[#F2FBF9] to-white',
    badgeText: 'BIS IS:14543 & FSSAI Certified',
  },
  {
    id: 'doorstep-20l',
    tag: 'SAVE UP TO 15% MONTHLY',
    title: 'Never Run Out of Drinking Water Again With Smart 20L Plans.',
    subtitle:
      'Schedule daily, alternate-day, or weekly deliveries Monday through Saturday. Pause, skip, or reschedule anytime with zero cancellation fees.',
    ctaPrimary: { label: 'Build Subscription Plan', target: 'subscriptions' },
    ctaSecondary: { label: 'Order 20L Jars Now', target: 'products', category: '20L Jars' },
    bgClass: 'from-[#DCF5F1] via-[#EEFAF8] to-white',
    badgeText: 'Zero-Contact 7-Stage Sanitized Jars',
  },
  {
    id: 'custom-packaging',
    tag: 'OD ROOTS PACKAGING STUDIO',
    title: 'Custom Branded Water Bottles for Hotels, Weddings & Corporates.',
    subtitle:
      'Showcase your brand logo on crystal-clear 200ml, 500ml, or 750ml Od Roots glass & PET bottles with waterproof BOPP labels and pan-India dispatch.',
    ctaPrimary: { label: 'Request Custom Quote', target: 'bulk-packaging' },
    ctaSecondary: { label: 'Explore Spring Glass', target: 'products', category: 'Spring Water' },
    bgClass: 'from-[#E4F4F9] via-[#F1FAF8] to-white',
    badgeText: 'MOQ Starting 10 Cases • 48h Artwork Proof',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  pincode,
  serviceInfo,
  onCheckPincode,
  onNavigateSection,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [pinInput, setPinInput] = useState(pincode);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setPinInput(pincode);
  }, [pincode]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const slide = SLIDES[activeSlide];

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setChecking(true);
    try {
      await onCheckPincode(pinInput.trim());
    } finally {
      setChecking(false);
    }
  };

  return (
    <section id="hero" className={`relative overflow-hidden bg-gradient-to-br ${slide.bgClass} transition-colors duration-500`}>
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-12 md:pt-12 md:pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#008577] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#00A896]" />
              <span>{slide.tag}</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600 font-semibold">{slide.badgeText}</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F292E] sm:text-5xl lg:text-[52px] lg:leading-[1.12]">
              {slide.title}
            </h1>

            <p className="max-w-2xl text-base text-slate-600 sm:text-lg leading-relaxed">
              {slide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateSection(slide.ctaPrimary.target, slide.ctaPrimary.category)}
                className="inline-flex items-center gap-2 rounded-full bg-[#00A896] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition hover:bg-[#008577] cursor-pointer"
              >
                {slide.ctaPrimary.label}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection(slide.ctaSecondary.target, slide.ctaSecondary.category)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#0F292E] transition hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
              >
                {slide.ctaSecondary.label}
              </button>
            </div>

            {/* Trust Stats Strip */}
            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-teal-100/80">
              <div>
                <div className="font-display text-xl font-extrabold text-[#0F292E]">10-Step</div>
                <div className="text-xs font-medium text-slate-500">Purification Process</div>
              </div>
              <div>
                <div className="font-display text-xl font-extrabold text-[#0F292E]">90 Checks</div>
                <div className="text-xs font-medium text-slate-500">Hourly Lab Quality</div>
              </div>
              <div>
                <div className="font-display text-xl font-extrabold text-[#0F292E]">2–4 Hrs</div>
                <div className="text-xs font-medium text-slate-500">Express City Dispatch</div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none rounded-3xl bg-white/70 p-4 shadow-xl shadow-teal-900/5 ring-1 ring-teal-100 backdrop-blur">
              <img
                src="/images/hero-water.svg"
                alt="Od Roots Mineral Water Range"
                className="w-full h-auto rounded-2xl"
              />
              {/* Floating Quality Card */}
              <div className="absolute -bottom-4 left-4 right-4 sm:left-6 sm:right-auto rounded-2xl bg-white p-3.5 shadow-lg ring-1 ring-slate-100 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#00A896]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#0F292E]">
                    Balanced Mineral Profile
                  </div>
                  <div className="text-[11px] text-slate-500">
                    pH 7.4 • TDS 75 mg/L • Ca & Mg Enriched
                  </div>
                </div>
              </div>
            </div>

            {/* Slide Controls */}
            <div className="mt-8 flex items-center justify-center gap-3 lg:justify-end">
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1.5">
                {SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide ? 'w-8 bg-[#00A896]' : 'w-2 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev + 1) % SLIDES.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Pincode Serviceability Quick Bar (Bisleri style) */}
        <div className="mt-10 rounded-2xl border border-teal-100 bg-white p-4 shadow-md shadow-teal-900/5 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start sm:items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#00A896]">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-extrabold text-[#0F292E] sm:text-base">
                  Check Doorstep Delivery Availability in Your Area
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {serviceInfo?.serviceable ? (
                    <span className="inline-flex items-center gap-1 text-[#008577] font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {serviceInfo.message} (ETA: {serviceInfo.eta})
                    </span>
                  ) : (
                    <span>Enter your 6-digit pincode to confirm express delivery slots & hub.</span>
                  )}
                </p>
              </div>
            </div>

            <form onSubmit={handlePinSubmit} className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit pincode"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-800 outline-none focus:border-[#00A896] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={checking}
                className="rounded-xl bg-[#0F292E] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#00A896] disabled:opacity-60 cursor-pointer"
              >
                {checking ? 'Checking...' : 'Check'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
