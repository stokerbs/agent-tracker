import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { requireRole } from "@/lib/auth";
import { userHasPin } from "@/lib/security/pin-status";
import { AppLockProvider } from "@/components/layout/app-lock";
import { enabledHere } from "./access";
import { decodePlan } from "./plan";
import { MarketingPanel } from "./panel";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = { title: "AI Marketing", robots: { index: false, follow: false } };

export default async function MarketingTeamPage() {
  if (!(await enabledHere())) notFound();
  const admin = await requireRole(["admin"]);
  const plan = decodePlan(process.env.DP_MARKETING_PLAN_V1);
  if (!plan) notFound();
  const hasPin = await userHasPin(admin.id);
  const en = (await getLocale()) === "en";
  return (
    <AppLockProvider hasPin={hasPin}>
      <main className="min-h-screen bg-background p-4 sm:p-6 lg:p-7">
        <MarketingPanel plan={plan} en={en} />
      </main>
    </AppLockProvider>
  );
}
