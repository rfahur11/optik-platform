import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Glasses, ShieldCheck, Eye, MapPin, Ruler } from "lucide-react";
import { LOCALE_COOKIE_NAME, normalizeLocale, translations } from "@/lib/i18n";

export default async function HomePage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
  const copy = translations[locale].home;

  return (
    <main className="bg-[#FAF8F5] text-[#1C2420]">
      <section className="border-b border-[#E5DDD0] bg-[#FAF8F5]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#14532D]">
              {copy.eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#133C2D] sm:text-5xl">
              {copy.headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#5C635E]">
              {copy.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/frames"
                className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-3 text-sm font-semibold text-[#FAF8F5] transition-colors hover:bg-[#133C2D]"
              >
                {copy.ctaFrames}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact-lenses"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6CDC0] bg-[#F5EFE6] px-5 py-3 text-sm font-semibold text-[#133C2D] transition-colors hover:bg-[#EAE1D3]"
              >
                {copy.ctaContactLens}
              </Link>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6]/70 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" />
              <div>
                <p className="text-sm font-semibold text-[#133C2D]">{copy.trustBadge1Title}</p>
                <p className="mt-0.5 text-xs text-[#5C635E]">{copy.trustBadge1Sub}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6]/70 p-4">
              <Ruler className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" />
              <div>
                <p className="text-sm font-semibold text-[#133C2D]">{copy.trustBadge2Title}</p>
                <p className="mt-0.5 text-xs text-[#5C635E]">{copy.trustBadge2Sub}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-[#E5DDD0] bg-[#F5EFE6]/70 p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" />
              <div>
                <p className="text-sm font-semibold text-[#133C2D]">{copy.trustBadge3Title}</p>
                <p className="mt-0.5 text-xs text-[#5C635E]">{copy.trustBadge3Sub}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-xl font-semibold text-[#133C2D]">{copy.sectionTitle}</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5DDD0] bg-white p-6">
            <Glasses className="h-6 w-6 text-[#14532D]" />
            <h3 className="mt-4 font-semibold text-[#133C2D]">{copy.step1Title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#5C635E]">{copy.step1Desc}</p>
          </div>
          <div className="rounded-xl border border-[#E5DDD0] bg-white p-6">
            <Eye className="h-6 w-6 text-[#14532D]" />
            <h3 className="mt-4 font-semibold text-[#133C2D]">{copy.step2Title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#5C635E]">{copy.step2Desc}</p>
          </div>
          <div className="rounded-xl border border-[#E5DDD0] bg-white p-6">
            <ShieldCheck className="h-6 w-6 text-[#14532D]" />
            <h3 className="mt-4 font-semibold text-[#133C2D]">{copy.step3Title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#5C635E]">{copy.step3Desc}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-[#E5DDD0] bg-[#F5EFE6] py-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3">
            <Eye className="h-5 w-5 text-[#14532D]" />
            <p className="text-sm font-medium text-[#1C2420]">{copy.trackerBanner}</p>
          </div>
          <Link
            href="/orders/track"
            className="rounded-lg border border-[#14532D] bg-white px-4 py-2 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-[#FAF8F5]"
          >
            {copy.trackerAction}
          </Link>
        </div>
      </section>
    </main>
  );
}
