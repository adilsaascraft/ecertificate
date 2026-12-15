"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PhoneInput, {
  isValidPhoneNumber,
  parsePhoneNumber,
} from "react-phone-number-input";
import "react-phone-number-input/style.css";
import type { Country } from "react-phone-number-input";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Fingerprint,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Clock3,
  GraduationCap,
  Users,
  Gavel,
  Presentation,
  Trophy,
  FileText,
  BadgeCheck,
  Medal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  emailOtpSchema,
  mobileOtpSchema,
} from "@/lib/validations/auth.schema";

import {
  sendEmailOtp,
  sendMobileOtp,
} from "@/services/auth.service";
import { AppFooter } from "@/components/common/footer";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";


type LoginMethod = "email" | "mobile";

export default function LoginPage() {
  const router = useRouter();

  const [method, setMethod] = useState<LoginMethod>("email");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState<string>();
  const [selectedCountry, setSelectedCountry] = useState<Country>("IN");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // =========================================================
  // EMAIL LOGIN
  // =========================================================

  const handleEmailLogin = async () => {
    const validation = emailOtpSchema.safeParse({ email });

    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Invalid email address.");
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      await sendEmailOtp({
        email: validation.data.email,
      });

      router.push(
        `/verify-otp?channel=email&identifier=${encodeURIComponent(
          validation.data.email
        )}`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send verification code."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // =========================================================
  // MOBILE LOGIN
  // =========================================================

  const handleMobileLogin = async () => {
    if (!phoneNumber || !isValidPhoneNumber(phoneNumber)) {
      setError("Please enter a valid mobile number.");
      return;
    }

    const parsedPhone = parsePhoneNumber(phoneNumber);

    if (!parsedPhone) {
      setError("Please enter a valid mobile number.");
      return;
    }

    const validation = mobileOtpSchema.safeParse({
      countryCode: `+${parsedPhone.countryCallingCode}`,
      nationalNumber: parsedPhone.nationalNumber,
    });

    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Invalid mobile number.");
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      await sendMobileOtp(validation.data);

      const identifier = phoneNumber;

      router.push(
        `/verify-otp?channel=mobile&identifier=${encodeURIComponent(
          identifier
        )}`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send verification code."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // =========================================================
  // SUBMIT
  // =========================================================

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    if (method === "email") {
      await handleEmailLogin();
    } else {
      await handleMobileLogin();
    }
  };

  return (
    <>
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f6fa] px-4 py-4 sm:px-6 lg:px-10">
        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-40 -top-40 size-[450px] rounded-full bg-orange-200/30 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 size-[500px] rounded-full bg-indigo-200/30 blur-[120px]" />

        <div className="relative flex w-full max-w-6xl flex-col gap-5">


          {/* CERTIFICATE ANNOUNCEMENT + DIALOG */}

          <Dialog>
            {/* CERTIFICATE ANNOUNCEMENT */}
            <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#e8e1d2] bg-[#faf9f6] p-3.5 sm:p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#142139] text-[#e8c77b]">
                  <Award className="size-5" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 sm:text-base">
                    Looking for your AROICON 2026 certificate?
                  </p>

                  <p className="mt-1 text-xs font-medium leading-5 text-slate-600 sm:text-sm">
                    Check which certificates are available for download and which
                    categories will be released soon.
                  </p>
                </div>
              </div>

              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 shrink-0 rounded-lg border-[#d9c9a5] bg-white px-3 text-xs font-semibold text-[#142139] hover:bg-[#f5f0e5]"
                  />
                }
              >
                Certificate List
                <ArrowRight className="ml-1 size-3.5" />
              </DialogTrigger>
            </div>

            <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-[#f8f8f6] p-0 sm:max-w-4xl">
              {/* HEADER */}
              <div className="relative shrink-0 overflow-hidden bg-[#142139] px-5 py-6 text-white sm:px-7 sm:py-7">
                <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-5 -top-16 size-44 rounded-full border border-white/10" />

                <DialogHeader className="relative z-10 gap-2 pr-8">
                  <div className="flex items-center gap-2 text-[#e8c77b]">
                    <Award className="size-5" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em]">
                      AROICON 2026
                    </span>
                  </div>

                  <DialogTitle className="text-xl font-bold text-white sm:text-2xl">
                    Certificate Categories
                  </DialogTitle>

                  <DialogDescription className="max-w-xl text-sm leading-6 text-slate-300">
                    Explore the certificate categories currently listed in the portal.
                    Individual download availability depends on your eligibility.
                  </DialogDescription>
                </DialogHeader>

                <div className="relative z-10 mt-5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    14 Available
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200">
                    <Clock3 className="size-3.5" />
                    2 Coming Soon
                  </span>
                </div>
              </div>

              {/* SCROLLABLE CONTENT */}
              <div className="@container min-h-0 flex-1 space-y-6 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">

                {/* AVAILABLE CERTIFICATES */}
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <div className="size-2 rounded-full bg-emerald-500" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Available for Download
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3">
                    {[
                      {
                        title: "Faculty Participation",
                        description:
                          "Certificate of participation for faculty members.",
                        icon: GraduationCap,
                      },
                      {
                        title: "Delegate Participation",
                        description:
                          "Certificate of participation for delegates.",
                        icon: Users,
                      },
                      {
                        title: "Judge – Oral & Poster",
                        description:
                          "Certificate of appreciation for judges who reviewed oral and poster presentations.",
                        icon: Gavel,
                      },
                      {
                        title: "AROICON 2026 National Quiz Competition",
                        description:
                          "Certificate acknowledging participation in the AROICON 2026 National Quiz Competition.",
                        icon: Trophy,
                      },
                      {
                        title: "Poster Proffered Paper",
                        description:
                          "Certificate for presenting a poster proffered paper. Paper title included.",
                        icon: FileText,
                      },
                      {
                        title: "Oral Proffered Paper",
                        description:
                          "Certificate for presenting an oral proffered paper. Paper title included.",
                        icon: Presentation,
                      },
                      {
                        title: "Faculty – Breast Contouring Workshop",
                        description:
                          "Certificate of appreciation for faculty participation in the Breast Contouring Workshop.",
                        icon: GraduationCap,
                      },
                      {
                        title: "Delegate – Breast Contouring Workshop",
                        description:
                          "Certificate of participation as a delegate in the Breast Contouring Workshop.",
                        icon: Users,
                      },
                      {
                        title: "YROF 2026 Shark Tank Session",
                        description:
                          "Certificate for participating and pitching in the YROF 2026 Shark Tank Session.",
                        icon: Trophy,
                      },
                      {
                        title: "Best Proffered Paper for Members (40 - 50 years)",
                        description:
                          "Certificate recognizing the Best Proffered Paper for members aged 40 to 50 years. Paper title included.",
                        icon: Award,
                      },
                      {
                        title: "Best Proffered Paper for Members (under 40 years)",
                        description:
                          "Certificate recognizing the Best Proffered Paper for members under 40 years. Paper title included.",
                        icon: Award,
                      },
                      {
                        title: "Dr. K. T. Bhowmik Young Doctor Award",
                        description:
                          "Certificate recognizing the recipient of the Dr. K. T. Bhowmik Young Doctor Award. Paper title included.",
                        icon: Award,
                      },
                      {
                        title: "Dr. M. C. Pant - Dr. M. S. Gujral Gold Medal",
                        description:
                          "Certificate recognizing the recipient of the Dr. M. C. Pant - Dr. M. S. Gujral Gold Medal. Paper title included.",
                        icon: Medal,
                      },
                      {
                        title: "Gold Medal Medical Physics under 40 years",
                        description:
                          "Certificate recognizing the Gold Medal in Medical Physics for members under 40 years. Paper title included.",
                        icon: Medal,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.title}
                          className="flex min-w-0 items-start gap-3 rounded-xl border border-emerald-200/80 bg-white p-3.5"
                        >
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                            <Icon className="size-5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm font-semibold leading-5 text-slate-900">
                              {item.title}
                            </p>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {item.description}
                            </p>

                            <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                              <BadgeCheck className="size-3" />
                              Available
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* COMING SOON CERTIFICATES */}
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <div className="size-2 rounded-full bg-amber-500" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Coming Soon
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3">
                    {[
                      {
                        title: "Faculty – ADCO Pre-Conference Workshop",
                        description:
                          "Faculty certificate for the AROI (ICRO) ADCO Pre-Conference Workshop.",
                        icon: GraduationCap,
                      },
                      {
                        title: "Delegate – ADCO Pre-Conference Workshop",
                        description:
                          "Delegate certificate for the AROI (ICRO) ADCO Pre-Conference Workshop.",
                        icon: Users,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.title}
                          className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                        >
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#f2f0eb] text-[#142139]">
                            <Icon className="size-5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm font-semibold leading-5 text-slate-800">
                              {item.title}
                            </p>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {item.description}
                            </p>

                            <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                              <Clock3 className="size-3" />
                              Coming Soon
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* FOOTER */}
              <DialogFooter className="shrink-0 border-t border-slate-200 bg-white px-5 py-3 sm:px-7">
                <p className="text-center text-xs leading-5 text-slate-500 sm:text-left">
                  ADCO Pre-Conference Workshop certificates will be available soon.
                </p>
              </DialogFooter>
            </DialogContent>
          </Dialog>



          <div className="relative grid w-full overflow-hidden rounded-[24px] border border-white/70 bg-white shadow-[0_30px_100px_-30px_rgba(15,23,42,0.22)] lg:grid-cols-[1.05fr_0.95fr]">

            {/* ================================================= */}
            {/* LEFT BRAND PANEL */}
            {/* ================================================= */}

            <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#101b35] via-[#172746] to-[#263d61] p-8 text-white lg:flex lg:flex-col lg:justify-between xl:p-10">

              {/* Decorative elements */}
              <div className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -right-16 -top-16 size-[290px] rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-orange-500/10 blur-3xl" />

              <div className="relative z-10">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-lg shadow-orange-500/20">
                    <Award className="size-6 text-white" />
                  </div>

                  <div>
                    <p className="text-lg font-bold tracking-wide">AROICON 2026</p>
                    <p className="text-xs font-medium tracking-[0.2em] text-slate-400">
                      CERTIFICATE PORTAL
                    </p>
                  </div>
                </div>

                <div className="mt-10 max-w-md xl:mt-14">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-400/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-orange-300">
                    <Sparkles className="size-3.5" />
                    YOUR ACHIEVEMENT, RECOGNIZED
                  </div>

                  <h1 className="text-3xl font-bold leading-[1.2] tracking-tight xl:text-4xl">
                    Every contribution deserves
                    <span className="mt-1 block bg-gradient-to-r from-orange-300 to-orange-500 bg-clip-text text-transparent">
                      recognition.
                    </span>
                  </h1>

                  <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">
                    Access your official AROICON 2026 certificates in one place.
                    Sign in securely and download your certificates whenever you
                    need them.
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-8 space-y-4">
                <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10">
                    <ShieldCheck className="size-5 text-emerald-300" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">Secure access</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Verification through your registered contact details
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <CheckCircle2 className="size-4 text-orange-400" />
                  Official digital certificates
                  <span className="text-slate-600">•</span>
                  Easy access
                </div>
              </div>
            </section>

            {/* ================================================= */}
            {/* RIGHT LOGIN PANEL */}
            {/* ================================================= */}

            <section className="flex flex-col justify-center px-6 py-6 sm:px-10 lg:px-12 xl:px-16">

              {/* Mobile branding */}
              <div className="mb-6 flex items-center gap-3 lg:hidden">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-orange-600">
                  <Award className="size-5 text-white" />
                </div>

                <div>
                  <p className="font-bold text-slate-900">AROICON 2026</p>
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500">
                    CERTIFICATE PORTAL
                  </p>
                </div>
              </div>

              <div className="mx-auto w-full max-w-md">

                <div className="mb-5">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <Fingerprint className="size-5" />
                  </div>

                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
                    Delegate Access
                  </p>

                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[30px]">
                    Welcome back
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Sign in using your registered email address or mobile number.
                    We&apos;ll send you a one-time verification code.
                  </p>
                </div>

                {/* LOGIN METHOD TABS */}

                <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMethod("email");
                      setError("");
                    }}
                    disabled={isLoading}
                    aria-pressed={method === "email"}
                    className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all duration-200 ${method === "email"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-500 hover:text-slate-800"
                      }`}
                  >
                    <Mail className="size-4" />
                    Email
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMethod("mobile");
                      setError("");
                    }}
                    disabled={isLoading}
                    aria-pressed={method === "mobile"}
                    className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all duration-200 ${method === "mobile"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-500 hover:text-slate-800"
                      }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="size-4"
                      aria-hidden="true"
                    >
                      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
                      <path d="M10 18h4" />
                    </svg>
                    Mobile
                  </button>
                </div>

                {/* LOGIN FORM */}

                <form onSubmit={handleSubmit} className="space-y-4">

                  {method === "email" ? (
                    <div className="space-y-2">
                      <Label
                        htmlFor="email"
                        className="text-sm font-semibold text-slate-700"
                      >
                        Registered email address
                      </Label>

                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />

                        <Input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            setError("");
                          }}
                          autoComplete="email"
                          disabled={isLoading}
                          className="h-12 rounded-xl border-slate-200 bg-slate-50/70 pl-12 text-sm shadow-none transition-all placeholder:text-slate-400 focus-visible:border-orange-400 focus-visible:ring-orange-400/20"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label
                        htmlFor="mobile-number"
                        className="text-sm font-semibold text-slate-700"
                      >
                        Registered mobile number
                      </Label>

                      <div className="phone-input-shell flex h-12 items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 transition-all focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-400/20">
                        <PhoneInput
                          id="mobile-number"
                          international
                          defaultCountry={selectedCountry}
                          onCountryChange={(country) => {
                            if (country) {
                              setSelectedCountry(country);
                            }
                          }}
                          countryCallingCodeEditable={false}
                          value={phoneNumber}
                          onChange={(value) => {
                            setPhoneNumber(value);
                            setError("");
                          }}
                          disabled={isLoading}
                          placeholder="Enter mobile number"
                          className="flex w-full items-center gap-2"
                        />
                      </div>
                    </div>
                  )}

                  {/* ERROR */}

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                    >
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-red-500" />
                      <p>{error}</p>
                    </div>
                  )}

                  {/* SUBMIT */}

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="group h-12 w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition-all hover:-translate-y-0.5 hover:from-orange-600 hover:to-orange-700 hover:shadow-xl hover:shadow-orange-500/25 disabled:translate-y-0 disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <span className="mr-2 size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Sending verification code...
                      </>
                    ) : (
                      <>
                        Send verification code
                        <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </Button>
                </form>

                {/* SECURITY NOTE */}

                <div className="mt-5 flex items-start gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <LockKeyhole className="mt-0.5 size-4 shrink-0 text-slate-400" />

                  <p className="text-xs leading-5 text-slate-500">
                    Your account is protected with OTP verification. Never share
                    your verification code with anyone.
                  </p>
                </div>
              </div>

            </section>
          </div>

          <AppFooter />
        </div>

        {/* Phone input styling */}
        <style jsx global>{`
        .phone-input-shell .PhoneInput {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .phone-input-shell .PhoneInputCountry {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-right: 4px;
        }

        .phone-input-shell .PhoneInputCountrySelect {
          cursor: pointer;
        }

        .phone-input-shell .PhoneInputCountryIcon {
          width: 25px;
          height: 18px;
          overflow: hidden;
          border-radius: 3px;
          box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.1);
        }

        .phone-input-shell .PhoneInputCountrySelectArrow {
          color: #64748b;
          opacity: 0.8;
        }

        .phone-input-shell .PhoneInputInput {
          width: 100%;
          min-width: 0;
          height: 40px;
          border: none;
          outline: none;
          background: transparent;
          color: #0f172a;
          font-size: 14px;
        }

        .phone-input-shell .PhoneInputInput::placeholder {
          color: #94a3b8;
        }

        .phone-input-shell .PhoneInputInput:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
      `}</style>
      </main>
    </>
  );
}