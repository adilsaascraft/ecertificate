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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f6fa] px-4 py-4 sm:px-6 lg:px-10">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 -top-40 size-[450px] rounded-full bg-orange-200/30 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 size-[500px] rounded-full bg-indigo-200/30 blur-[120px]" />

      <div className="relative flex w-full max-w-6xl flex-col">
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
                        onChange={(event) => setEmail(event.target.value)}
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
  );
}