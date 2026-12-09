
"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock3,
  Fingerprint,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { parsePhoneNumber } from "react-phone-number-input";

import { Button } from "@/components/ui/button";

import { authService } from "@/services/auth.service";
import { useDelegateAuthStore } from "@/stores/delegate-auth.store";

import type { OtpChannel } from "@/types/auth.types";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const channel = searchParams.get("channel") as OtpChannel | null;
  const identifier = searchParams.get("identifier") ?? "";

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const setAuth = useDelegateAuthStore((state) => state.setAuth);

  // =========================================================
  // VALIDATE ROUTE PARAMETERS
  // =========================================================

  const isValidChannel = channel === "email" || channel === "mobile";

  // =========================================================
  // COUNTDOWN
  // =========================================================

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = window.setTimeout(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [countdown]);

  // =========================================================
  // INITIAL INPUT FOCUS
  // =========================================================

  useEffect(() => {
    if (isValidChannel && identifier) {
      inputRefs.current[0]?.focus();
    }
  }, [isValidChannel, identifier]);

  // =========================================================
  // OTP INPUT CHANGE
  // =========================================================

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);

    setOtp((previous) => {
      const updated = [...previous];
      updated[index] = digit;
      return updated;
    });

    setError("");

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // =========================================================
  // OTP PASTE
  // =========================================================

  const handleOtpPaste = (
    event: React.ClipboardEvent<HTMLInputElement>
  ) => {
    event.preventDefault();

    const pastedDigits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pastedDigits) return;

    const updated = Array(OTP_LENGTH).fill("");

    pastedDigits.split("").forEach((digit, index) => {
      updated[index] = digit;
    });

    setOtp(updated);
    setError("");

    const nextIndex = Math.min(pastedDigits.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
  };

  // =========================================================
  // KEYBOARD NAVIGATION
  // =========================================================

  const handleOtpKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (
      event.key === "Backspace" &&
      !otp[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // =========================================================
  // VERIFY OTP
  // =========================================================

  const handleVerifyOtp = async (
    event?: React.FormEvent<HTMLFormElement>
  ) => {
    event?.preventDefault();

    if (!isValidChannel || !identifier) {
      setError("Invalid verification link. Please login again.");
      return;
    }

    const enteredOtp = otp.join("");

    if (enteredOtp.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    try {
      setIsVerifying(true);
      setError("");

      const response = await authService.verifyOtp({
        channel,
        identifier,
        otp: enteredOtp,
      });

      // Fetch authenticated delegate profile.
      const delegate = await authService.getCurrentDelegate();

      // Update Zustand authentication state.
      setAuth(response.token, delegate);

      // Navigate to delegate dashboard.
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid verification code. Please try again."
      );

      setOtp(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  // =========================================================
  // RESEND OTP
  // =========================================================

  const handleResendOtp = useCallback(async () => {
    if (!isValidChannel || !identifier || countdown > 0 || isResending) {
      return;
    }

    try {
      setIsResending(true);
      setError("");
      setSuccessMessage("");

      if (channel === "email") {
        await authService.sendEmailOtp({
          email: identifier,
        });
      } else {
        const parsedPhone = parsePhoneNumber(identifier);

        if (!parsedPhone) {
          throw new Error("Invalid mobile number. Please login again.");
        }

        await authService.sendMobileOtp({
          countryCode: `+${parsedPhone.countryCallingCode}`,
          nationalNumber: parsedPhone.nationalNumber,
        });
      }

      setOtp(Array(OTP_LENGTH).fill(""));
      setCountdown(RESEND_SECONDS);
      setSuccessMessage("A new verification code has been sent.");

      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend verification code."
      );
    } finally {
      setIsResending(false);
    }
  }, [channel, identifier, countdown, isResending, isValidChannel]);

  // =========================================================
  // DISPLAY IDENTIFIER
  // =========================================================

  const displayIdentifier =
    channel === "email"
      ? identifier
      : identifier;

  // =========================================================
  // INVALID ROUTE
  // =========================================================

  if (!isValidChannel || !identifier) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f6fa] px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Fingerprint className="size-7" />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Invalid verification session
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Your verification details are missing. Please return to the login
            page and request a new OTP.
          </p>

          <Button
            className="mt-6 h-11 w-full rounded-xl"
            onClick={() => router.replace("/login")}
          >
            Back to Login
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f6fa] px-4 py-8 sm:px-6 lg:px-10">
      {/* Background decoration */}

      <div className="pointer-events-none absolute -left-40 -top-40 size-[450px] rounded-full bg-orange-200/30 blur-[100px]" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 size-[500px] rounded-full bg-indigo-200/30 blur-[120px]" />

      <div className="relative grid w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_30px_100px_-30px_rgba(15,23,42,0.22)] lg:min-h-[650px] lg:grid-cols-[1.05fr_0.95fr]">

        {/* ================================================= */}
        {/* LEFT BRAND PANEL */}
        {/* ================================================= */}

        <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#101b35] via-[#172746] to-[#263d61] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">

          <div className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-16 -top-16 size-[290px] rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -bottom-40 -left-32 size-[420px] rounded-full bg-orange-500/10 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-lg shadow-orange-500/20">
                <Award className="size-6 text-white" />
              </div>

              <div>
                <p className="text-lg font-bold tracking-wide">
                  AROICON 2026
                </p>

                <p className="text-xs font-medium tracking-[0.2em] text-slate-400">
                  CERTIFICATE PORTAL
                </p>
              </div>
            </div>

            <div className="mt-24 max-w-md">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-400/10 px-4 py-2 text-xs font-semibold tracking-wide text-orange-300">
                <ShieldCheck className="size-3.5" />
                SECURE VERIFICATION
              </div>

              <h1 className="text-4xl font-bold leading-[1.2] tracking-tight xl:text-5xl">
                One final step to access your
                <span className="mt-2 block bg-gradient-to-r from-orange-300 to-orange-500 bg-clip-text text-transparent">
                  achievements.
                </span>
              </h1>

              <p className="mt-6 max-w-sm text-base leading-8 text-slate-300">
                Verify your registered contact details to securely access your
                official AROICON 2026 certificates.
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10">
                <CheckCircle2 className="size-5 text-emerald-300" />
              </div>

              <div>
                <p className="text-sm font-semibold">
                  Your account, protected
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  One-time password verification for secure access
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              AROICON 2026
              <span className="mx-2 text-slate-600">•</span>
              Official Certificate Portal
            </p>
          </div>
        </section>

        {/* ================================================= */}
        {/* RIGHT VERIFICATION PANEL */}
        {/* ================================================= */}

        <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14 xl:px-20">

          {/* Mobile branding */}

          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-orange-600">
              <Award className="size-6 text-white" />
            </div>

            <div>
              <p className="font-bold text-slate-900">AROICON 2026</p>

              <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500">
                CERTIFICATE PORTAL
              </p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">

            {/* Heading */}

            <div className="mb-8">
              <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <Fingerprint className="size-6" />
              </div>

              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
                Identity Verification
              </p>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-[34px]">
                Verify your OTP
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter the 6-digit verification code we sent to your registered
                contact details.
              </p>
            </div>

            {/* Contact information */}

            <div className="mb-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-orange-600 shadow-sm">
                {channel === "email" ? (
                  <Mail className="size-5" />
                ) : (
                  <Phone className="size-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Verification code sent to
                </p>

                <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                  {displayIdentifier}
                </p>
              </div>

              <button
                type="button"
                onClick={() => router.replace("/login")}
                className="shrink-0 text-xs font-semibold text-orange-600 transition-colors hover:text-orange-700"
              >
                Change
              </button>
            </div>

            {/* OTP FORM */}

            <form
              onSubmit={handleVerifyOtp}
              className="space-y-7"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700">
                    Enter verification code
                  </label>

                  <span className="text-xs font-medium text-slate-400">
                    6 digits
                  </span>
                </div>

                <div
                  className="grid grid-cols-6 gap-2 sm:gap-3"
                  aria-label="One-time password"
                >
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        inputRefs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      disabled={isVerifying}
                      aria-label={`OTP digit ${index + 1}`}
                      onChange={(event) =>
                        handleOtpChange(index, event.target.value)
                      }
                      onKeyDown={(event) =>
                        handleOtpKeyDown(index, event)
                      }
                      onPaste={handleOtpPaste}
                      className={`h-12 min-w-0 rounded-xl border text-center text-xl font-bold text-slate-900 outline-none transition-all sm:h-14 ${digit
                          ? "border-orange-400 bg-orange-50/50 ring-2 ring-orange-400/10"
                          : "border-slate-200 bg-slate-50/70"
                        } focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-400/20 disabled:opacity-60`}
                    />
                  ))}
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  You can also paste your complete 6-digit code.
                </p>
              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-red-500" />
                  <p>{error}</p>
                </div>
              )}

              {/* SUCCESS MESSAGE */}

              {successMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  <p>{successMessage}</p>
                </div>
              )}

              {/* VERIFY BUTTON */}

              <Button
                type="submit"
                disabled={
                  isVerifying ||
                  otp.join("").length !== OTP_LENGTH
                }
                className="group h-14 w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition-all hover:-translate-y-0.5 hover:from-orange-600 hover:to-orange-700 hover:shadow-xl hover:shadow-orange-500/25 disabled:translate-y-0 disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify and Continue
                    <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </form>

            {/* RESEND OTP */}

            <div className="mt-8 text-center">
              <p className="text-sm text-slate-500">
                Didn&apos;t receive the code?
              </p>

              <div className="mt-3">
                {countdown > 0 ? (
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400">
                    <Clock3 className="size-4" />
                    Resend available in 00:
                    {String(countdown).padStart(2, "0")}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isResending}
                    className="inline-flex items-center gap-2 text-sm font-bold text-orange-600 transition-colors hover:text-orange-700 disabled:opacity-50"
                  >
                    {isResending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Sending new code...
                      </>
                    ) : (
                      "Resend verification code"
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* SECURITY NOTE */}

            <div className="mt-9 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />

              <p className="text-xs leading-5 text-slate-500">
                Never share your OTP with anyone. Your verification code is
                intended only for your account.
              </p>
            </div>

            {/* BACK TO LOGIN */}

            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="mx-auto mt-8 flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="size-4" />
              Back to login
            </button>
          </div>

          <div className="mt-12 text-center">
            <p className="text-xs font-medium text-slate-400">
              AROICON 2026
              <span className="mx-2 text-slate-300">|</span>
              Certificate Download Portal
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f5f6fa]">
          <Loader2 className="size-8 animate-spin text-orange-500" />
        </main>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
