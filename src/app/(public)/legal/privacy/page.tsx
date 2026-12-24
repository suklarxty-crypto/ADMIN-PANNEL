import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How ANSH AFT API PANNEL collects, uses, stores and deletes account data, API request logs and provider credentials.",
  path: "/legal/privacy",
});

const SECTIONS = [
  {
    title: "Information we collect",
    body: "When you create an account we store your name, email address and a hashed password. When you use the platform we record API requests — the endpoint called, the status code, the response time, the credits charged and the request id. We also record orders, subscriptions, support tickets and audit entries for sensitive actions.",
  },
  {
    title: "How we use your information",
    body: "Your information is used to operate your account: authenticating you, enforcing the plans and quotas you subscribed to, processing payments, logging usage, providing support and notifying you about changes to the APIs you rely on. We do not sell your data.",
  },
  {
    title: "API keys and credentials",
    body: "API keys you generate are stored only as HMAC-SHA-256 hashes; the secret itself is shown once and cannot be recovered. Upstream provider credentials are encrypted with AES-256-GCM before storage and are never returned through the API or shown in the dashboard.",
  },
  {
    title: "Sharing",
    body: "We share information only with the service providers required to run the platform — for example the payment processor handling an order, the email delivery provider sending notifications and the infrastructure provider hosting the database. Each receives only what it needs to perform its function.",
  },
  {
    title: "Retention and deletion",
    body: "Usage logs and invoices are retained while your account is active so that you can reconcile billing and debug integrations. You can request deletion of your account and personal data at any time through support.",
  },
  {
    title: "Security",
    body: "Sessions are stored server-side, sensitive operations are written to an audit log, and administrative actions are restricted by role. No system can guarantee absolute security, but we apply the controls described above to keep exposure low.",
  },
  {
    title: "Your rights",
    body: "You can access and correct your profile data from your dashboard, revoke API keys at any time, and ask for a copy or deletion of your data by contacting support.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-3 text-xs text-[var(--color-subtle)]">
        Last updated {new Date().getFullYear()}
      </p>
      <div className="mt-10 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-base font-semibold">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
