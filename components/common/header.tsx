
import {
  Award,
  BadgeCheck,
  Clock3,
  GraduationCap,
  Users,
  Gavel,
  Presentation,
  Trophy,
  FileText,
  Sparkles,
  ArrowDownToLine,
} from "lucide-react";

const AVAILABLE_CERTIFICATES = [
  {
    title: "Faculty Participation",
    description: "Certificate of participation for faculty members.",
    icon: GraduationCap,
  },
  {
    title: "Delegate Participation",
    description: "Certificate of participation for registered delegates.",
    icon: Users,
  },
];

const COMING_SOON_CERTIFICATES = [
  {
    title: "Faculty – AROI (ICRO) ADCO Pre-Conference Workshop",
    icon: GraduationCap,
  },
  {
    title: "Delegate – AROI (ICRO) ADCO Pre-Conference Workshop",
    icon: Users,
  },
  {
    title: "Judge – Oral & Poster",
    icon: Gavel,
  },
  {
    title: "Faculty – Breast Contouring Workshop",
    icon: GraduationCap,
  },
  {
    title: "Delegate – Breast Contouring Workshop",
    icon: Users,
  },
  {
    title: "Participated and Pitched in YROF 2026 Shark Tank Session",
    icon: Trophy,
  },
  {
    title: "Participated in AROICON 2026 National Quiz Competition",
    icon: Award,
  },
  {
    title: "Presented Poster Proffered Paper",
    icon: Presentation,
    requiresPaperTitle: true,
  },
  {
    title: "Presented Oral Proffered Paper",
    icon: FileText,
    requiresPaperTitle: true,
  },
];

export function CertificatePortalHeader() {
  return (
    <section className="portal-enter space-y-9">
      {/* Available Certificates */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-5 text-[#b98a3f]" />

              <h2 className="text-lg font-extrabold tracking-tight text-[#17243b] sm:text-xl">
                Certificates Available to Download
              </h2>
            </div>

            <p className="mt-1.5 text-sm text-[#788397]">
              Your certificates are ready. Select an available certificate to download.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {AVAILABLE_CERTIFICATES.length} Available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6">
          {AVAILABLE_CERTIFICATES.map((certificate, index) => {
            const Icon = certificate.icon;

            return (
              <div
                key={certificate.title}
                className="group relative flex min-h-[190px] flex-col overflow-hidden rounded-[20px] border border-[#d8b36b]/25 bg-[#142139] p-5 text-white shadow-lg shadow-[#142139]/10 transition-all duration-300 hover:-translate-y-1 hover:border-[#e8c77b]/60 hover:shadow-xl hover:shadow-[#142139]/20"
              >
                <div className="absolute -right-10 -top-10 size-32 rounded-full bg-[#d8b36b]/10 blur-2xl transition-all duration-300 group-hover:bg-[#d8b36b]/20" />

                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex size-12 items-center justify-center rounded-xl border border-[#e8c77b]/20 bg-[#d8b36b]/10 text-[#e8c77b]">
                    <Icon className="size-6" />
                  </div>

                  <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Available
                  </span>
                </div>

                <div className="relative mt-5 flex-1">
                  <h3 className="text-sm font-extrabold leading-6 text-white">
                    {certificate.title}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    {certificate.description}
                  </p>
                </div>

                <div className="relative mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#e8c77b]">
                    Certificate {String(index + 1).padStart(2, "0")}
                  </span>

                  <ArrowDownToLine className="size-4 text-[#e8c77b] transition-transform duration-200 group-hover:translate-y-1" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Coming Soon Certificates */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock3 className="size-5 text-[#b98a3f]" />

              <h2 className="text-lg font-extrabold tracking-tight text-[#17243b] sm:text-xl">
                Certificates Coming Soon
              </h2>
            </div>

            <p className="mt-1.5 text-sm text-[#788397]">
              Additional certificate categories will be available shortly.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-[#e8dfcc] bg-[#f8f3e8] px-3.5 py-1.5 text-xs font-bold text-[#a77b35]">
            <Sparkles className="size-3.5" />
            {COMING_SOON_CERTIFICATES.length} Upcoming
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6">
          {COMING_SOON_CERTIFICATES.map((certificate, index) => {
            const Icon = certificate.icon;

            return (
              <div
                key={certificate.title}
                className="group relative flex min-h-[175px] flex-col overflow-hidden rounded-[20px] border border-[#d8b36b]/20 bg-[#142139] p-5 text-white shadow-lg shadow-[#142139]/10 transition-all duration-300 hover:-translate-y-1 hover:border-[#e8c77b]/50 hover:shadow-xl"
              >
                <div className="absolute -right-10 -top-10 size-32 rounded-full bg-[#d8b36b]/[0.07] blur-2xl transition-all duration-300 group-hover:bg-[#d8b36b]/[0.15]" />

                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#e8c77b]/15 bg-[#d8b36b]/10 text-[#e8c77b]">
                    <Icon className="size-5" />
                  </div>

                  <span className="rounded-full border border-[#d8b36b]/20 bg-[#d8b36b]/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#e8c77b]">
                    Coming Soon
                  </span>
                </div>

                <div className="relative mt-5 flex-1">
                  <h3 className="text-sm font-bold leading-6 text-white">
                    {certificate.title}
                  </h3>

                  {certificate.requiresPaperTitle && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#d8b36b]/20 bg-[#d8b36b]/10 px-2.5 py-1.5 text-[10px] font-semibold text-[#e8c77b]">
                      <FileText className="size-3" />
                      Paper title required
                    </div>
                  )}
                </div>

                <div className="relative mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Upcoming Certificate
                  </span>

                  <Clock3 className="size-4 text-[#b98a3f]/80" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
