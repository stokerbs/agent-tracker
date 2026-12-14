import type { Metadata } from "next";
import { PrivacyNotice } from "@/components/marketing/privacy-notice";
import { getPrivacyNotice } from "@/lib/marketing/privacy-notice";

import { privacyMetadata } from "@/lib/marketing/privacy-metadata";

const notice = getPrivacyNotice("zh");

export const metadata: Metadata = privacyMetadata("zh");

export default function PrivacyPageZH() {
  return <PrivacyNotice notice={notice} />;
}
