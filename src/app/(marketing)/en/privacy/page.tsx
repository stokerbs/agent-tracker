import type { Metadata } from "next";
import { PrivacyNotice } from "@/components/marketing/privacy-notice";
import { getPrivacyNotice } from "@/lib/marketing/privacy-notice";

import { privacyMetadata } from "@/lib/marketing/privacy-metadata";

const notice = getPrivacyNotice("en");

export const metadata: Metadata = privacyMetadata("en");

export default function PrivacyPageEN() {
  return <PrivacyNotice notice={notice} />;
}
