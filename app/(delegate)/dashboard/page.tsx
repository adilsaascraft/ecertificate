
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { api, getAccessToken } from "@/services/api";
import { downloadCertificate } from "@/services/certificate.service";
import { useDelegateAuthStore } from "@/stores/delegate-auth.store";
import { Button } from "@/components/ui/button";
import { AppFooter } from "@/components/common/footer";

type Certificate = {
  key: string;
  name: string;
  description: string;
  requiresPaperTitle: boolean;
  paperTitle?: string | null;
  isDownloaded: boolean;
  downloadCount: number;
  lastDownloadedAt?: string | null;
};

type Profile = {
  id: string;
  name: string;
  email: string;
  mobile?: {
    internationalNumber?: string;
  } | null;
  createdAt?: string;
};

function formatDate(value?: string | null) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const MOTION_CSS = `
@keyframes portal-enter {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes portal-progress {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
.portal-enter {
  opacity: 0;
  animation: portal-enter .65s cubic-bezier(.22,1,.36,1) forwards;
}
.portal-progress {
  transform-origin: left;
  animation: portal-progress 1s .25s cubic-bezier(.22,1,.36,1) both;
}
@media (prefers-reduced-motion: reduce) {
  .portal-enter, .portal-progress {
    opacity: 1;
    animation: none;
  }
}
`;

export default function DelegateDashboardPage() {
  const router = useRouter();
  const logout = useDelegateAuthStore((state) => state.logout);
  const [isCmeNoticeOpen, setIsCmeNoticeOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  const inFlight = useRef(false);

  const load = useCallback(
    async (showRefreshIndicator = false) => {
      if (!getAccessToken()) {
        router.replace("/login");
        setInitialLoading(false);
        return;
      }

      if (inFlight.current) return;

      inFlight.current = true;

      if (showRefreshIndicator) {
        setRefreshing(true);
      }

      try {
        const [me, certificateData] = await Promise.all([
          api.get<{ delegate: Profile }>("/api/auth/me"),
          api.get<{
            certificates: Certificate[];
            totalCertificates: number;
          }>("/api/certificates"),
        ]);

        setProfile(me.delegate);
        setCertificates(certificateData.certificates ?? []);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard.",
        );

        if ((error as { status?: number })?.status === 401) {
          logout();
          router.replace("/login");
        }
      } finally {
        inFlight.current = false;
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [logout, router],
  );

  useEffect(() => {
    void load();
  }, [load]);


  useEffect(() => {
    if (initialLoading) return;

    // Do not show the announcement when the user is not authenticated.
    if (!getAccessToken()) return;

    const dismissed = sessionStorage.getItem("cme-notice-dismissed");

    if (!dismissed) {
      setIsCmeNoticeOpen(true);
    }
  }, [initialLoading]);

  const handleCloseCmeNotice = () => {
    sessionStorage.setItem("cme-notice-dismissed", "true");
    setIsCmeNoticeOpen(false);
  };



  useEffect(() => {
    if (!isCmeNoticeOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleCloseCmeNotice();
      }
    };

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCmeNoticeOpen]);

  const downloaded = useMemo(
    () => certificates.filter((item) => item.isDownloaded).length,
    [certificates],
  );

  const remaining = Math.max(certificates.length - downloaded, 0);

  const progress =
    certificates.length > 0
      ? (downloaded / certificates.length) * 100
      : 0;

  const handleDownload = async (certificate: Certificate) => {
    setDownloading(certificate.key);

    try {
      await downloadCertificate(certificate.key as never);

      toast.success("Certificate downloaded successfully.");

      // Update dashboard data without replacing the current UI.
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Download failed.",
      );
    } finally {
      setDownloading(null);
    }
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  if (initialLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f6f2]">
        <style>{MOTION_CSS}</style>


        <div className="portal-enter flex flex-col items-center gap-5">
          <div className="relative grid size-[68px] place-items-center rounded-[22px] bg-[#17243b] shadow-xl shadow-[#17243b]/15">
            <Award className="size-8 text-[#e8c77b]" />
            <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-[#f7f6f2] bg-[#d9ad59]" />
          </div>

          <div className="text-center">
            <p className="text-sm font-bold tracking-[0.12em] text-[#17243b]">
              AROICON 2026
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="size-3.5 animate-spin" />
              Preparing your certificate portal...
            </div>
          </div>
        </div>
      </main>
    );
  }

  const profileDetails = [
    {
      label: "Full name",
      value: profile?.name,
      icon: UserRound,
    },
    {
      label: "Email address",
      value: profile?.email,
      icon: Mail,
    },
    {
      label: "Mobile number",
      value: profile?.mobile?.internationalNumber
        ? `+${profile.mobile.internationalNumber}`
        : null,
      icon: Phone,
    },
    {
      label: "Certificate Issued",
      value: formatDate(profile?.createdAt),
      icon: CalendarDays,
    },
  ].filter((item) => item.label !== "Certificate Issued" || item.value);

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17243b]">
      <style>{MOTION_CSS}</style>

      {/* CME CREDIT POINT ANNOUNCEMENT */}
      {isCmeNoticeOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#101b35]/70 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseCmeNotice();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cme-notice-title"
            aria-describedby="cme-notice-description"
            className="relative my-auto w-full max-w-md overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_30px_100px_rgba(0,0,0,0.3)] sm:rounded-[28px]"
          >
            {/* Decorative header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#142139] via-[#1e304d] to-[#304766] px-6 pb-8 pt-8 text-white sm:px-8 sm:pb-9 sm:pt-9">
              <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border border-[#e8c77b]/15" />
              <div className="pointer-events-none absolute -right-7 -top-12 size-36 rounded-full border border-[#e8c77b]/15" />

              {/* Close button */}
              <button
                type="button"
                onClick={handleCloseCmeNotice}
                aria-label="Close announcement"
                className="absolute right-4 top-4 z-20 grid size-9 place-items-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c77b] sm:right-5 sm:top-5"
              >
                <X className="size-4" />
              </button>

              <div className="relative z-10">
                <div className="mb-5 grid size-14 place-items-center rounded-2xl border border-[#e8c77b]/25 bg-[#e8c77b]/10 text-[#e8c77b] shadow-lg shadow-black/10">
                  <Award className="size-7" strokeWidth={1.7} />
                </div>

                <span className="inline-flex items-center gap-2 rounded-full border border-[#e8c77b]/25 bg-[#e8c77b]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#f0d99e]">
                  <Sparkles className="size-3" />
                  Important Announcement
                </span>

                <h2
                  id="cme-notice-title"
                  className="mt-5 max-w-sm text-[25px] font-bold leading-tight tracking-tight text-white sm:text-[30px]"
                >
                  CME Credit Point Certificate
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-300">
                  An important update regarding your CME credit point certificate.
                </p>
              </div>

              <div className="pointer-events-none absolute -bottom-12 -left-10 size-32 rounded-full bg-[#d8b36b]/10 blur-3xl" />
            </div>

            {/* Content */}
            <div className="px-6 py-6 sm:px-8 sm:py-7">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#e8e2d5] bg-[#faf8f3] p-4 sm:p-5">
                <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-[#17243b] text-[#e8c77b]">
                  <ShieldCheck className="size-5" />
                </div>

                <p
                  id="cme-notice-description"
                  className="text-[13px] leading-6 text-[#46536a] sm:text-sm"
                >
                  The <strong className="font-bold text-[#17243b]">CME Credit Point Certificate</strong> will be sent directly by the{" "}
                  <strong className="font-bold text-[#17243b]">
                    Telangana Medical Council
                  </strong>.
                </p>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Official website
                </p>

                <a
                  href="https://onlinetsmc.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#e8e4da] bg-white px-4 py-3 transition-colors hover:border-[#c5a76b] hover:bg-[#faf8f3]"
                >
                  <span className="truncate text-sm font-semibold text-[#17243b]">
                    onlinetsmc.in
                  </span>
                  <ExternalLink className="size-4 shrink-0 text-[#a47c3d] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>

              <Button
                type="button"
                onClick={() => {
                  window.open(
                    "https://onlinetsmc.in",
                    "_blank",
                    "noopener,noreferrer"
                  );
                }}
                className="mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-[#17243b] to-[#304766] text-sm font-bold text-white shadow-lg shadow-[#17243b]/15 transition-all hover:-translate-y-0.5 hover:shadow-xl"
              >
                Visit Telangana Medical Council
                <ExternalLink className="ml-2 size-4" />
              </Button>

              <button
                type="button"
                onClick={handleCloseCmeNotice}
                className="mt-3 h-10 w-full rounded-xl text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#17243b]"
              >
                Continue to Certificate Portal
              </button>

              <p className="mt-3 text-center text-[10px] leading-5 text-slate-400">
                This announcement is regarding CME credit points and is separate
                from your AROICON participation certificates.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#142139]/95 text-white shadow-lg shadow-[#142139]/5 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-[#f0d99e] to-[#b98a3f] text-[#17243b] shadow-md shadow-black/20 ring-1 ring-white/20">
              <Award className="size-6" strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-[0.07em]">
                AROICON <span className="text-[#e8c77b]">2026</span>
              </p>
              <p className="mt-0.5 text-[11px] font-medium tracking-[0.08em] text-slate-400">
                OFFICIAL CERTIFICATE PORTAL
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void load(true)}
              disabled={refreshing}
              aria-label="Refresh certificates"
              className="h-10 gap-2 rounded-xl border-white/15 bg-white/[0.06] px-3 text-[13px] font-medium text-slate-200 transition-all hover:border-[#e8c77b]/50 hover:bg-white/10 hover:text-white active:scale-[0.97] sm:px-4"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {refreshing ? "Refreshing..." : "Refresh"}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleLogout}
              aria-label="Sign out"
              className="h-10 gap-2 rounded-xl px-3 text-[13px] font-medium text-slate-300 transition-all hover:bg-white/10 hover:text-white active:scale-[0.97] sm:px-4"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-[#d8b36b]/70 to-transparent" />
      </header>

      <div className="mx-auto max-w-[1320px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        {/* Welcome section */}
        <section
          className="portal-enter relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#17243b] via-[#1e304d] to-[#304766] text-white shadow-2xl shadow-[#17243b]/10"
          style={{ animationDelay: "0ms" }}
        >
          {/* Decorative elements */}
          <div className="pointer-events-none absolute -right-24 -top-40 size-[440px] rounded-full border border-[#e8c77b]/10" />
          <div className="pointer-events-none absolute -right-10 -top-24 size-[320px] rounded-full border border-[#e8c77b]/10" />
          <div className="pointer-events-none absolute -bottom-36 right-[20%] size-[300px] rounded-full bg-[#d8b36b]/[0.06] blur-3xl" />

          <div className="relative grid gap-9 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-center lg:p-11">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e8c77b]/25 bg-[#e8c77b]/10 px-3.5 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#f1dca9]">
                <Sparkles className="size-3.5" />
                YOUR CONFERENCE CREDENTIALS
              </div>

              <p className="mt-7 text-sm font-medium text-slate-300">
                Welcome back,
              </p>

              <h1 className="mt-2 max-w-2xl break-words text-[32px] font-semibold leading-tight tracking-[-0.035em] sm:text-[42px] lg:text-[46px]">
                {profile?.name ?? "Delegate"}
              </h1>

              <p className="mt-4 max-w-xl text-[13px] leading-6 text-slate-300 sm:text-sm sm:leading-7">
                Your certificates for the 46th Annual Conference are ready.
                Download your official certificates and keep them safe for
                your records.
              </p>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-[#e8c77b]" />
                  Verified delegate
                </span>

                <span className="inline-flex items-center gap-2">
                  <LockKeyhole className="size-4 text-[#e8c77b]" />
                  Secure access
                </span>

                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="size-4 text-[#e8c77b]" />
                  3 – 6 December 2026
                </span>
              </div>
            </div>

            {/* Progress panel */}
            <div className="rounded-[22px] border border-white/10 bg-white/[0.07] p-5 shadow-inner shadow-white/[0.03] backdrop-blur-md sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Certificate progress
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Your download overview
                  </p>
                </div>

                <div className="grid size-10 place-items-center rounded-xl bg-[#e8c77b]/10 text-[#e8c77b]">
                  <Award className="size-5" />
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[38px] font-semibold leading-none tracking-tight tabular-nums text-white">
                    {Math.round(progress)}
                    <span className="ml-1 text-lg text-[#e8c77b]">%</span>
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Completion
                  </p>
                </div>

                <p className="pb-1 text-right text-xs tabular-nums text-slate-300">
                  {downloaded} of {certificates.length} downloaded
                </p>
              </div>

              <div
                className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={certificates.length}
                aria-valuenow={downloaded}
                aria-label="Certificates downloaded"
              >
                <div
                  className="portal-progress h-full rounded-full bg-gradient-to-r from-[#b98a3f] via-[#e8c77b] to-[#f5e4b7] transition-[width] duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-6 grid grid-cols-3 divide-x divide-white/10">
                {[
                  { label: "Available", value: certificates.length },
                  { label: "Downloaded", value: downloaded },
                  { label: "Remaining", value: remaining },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className="px-3 first:pl-0 last:pr-0"
                  >
                    <p
                      className={`text-2xl font-semibold tabular-nums sm:text-[28px] ${index === 1 ? "text-[#f0d99e]" : "text-white"
                        }`}
                    >
                      {item.value}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="h-[3px] bg-gradient-to-r from-transparent via-[#d8b36b]/80 to-transparent" />
        </section>

        {/* Main content */}
        <section className="mt-8 grid items-start gap-7 lg:grid-cols-[290px_minmax(0,1fr)] xl:gap-9">
          {/* Delegate profile */}
          <aside
            className="portal-enter overflow-hidden rounded-[22px] border border-[#e8e4da] bg-white shadow-[0_8px_30px_rgba(23,36,59,0.045)] lg:sticky lg:top-[96px]"
            style={{ animationDelay: "100ms" }}
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-[#fbf7ed] to-[#f2e8d5] px-5 pb-5 pt-6">
              <div className="pointer-events-none absolute -right-8 -top-12 size-36 rounded-full border border-[#c5a76b]/15" />

              <div className="relative flex items-center gap-3.5">
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#17243b] text-[#e8c77b] shadow-lg shadow-[#17243b]/15">
                  <UserRound className="size-6" strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold text-[#17243b]">
                    Delegate profile
                  </h2>
                  <p className="mt-1 text-xs text-[#7d8490]">
                    Your registered details
                  </p>
                </div>
              </div>

              <div className="relative mt-5 flex items-center gap-2 rounded-xl border border-[#d9c79e]/60 bg-white/65 px-3 py-2.5">
                <BadgeCheck className="size-4 shrink-0 text-emerald-700" />
                <span className="text-xs font-semibold text-emerald-800">
                  Verified delegate account
                </span>
              </div>
            </div>

            <dl className="divide-y divide-[#f0ede6] px-5">
              {profileDetails.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3.5 py-4"
                  >
                    <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#f7f4ed] text-[#a47c3d]">
                      <Icon className="size-4" strokeWidth={1.8} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <dt className="text-[11px] font-medium tracking-wide text-slate-400">
                        {item.label}
                      </dt>
                      <dd
                        className={`mt-1 break-words text-[13px] font-semibold leading-5 text-[#26364e] ${item.label === "Email address" ? "break-all" : ""
                          }`}
                      >
                        {item.value || "—"}
                      </dd>
                    </div>
                  </div>
                );
              })}
            </dl>

            <div className="mx-4 mb-4 flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />
              <div>
                <p className="text-xs font-bold text-emerald-900">
                  Your account is secure
                </p>
                <p className="mt-1 text-[11px] leading-5 text-emerald-800/75">
                  Certificate access is authorized by the conference
                  organizer.
                </p>
              </div>
            </div>
          </aside>

          {/* Certificate collection */}
          <div className="min-w-0">
            <div
              className="portal-enter mb-5 flex flex-wrap items-end justify-between gap-4"
              style={{ animationDelay: "150ms" }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-[3px] rounded-full bg-[#c49a54]" />
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#a47c3d]">
                    Your achievements
                  </p>
                </div>

                <h2 className="mt-2 text-[25px] font-bold tracking-[-0.03em] text-[#17243b] sm:text-[29px]">
                  My certificates
                </h2>

                <p className="mt-1.5 text-[13px] leading-5 text-slate-500">
                  Official certificates issued to you for this conference.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-[#e8e2d5] bg-white px-3.5 py-2.5 shadow-sm shadow-[#17243b]/[0.02]">
                <FileCheck2 className="size-4 text-[#b18b4d]" />
                <span className="text-xs font-semibold text-[#526078]">
                  {certificates.length}{" "}
                  {certificates.length === 1 ? "certificate" : "certificates"}
                </span>
              </div>
            </div>

            {certificates.length === 0 ? (
              <div
                className="portal-enter relative overflow-hidden rounded-[22px] border border-dashed border-[#dcd5c6] bg-white px-6 py-16 text-center shadow-sm"
                style={{ animationDelay: "200ms" }}
              >
                <div className="relative mx-auto mb-7 h-24 w-32">
                  <div className="absolute inset-0 rotate-[-7deg] rounded-xl border border-[#e8e4da] bg-[#faf7ef]" />
                  <div className="absolute inset-0 rotate-[5deg] rounded-xl border border-[#e8e4da] bg-[#f5eddd]" />
                  <div className="absolute inset-0 grid place-items-center rounded-xl border border-[#e2d6bb] bg-white shadow-lg shadow-[#17243b]/5">
                    <div className="space-y-1.5">
                      <div className="mx-auto h-1.5 w-16 rounded-full bg-[#ece6d6]" />
                      <div className="mx-auto h-1.5 w-10 rounded-full bg-[#f2eee2]" />
                      <FileText className="mx-auto mt-2 size-6 text-[#b18b4d]" />
                    </div>
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#17243b]">
                  No certificates available yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-[13px] leading-6 text-slate-500">
                  Certificates appear here once the organizer assigns them to
                  your registration. If you expected one, please contact the
                  registration desk.
                </p>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void load(true)}
                  disabled={refreshing}
                  className="mt-6 h-11 gap-2 rounded-xl border-[#d9d2c1] px-5 text-sm font-semibold text-[#17243b] transition-all hover:bg-[#faf7ef] active:scale-[0.98]"
                >
                  <RefreshCw
                    className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                  {refreshing ? "Checking..." : "Check again"}
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {certificates.map((certificate, index) => {
                  const isDownloading = downloading === certificate.key;
                  const lastDate = formatDate(certificate.lastDownloadedAt);

                  return (
                    <article
                      key={certificate.key}
                      className="portal-enter group relative flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#e8e4da] bg-white shadow-[0_5px_22px_rgba(23,36,59,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d8c49b] hover:shadow-[0_18px_42px_rgba(23,36,59,0.09)]"
                      style={{
                        animationDelay: `${200 + index * 75}ms`,
                      }}
                    >
                      {/* Card accent */}
                      <div className="h-[3px] bg-gradient-to-r from-[#b98a3f] via-[#e8c77b] to-[#f3e2b7]" />

                      <div className="flex items-start gap-3.5 px-5 pb-4 pt-5">
                        <div className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-gradient-to-br from-[#17243b] to-[#2c4262] text-[#e8c77b] shadow-md shadow-[#17243b]/15 transition-transform duration-300 group-hover:scale-105">
                          <Award className="size-6" strokeWidth={1.7} />
                        </div>

                        <div className="min-w-0 flex-1 pt-0.5">
                          <h3 className="text-[14px] font-bold leading-5 text-[#1c2b43] sm:text-[15px]">
                            {certificate.name}
                          </h3>

                          <div className="mt-2">
                            {certificate.isDownloaded ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                                <CheckCircle2 className="size-3" />
                                Downloaded
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eadcb9] bg-[#faf6eb] px-2.5 py-1 text-[10px] font-semibold text-[#96712f]">
                                <Clock3 className="size-3" />
                                Ready to download
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col px-5 pb-5">
                        <p className="text-[12px] leading-[1.75] text-slate-500">
                          {certificate.description}
                        </p>

                        {certificate.paperTitle && (
                          <div className="mt-4 rounded-xl border-l-[3px] border-[#c49a54] bg-[#faf8f3] px-3.5 py-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                              Presentation title
                            </p>
                            <p className="mt-1.5 break-words text-[12px] font-semibold leading-5 text-[#33435b]">
                              {certificate.paperTitle}
                            </p>
                          </div>
                        )}

                        <div className="mt-auto pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ede6] pt-4">
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-slate-500">
                                <FileCheck2 className="size-3.5 text-[#b18b4d]" />
                                {certificate.downloadCount}{" "}
                                {certificate.downloadCount === 1
                                  ? "download"
                                  : "downloads"}
                              </span>

                              {lastDate && (
                                <p className="mt-1 pl-5 text-[10px] text-slate-400">
                                  Last downloaded {lastDate}
                                </p>
                              )}
                            </div>

                            <Button
                              type="button"
                              onClick={() => void handleDownload(certificate)}
                              disabled={downloading !== null}
                              className="h-11 w-full gap-2 rounded-xl bg-[#17243b] px-5 text-[12px] font-bold tracking-wide text-white shadow-md shadow-[#17243b]/10 transition-all duration-200 hover:bg-[#293e5d] hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#b18b4d] focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                              {isDownloading ? (
                                <>
                                  <Loader2 className="size-4 animate-spin" />
                                  Preparing...
                                </>
                              ) : (
                                <>
                                  <Download className="size-4" />
                                  Download Certificate
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <AppFooter />
      </div>
    </main>
  );
}
