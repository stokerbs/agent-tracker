import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { CONTACT } from "@/lib/marketing/contact";
import { isMarketingHost } from "@/lib/marketing/host";
import { SiteChrome } from "@/components/marketing/site-chrome";
import { PrivacyNotice } from "@/components/marketing/privacy-notice";
import { getPrivacyNotice } from "@/lib/marketing/privacy-notice";

import { privacyMetadata } from "@/lib/marketing/privacy-metadata";

// On detectivepulse.com "/privacy" is the Thai website privacy notice (PDPA,
// lead form / assistant / analytics); on the app host it is the Field Agent
// app policy below. Same host switch as src/app/page.tsx.
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host");
  if (!isMarketingHost(host)) {
    return {
      title: "Privacy Policy · Detective Pulse",
      description: "How the Detective Pulse Field Agent app collects, uses, and protects your data.",
    };
  }
  return privacyMetadata("th");
}

const UPDATED = "15 December 2026";
const CONTACT_EMAIL = CONTACT.email;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

/**
 * Public (unauthenticated) privacy policy — required for App Store / Play Store
 * submission and linked from the app. Whitelisted in middleware PUBLIC_PATHS.
 *
 * NOTE: this is a solid baseline; have it reviewed by counsel and confirm it
 * matches your actual data practices before publishing to the stores.
 */
export default async function PrivacyPolicyPage() {
  const host = (await headers()).get("host");
  if (isMarketingHost(host)) {
    return (
      <SiteChrome>
        <PrivacyNotice notice={getPrivacyNotice("th")} />
      </SiteChrome>
    );
  }
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <Link href="/login" className="text-xs text-muted-foreground hover:text-foreground">
        ← Detective Pulse
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-1 text-xs text-muted-foreground">Last updated: {UPDATED}</p>

      <div className="mt-8 space-y-8">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Detective Pulse (&ldquo;we&rdquo;, &ldquo;us&rdquo;) provides an operations platform and a
          Field Agent mobile app for licensed private-investigation teams. This policy explains what
          we collect, why, and the choices you have. It applies to the Detective Pulse web app and
          the iOS/Android Field Agent app.
        </p>

        <Section title="Information we collect">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Account &amp; profile</strong> — name, phone number, email, role, and avatar.</li>
            <li><strong>Location data</strong> — for field agents on duty, GPS position (including in the
              background while the app is active) used to show your position on the operations map. You
              control this through your device&rsquo;s location permission.</li>
            <li><strong>Photos &amp; evidence</strong> — images and files you capture or upload to a case.</li>
            <li><strong>Case intelligence</strong> — documents you upload may be processed by AI to extract
              structured case information that you review before it is saved.</li>
            <li><strong>Device &amp; push tokens</strong> — a push-notification token to deliver assignment,
              message, and emergency alerts.</li>
            <li><strong>Usage &amp; diagnostic data</strong> — basic logs needed to operate and secure the service.</li>
          </ul>
        </Section>

        <Section title="How we use your information">
          <p>To operate the service: authenticate you, assign and manage cases, show agent locations to
            supervisors, store case evidence, deliver notifications, and keep the platform secure. We do
            not sell your personal information or use it for advertising.</p>
        </Section>

        <Section title="Website enquiries (contact form)">
          <p>When you submit the contact form on our public website (detectivepulse.com), we collect
            your <strong>name, phone number or LINE ID, email (optional), the type of matter, and any
            message</strong> you write. We use this information solely to respond to your enquiry and
            provide the consultation or service you request. We do not sell it or use it for advertising.</p>
          <p>Under Thailand&rsquo;s Personal Data Protection Act (PDPA), the legal basis for this
            processing is <strong>your consent</strong>, given by ticking the consent box on the form.
            You may <strong>withdraw consent, or request access to or deletion of</strong> your submitted
            data at any time by emailing us. We keep contact-form submissions only as long as needed to
            handle your enquiry — normally deleted within 12 months of resolution unless you go on to
            engage our services.</p>
        </Section>

        <Section title="Sensitive personal data">
          <p>Identifying details (names, phone numbers, addresses) are encrypted at rest. Surveillance and
            case data are restricted by role and case assignment, so users only see records they are
            authorized to access.</p>
        </Section>

        <Section title="Service providers">
          <p>We share data only with infrastructure providers that process it on our behalf:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Supabase</strong> — database, authentication, and file storage.</li>
            <li><strong>Vercel</strong> — application hosting.</li>
            <li><strong>Google Firebase</strong> — push-notification delivery.</li>
            <li><strong>Anthropic</strong> — AI processing of documents you submit to case intake.</li>
          </ul>
        </Section>

        <Section title="Detective Pulse Reports and Google data">
          <p>Only the app owner can connect Google Analytics. The read-only permission covers the
            Analytics properties the chosen Google account can access. Our app queries only the configured
            detectivepulse.com property. We check its time zone, web stream, measurement ID and domain,
            then use hourly event counts to display totals for page views, form submissions and contact
            clicks in Bangkok time.</p>
          <p>A separate read-only Google Ads connection supplies impressions, clicks and ad cost.
            We check the configured account, currency and time zone before displaying those totals.
            We use these reports only to show the owner how the website and advertising perform.
            We do not sell Google data, use it for ad targeting or model training, or combine it with
            investigation records.</p>
          <p>Vercel processes these reports when the owner opens the dashboard and during the
            daily marketing check at 06:00 Bangkok time. The dashboard also checks Analytics key events,
            its Google Ads link, conversion settings, campaign counts and month-to-date costs to help the
            owner review tracking. These checks cannot change ads, billing or budgets.</p>
          <p>The private marketing workspace in Supabase retains daily totals for page views, form events,
            contact clicks, impressions, ad clicks and cost, plus operational status. Its eleven automated
            roles use those totals for internal reports and recommendations available to the owner. We keep
            this history until the owner requests its removal using the contact below. Revoking access
            stops future reads from that connection and does not erase past reports.</p>
          <p>During sign-in, an encrypted cookie protects the authorization process for up to 10 minutes.
            For repeat access, Supabase stores an encrypted Google Analytics refresh token and a hashed owner identifier.
            A separate key on the server protects the token. Reconnecting replaces the previous
            authorization stored for that owner.</p>
          <p>The owner can revoke Google Analytics access through{" "}
            <a className="text-primary underline" href="https://myaccount.google.com/connections" rel="noreferrer">Google Account connections</a>.
            This does not affect the separate Google Ads connection or erase the encrypted token.
            We retain the token for the connection
            until it is replaced or removed. To request removal of the token and its associated identifier,
            email <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">{CONTACT_EMAIL}</a>.
            Please do not send passwords or tokens.</p>
          <p>Our use and transfer of information received from Google APIs follow the{" "}
            <a className="text-primary underline" href="https://developers.google.com/terms/api-services-user-data-policy" rel="noreferrer">Google API Services User Data Policy</a>,
            including the Limited Use requirements.</p>
        </Section>

        <Section title="Data retention">
          <p>We keep your data while your account is active and as needed to provide the service or meet
            legal obligations. Location history is retained for a limited operational window and then
            deleted. When you delete your account, your login and personal profile data are removed; case
            records you contributed may be retained for the case owner&rsquo;s legal and business needs in a
            form no longer linked to your login.</p>
        </Section>

        <Section title="Your rights & account deletion">
          <p>You can access and update your profile in the app. You can <strong>delete your account at any
            time</strong> from <em>Settings → Profile → Delete account</em>; this permanently removes your
            login and personal profile data and unlinks you from the organization. To request a copy of
            your data or exercise other rights, contact us at the address below.</p>
        </Section>

        <Section title="Children">
          <p>Detective Pulse is a professional tool not intended for anyone under 18, and we do not
            knowingly collect data from children.</p>
        </Section>

        <Section title="Changes to this policy">
          <p>We may update this policy; material changes will be reflected by the &ldquo;last updated&rdquo;
            date above.</p>
        </Section>

        <Section title="Contact">
          <p>
            Questions or requests:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">{CONTACT_EMAIL}</a>.
          </p>
        </Section>
      </div>
    </main>
  );
}
