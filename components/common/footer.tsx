
import { Award } from "lucide-react";

interface AppFooterProps {
  className?: string;
  animationDelay?: string;
}

export function AppFooter({
  className = "",
  animationDelay = "250ms",
}: AppFooterProps) {
  return (
    <footer
      className={`portal-enter mt-6 overflow-hidden rounded-[22px] bg-[#142139] text-white shadow-lg shadow-[#17243b]/10 ${className}`}
      style={{ animationDelay }}
    >
      <div className="h-[2px] bg-gradient-to-r from-transparent via-[#d8b36b] to-transparent" />

      <div className="grid gap-6 px-6 py-7 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:px-8">
        {/* Conference branding */}
        <div className="text-center sm:text-left">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <Award className="size-4 text-[#e4c47f]" />

            <p className="text-sm font-bold tracking-wide">
              AROICON 2026
            </p>
          </div>

          <p className="mt-1.5 text-xs text-slate-400">
            Official Certificate Download Portal
          </p>
        </div>

        {/* Divider */}
        <div className="mx-auto h-px w-24 bg-gradient-to-r from-transparent via-[#d8b36b]/60 to-transparent sm:h-12 sm:w-px sm:bg-gradient-to-b" />

        {/* Developer branding */}
        <div className="text-center sm:text-right">
          <p className="text-[11px] font-medium text-slate-400">
            Designed &amp; Developed by
          </p>

          <p className="mt-1 text-[14px] font-bold tracking-wide text-[#e8c77b]">
            SaaScraft Studio India Pvt. Ltd.
          </p>
        </div>
      </div>

      <div className="border-t border-white/[0.07] px-6 py-3 text-center text-[10px] tracking-wide text-slate-500">
        © 2026 AROICON. All rights reserved.
      </div>
    </footer>
  );
}
