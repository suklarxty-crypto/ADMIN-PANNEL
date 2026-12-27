import type { Metadata } from "next";
import Link from "next/link";

import { StructuredData } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How AFT Vehicle Info handles session cookies, request data and vehicle lookup information. No Aadhaar, no data selling, no advertising trackers.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy | AFT Vehicle Info",
    description:
      "How AFT Vehicle Info handles cookies, request data and vehicle lookup information — no data selling, no ad trackers.",
    type: "website",
    siteName: "AFT Vehicle Info",
    locale: "en_IN",
    url: "/privacy",
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy | AFT Vehicle Info",
    description: "How AFT Vehicle Info handles cookies and vehicle lookup data.",
  },
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: "https://aft-vehicle-info.vercel.app/privacy",
      name: "Privacy Policy",
      description: "How AFT Vehicle Info handles cookies, request data and vehicle lookup information.",
      isPartOf: { "@id": "https://aft-vehicle-info.vercel.app/#website" },
      inLanguage: "en-IN",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aft-vehicle-info.vercel.app/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "Privacy Policy",
          item: "https://aft-vehicle-info.vercel.app/privacy",
        },
      ],
    },
  ];

  return (
    <>
      <StructuredData data={schema} />
      <div className="prose-page">
      <div className="container-narrow">
        <article className="prose">
          <p className="eyebrow">Legal</p>
          <h1 className="display" style={{ marginTop: 14 }}>
            Privacy policy
          </h1>
          <p className="updated">Last updated: 1 January 2026</p>

          <p>
            AFT VEHICLE INFO is an independent vehicle information platform founded by ANSH AFT.
            This policy explains what the service processes when you use it, why it is needed and
            what is deliberately not collected.
          </p>

          <h2>1. What we process</h2>
          <ul>
            <li>
              <strong>Account details.</strong> To sign in, we store your name and email address and
              a securely hashed password. Your password is never stored or shown in plain text.
            </li>
            <li>
              <strong>Account session.</strong> A signed authentication cookie keeps you signed in
              between visits for the vehicle lookup.
            </li>
            <li>
              <strong>Lookup session identifier.</strong> A separate signed session cookie is used to
              apply daily fair-use limits and to keep request validation consistent. It contains no
              personal profile.
            </li>
            <li>
              <strong>Network information.</strong> Your IP address is read by the server to apply
              rate limiting and short-term abuse protection. It is not permanently bound to your
              session, because mobile networks often change IP addresses.
            </li>
            <li>
              <strong>Lookup request.</strong> The registration number you enter is sent to the
              authorised vehicle information provider so a result can be returned.
            </li>
            <li>
              <strong>Technical logs.</strong> Basic operational information such as request time,
              route and response status may be recorded for reliability and security. We avoid
              logging sensitive personal data.
            </li>
          </ul>

          <h2>2. Cookies</h2>
          <p>
            The service uses an authentication cookie for your signed-in account and a lookup session
            cookie named <code>aft_session</code>. Both are signed and <code>HttpOnly</code>. On
            HTTPS deployments they are marked <code>Secure</code>. Outside production, the
            authentication cookie may use <code>SameSite=None</code> so it works inside preview
            frames. You can clear cookies at any time from your browser settings.
          </p>
          <p>
            We do not use advertising cookies, cross-site tracking pixels, fingerprinting scripts or
            third-party analytics trackers.
          </p>

          <h2>3. What we do not collect</h2>
          <ul>
            <li>No phone number, postal address or payment details for your account — there is nothing to buy.</li>
            <li>No Aadhaar number or other government ID number.</li>
            <li>No CAPTCHA or advertising identifiers. There is no CAPTCHA on this service.</li>
          </ul>

          <h2>4. Vehicle data</h2>
          <p>
            Registration data is retrieved from an authorised vehicle information provider
            configured on our server. Results are presented as returned, including chassis number,
            engine number and owner details where the source provides them; some values may already
            be partially masked by the upstream source. We do not invent, estimate
            or fill in missing vehicle fields.
            Aadhaar numbers are not requested, stored or displayed.
          </p>

          <h2>5. Sharing</h2>
          <p>
            We do not sell personal data. A registration number is shared with the vehicle
            information provider only to fulfil the lookup you requested. Infrastructure providers
            that host or operate the service may process request data on our behalf for security
            and delivery.
          </p>

          <h2>6. Retention</h2>
          <p>
            Your account record stays until you ask for it to be removed. Authentication cookies
            expire according to their session lifetime, and the lookup session cookie expires after
            30 days. Short-lived request tokens expire within minutes. Rate-limit counters are
            temporary and reset daily. Operational logs are kept only as long as needed for security
            and reliability. Results may be held briefly in a short server cache to reduce repeated
            upstream requests; they are not used to build a personal history.
          </p>

          <h2>7. Security</h2>
          <p>
            The service uses server-side validation, email authentication, signed sessions, CSRF
            checks, short-lived request tokens, replay protection, rate limiting, request throttling
            and secure response headers. Passwords are stored as secure hashes. API credentials are
            kept server-side and are never included in the frontend source.
          </p>

          <h2>8. Children</h2>
          <p>
            The service is intended for general audiences and is not directed at children. We do not
            knowingly collect personal information from children.
          </p>

          <h2>9. Your choices</h2>
          <p>
            You can sign out at any time to clear your authentication cookie, and you can clear
            cookies through your browser settings. To remove your account and stored name/email,
            use the contact link below. Vehicle lookups require an account; results show the fields
            returned by the source registry API.
          </p>

          <h2>10. Changes</h2>
          <p>
            This policy may be updated to reflect changes in the service or applicable requirements.
            The latest version will always be published on this page with a revised date.
          </p>

          <h2>11. Contact</h2>
          <p>
            Questions about this policy can be raised at:{" "}
            <a
              href="https://anshaftofficial.github.io/"
              target="_blank"
              rel="noreferrer noopener"
            >
              anshaftofficial.github.io
            </a>
            . For the terms of use, see <Link href="/terms">Terms &amp; conditions</Link>.
          </p>
        </article>
      </div>
    </div>
    </>
  );
}
