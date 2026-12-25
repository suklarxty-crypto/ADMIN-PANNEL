import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How AFT VEHICLE INFO handles session cookies, request data and vehicle lookup information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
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
              <strong>Session identifier.</strong> A signed session cookie is used to apply daily
              fair-use limits and to keep request validation consistent. It is not a user account
              and does not contain a profile.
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
            The service uses one essential cookie named <code>aft_session</code>. It is signed,
            <code> HttpOnly</code>, uses <code>SameSite=Lax</code> and is marked <code>Secure</code>{" "}
            on HTTPS deployments. Its lifetime is 30 days and it can be cleared at any time from
            your browser settings.
          </p>
          <p>
            We do not use advertising cookies, cross-site tracking pixels, fingerprinting scripts or
            third-party analytics trackers.
          </p>

          <h2>3. What we do not collect</h2>
          <ul>
            <li>No name, email address, phone number or postal address.</li>
            <li>No account, password or payment details — there is nothing to buy.</li>
            <li>No owner, chassis, engine or contact details in public results.</li>
            <li>No CAPTCHA or advertising identifiers. There is no CAPTCHA on this service.</li>
          </ul>

          <h2>4. Vehicle data</h2>
          <p>
            Registration data is retrieved from an authorised vehicle information provider
            configured on our server. Results are presented as returned. We do not invent, estimate
            or fill in missing vehicle fields. Sensitive identifiers such as owner name, chassis
            number, engine number and contact details are filtered out before a response reaches
            your browser.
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
            Session cookies expire after 30 days. Short-lived request tokens expire within minutes.
            Rate-limit counters are temporary and reset daily. Operational logs are kept only as long
            as needed for security and reliability. Results may be held briefly in a short server
            cache to reduce repeated upstream requests; they are not used to build a personal
            history.
          </p>

          <h2>7. Security</h2>
          <p>
            The service uses server-side validation, signed sessions, CSRF checks, short-lived
            request tokens, replay protection, rate limiting, request throttling and secure response
            headers. API credentials are kept server-side and are never included in the frontend
            source.
          </p>

          <h2>8. Children</h2>
          <p>
            The service is intended for general audiences and is not directed at children. We do not
            knowingly collect personal information from children.
          </p>

          <h2>9. Your choices</h2>
          <p>
            You can clear the session cookie through your browser and continue to use the lookup;
            a new session will be created when needed. Because no account exists, there is no profile
            to delete. You can use the service without providing any personal details.
          </p>

          <h2>10. Changes</h2>
          <p>
            This policy may be updated to reflect changes in the service or applicable requirements.
            The latest version will always be published on this page with a revised date.
          </p>

          <h2>11. Contact</h2>
          <p>
            Questions about this policy can be raised through the project repository:{" "}
            <a
              href="https://github.com/anshaftofficial/anshaftofficial"
              target="_blank"
              rel="noreferrer noopener"
            >
              github.com/anshaftofficial/anshaftofficial
            </a>
            . For the terms of use, see <Link href="/terms">Terms &amp; conditions</Link>.
          </p>
        </article>
      </div>
    </div>
  );
}
