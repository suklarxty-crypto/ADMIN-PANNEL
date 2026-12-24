import { ContactForm } from "@/components/public/contact-form";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { pageMetadata } from "@/lib/seo";
import { getSetting } from "@/lib/settings";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Contact the ANSH AFT API PANNEL team about APIs, plans, integrations or support. Official contact page for the platform founded by Ansh Aft.",
  path: "/contact",
});
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const supportEmail = await getSetting<string>("public.support_email", "");
  const responseTime = await getSetting<string>(
    "public.contact_response_time",
    "We usually reply within one business day.",
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          align="left"
          eyebrow="Contact"
          title="Tell us what you need"
          description="Questions about an API, a custom plan or an integration? Send a message and the right person will reply."
        />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <Reveal>
          <ContactForm />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
              <h2 className="text-sm font-semibold">Support</h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                Already have an account? Open a ticket from your dashboard to
                keep the history in one place.
              </p>
              <a
                href="/dashboard/support"
                className="mt-4 inline-flex h-9 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
              >
                Open support center
              </a>
            </div>

            {supportEmail ? (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                <h2 className="text-sm font-semibold">Email</h2>
                <a
                  href={`mailto:${supportEmail}`}
                  className="mt-2 block break-all text-xs text-[var(--color-primary)] hover:underline"
                >
                  {supportEmail}
                </a>
              </div>
            ) : null}

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
              <h2 className="text-sm font-semibold">Response time</h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                {responseTime}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
