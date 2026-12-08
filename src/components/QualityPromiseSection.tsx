import React, { useState } from 'react';
import { Award, CheckCircle2, FlaskConical, Microscope, ShieldCheck } from 'lucide-react';
import type { PurificationStep } from '../types';

interface QualityPromiseSectionProps {
  steps: PurificationStep[];
}

export const QualityPromiseSection: React.FC<QualityPromiseSectionProps> = ({ steps }) => {
  const [activeStep, setActiveStep] = useState(1);

  const currentStep = steps.find((s) => s.step === activeStep) || steps[0];

  return (
    <section id="promise-of-10" className="bg-[#0F292E] py-16 text-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#00D2B8]">
              <ShieldCheck className="h-4 w-4" /> The Od Roots Promise of 10
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
              10-Step Purification &amp; 90 Quality Tests
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
              Click any stage below to inspect how Od Roots transforms source water into crisp,
              mineral-balanced drinking water under BIS IS:14543 &amp; FSSAI cleanroom standards.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs">
              <div className="text-teal-300 font-bold">Target pH</div>
              <div className="font-display text-lg font-extrabold">7.2 – 7.6</div>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs">
              <div className="text-teal-300 font-bold">Balanced TDS</div>
              <div className="font-display text-lg font-extrabold">65–95 mg/L</div>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-xs">
              <div className="text-teal-300 font-bold">Lab Checks</div>
              <div className="font-display text-lg font-extrabold">90 / Batch</div>
            </div>
          </div>
        </div>

        {/* Interactive 10 Steps */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {steps.map((s) => {
              const active = s.step === activeStep;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveStep(s.step)}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#00D2B8] bg-[#00A896] text-white shadow-lg shadow-teal-500/20'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-teal-400/50 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold opacity-80">
                      STAGE {String(s.step).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-2 font-display text-xs font-bold leading-snug line-clamp-2">
                    {s.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Card */}
          {currentStep && (
            <div className="lg:col-span-5 rounded-3xl border border-teal-400/30 bg-gradient-to-br from-[#13383F] to-[#0B2024] p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#00A896]/20 px-3 py-1 text-xs font-extrabold text-[#00D2B8]">
                  STAGE {currentStep.step} OF 10
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-teal-200">
                  {currentStep.metric}
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-extrabold text-white">
                {currentStep.title}
              </h3>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                {currentStep.detail}
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-xs">
                <div className="flex items-center gap-2 text-teal-200">
                  <FlaskConical className="h-4 w-4 shrink-0 text-[#00D2B8]" />
                  <span>Zero Bromate</span>
                </div>
                <div className="flex items-center gap-2 text-teal-200">
                  <Microscope className="h-4 w-4 shrink-0 text-[#00D2B8]" />
                  <span>Micro-Tested</span>
                </div>
                <div className="flex items-center gap-2 text-teal-200">
                  <Award className="h-4 w-4 shrink-0 text-[#00D2B8]" />
                  <span>BIS Certified</span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2.5 text-xs text-slate-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00D2B8]" />
                <span>Every bottle carries a laser-etched batch code &amp; plant stamp.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
