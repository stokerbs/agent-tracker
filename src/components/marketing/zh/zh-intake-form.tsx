"use client";

import { LeadForm } from "@/components/marketing/lead-form";
import type { ZH_SERVICES } from "@/lib/marketing/zh/intake-schema";

/** The initial consultation deliberately has no documents or detailed case intake. */
export function ZhIntakeForm({ defaultService }: { defaultService?: (typeof ZH_SERVICES)[number] }) {
  return <LeadForm lang="zh" defaultCaseType={defaultService} chineseIntake />;
}
