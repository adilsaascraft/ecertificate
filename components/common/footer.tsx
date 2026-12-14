
import { Award, Headset, Phone, Mail, MessageCircle } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";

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
      <div className="h-[3px] bg-gradient-to-r from-transparent via-[#d8b36b] to-transparent" />

      {/* Three-column section */}
      <div className="grid gap-7 px-6 py-7 sm:grid-cols-3 sm:items-center sm:px-8">

        {/* Certificate Support — First on mobile, right on laptop */}
        <div className="order-1 text-center sm:col-start-3 sm:text-right">
          <div className="flex items-center justify-center gap-2 sm:justify-end">
            <Headset className="size-4 text-[#e4c47f]" />

            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#e8c77b]">
              Certificate Support
            </p>
          </div>

          <p className="mt-2 text-sm font-bold text-white">
            Mr. Sathwik V
          </p>

          <div className="mt-2 flex flex-col items-center gap-2 sm:items-end">

            <a
              href="mailto:sathwik.v@saascraft.studio"
              className="inline-flex items-center gap-2 rounded-full border border-[#d8b36b]/30 bg-[#d8b36b]/10 px-4 py-2 text-sm font-extrabold tracking-wide text-[#f0d795] transition-all duration-200 hover:border-[#e8c77b] hover:bg-[#d8b36b]/20 hover:text-white"
            >
              <Mail className="size-4" />
              sathwik.v@saascraft.studio
            </a>

            <a
              href="https://wa.me/919397055082"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Send WhatsApp message to Certificate Support"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm font-extrabold tracking-wide text-emerald-300 transition-all duration-200 hover:border-emerald-400 hover:bg-emerald-500/20 hover:text-white"
            >
              <WhatsAppIcon className="size-6 shrink-0" />
              Send WhatsApp Message
            </a>
          </div>
        </div>

        {/* Technical Support — Center */}
        <div className="order-2 text-center sm:col-start-2 sm:row-start-1">
          <div className="flex items-center justify-center gap-2">
            <Headset className="size-4 text-[#e4c47f]" />

            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#e8c77b]">
              Technical Support
            </p>
          </div>

          <p className="mt-2 text-sm font-bold text-white">
            Mr. M A Rasheed
          </p>

          <a
            href="mailto:adil.rasheed@saascraft.studio"
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#d8b36b]/30 bg-[#d8b36b]/10 px-4 py-2 text-sm font-extrabold tracking-wide text-[#f0d795] transition-all duration-200 hover:border-[#e8c77b] hover:bg-[#d8b36b]/20 hover:text-white"
          >
            <Mail className="size-4" />
            adil.rasheed@saascraft.studio
          </a>

          <a
            href="https://wa.me/919616316925"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Send WhatsApp message to Technical Support"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm font-extrabold tracking-wide text-emerald-300 transition-all duration-200 hover:border-emerald-400 hover:bg-emerald-500/20 hover:text-white"
          >
            <WhatsAppIcon className="size-6 shrink-0" />
            Send WhatsApp Message
          </a>
        </div>

        {/* Conference Branding — Third on mobile, left on laptop */}
        <div className="order-3 text-center sm:col-start-1 sm:row-start-1 sm:text-left">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <Award className="size-5 text-[#e4c47f]" />

            <p className="text-base font-extrabold tracking-wide">
              AROICON 2026
            </p>
          </div>

          <p className="mt-1.5 text-xs font-semibold text-slate-400">
            Official Certificate Download Portal
          </p>

          <p className="mt-4 text-[10px] font-medium tracking-wide text-slate-500">
            © 2026 AROICON. All rights reserved.
          </p>
        </div>
      </div>

      {/* Full-width divider below all three columns */}
      <div className="border-t border-white/[0.10] px-6 py-5 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Designed &amp; Developed by
        </p>

        <p className="mt-2 text-sm font-extrabold tracking-wide text-[#e8c77b]">
          SaaScraft Studio India Pvt. Ltd.
        </p>
      </div>
    </footer>
  );
}
