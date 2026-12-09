
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  ArrowRight,
  Award,
  KeyRound,
  ShieldCheck,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFooter } from "@/components/common/footer";
import { adminService, setAdminKey } from "@/services/admin.service";

type Values = {
  adminKey: string;
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>();

  const submit = handleSubmit(async ({ adminKey }) => {
    setBusy(true);

    try {
      setAdminKey(adminKey);
      await adminService.login(adminKey);

      toast.success("Admin access verified.");
      router.replace("/admin/dashboard");
    } catch (error) {
      sessionStorage.removeItem("aroicon_admin_key");
      toast.error(
        error instanceof Error ? error.message : "Unable to login."
      );
    } finally {
      setBusy(false);
    }
  });

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#f7f6f2] px-4 py-3 sm:px-6">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 size-80 rounded-full bg-[#e8c77b]/15 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 size-80 rounded-full bg-[#17243b]/10 blur-[90px]" />

      {/* Login card */}
      <div className="relative flex flex-1 items-center justify-center py-2">
        <section className="w-full max-w-[410px] overflow-hidden rounded-[24px] border border-[#e9e5dc] bg-white shadow-[0_20px_60px_-30px_rgba(20,33,57,0.25)]">
          <div className="h-[3px] bg-gradient-to-r from-transparent via-[#d8b36b] to-transparent" />

          <div className="p-6 sm:p-7">
            {/* Brand */}
            <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1d304d] to-[#101c30] text-[#e8c77b] shadow-md shadow-[#17243b]/15">
              <Award className="size-6" strokeWidth={1.8} />
            </div>

            <div className="mt-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#b98a3f]">
                AROICON 2026
              </p>

              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#142139]">
                Admin workspace
              </h1>

              <p className="mt-1.5 text-[13px] leading-5 text-slate-500">
                Sign in with your organizer access key to manage delegates
                and certificate permissions.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="adminKey"
                  className="text-xs font-semibold text-[#26354b]"
                >
                  Admin access key
                </Label>

                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

                  <Input
                    id="adminKey"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your admin key"
                    disabled={busy}
                    className="h-10 rounded-xl border-[#e5e7eb] bg-[#fcfcfb] pl-9 text-sm shadow-none placeholder:text-slate-400 focus-visible:border-[#c49a52] focus-visible:ring-[#d8b36b]/20"
                    {...register("adminKey", {
                      required: "Admin key is required.",
                    })}
                  />
                </div>

                {errors.adminKey && (
                  <p className="text-xs font-medium text-red-600">
                    {errors.adminKey.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-xl bg-[#17243b] text-sm font-semibold text-white shadow-md shadow-[#17243b]/15 transition-all hover:bg-[#243754] disabled:opacity-70"
              >
                {busy ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Verifying access...
                  </>
                ) : (
                  <>
                    Continue to dashboard
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>

            {/* Security information */}
            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#e9e5dc] bg-[#f9f8f5] px-3 py-2.5">
              <ShieldCheck className="size-4 shrink-0 text-[#a77b35]" />

              <p className="text-[11px] font-medium text-[#26354b]">
                Secure organizer access
              </p>

              <div className="ml-auto flex shrink-0 items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-semibold text-slate-500">
                  Protected
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Compact reusable footer */}
      <div className="relative mx-auto w-full max-w-6xl">
        <AppFooter className="mt-0" />
      </div>
    </main>
  );
}
