import { Globe2 } from "lucide-react";

export function OverseasContactNote() {
  return (
    <aside className="mx-auto mb-5 flex max-w-md items-start gap-3 rounded-sm border border-[#d7b574]/30 bg-[#181a1d] px-4 py-3 text-left text-sm leading-relaxed text-[#eee9df]">
      <Globe2 aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#dfbf82]" />
      <div>
        <strong className="block font-semibold text-[#dfbf82]">Contacting us from abroad?</strong>
        For WhatsApp, include your country code. You can also tell us your time zone and when it’s convenient for us to contact you. Thailand uses UTC+7.
      </div>
    </aside>
  );
}
