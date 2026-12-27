import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

import { Brand } from "@/components/logo";
import { GithubIcon } from "@/components/github-icon";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-wide">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand footer />
            <p>
              A calm, independent place to read Indian vehicle registration details. Free to use,
              privacy-first by design, and built without challan services or paid plans.
            </p>
          </div>

          <div>
            <p className="footer-heading">Explore</p>
            <div className="footer-links">
              <Link href="/lookup">Vehicle lookup</Link>
              <Link href="/about">About the platform</Link>
              <Link href="/privacy">Privacy policy</Link>
              <Link href="/terms">Terms &amp; conditions</Link>
            </div>
          </div>

          <div>
            <p className="footer-heading">Project</p>
            <div className="footer-links">
              <a
                href="https://github.com/anshaftofficial/anshaftofficial"
                target="_blank"
                rel="noreferrer noopener"
                className="footer-github"
              >
                <GithubIcon size={14} />
                GitHub
                <ArrowUpRight size={12} />
              </a>
              <a
                href="https://anshaftofficial.github.io/"
                target="_blank"
                rel="noreferrer noopener"
                className="footer-github"
              >
                <span aria-hidden="true" style={{ fontSize: 13, lineHeight: 1 }}>◎</span>
                Website
                <ArrowUpRight size={12} />
              </a>
              <span style={{ fontSize: 12, lineHeight: 1.6, color: "var(--color-muted)" }}>
                Founded by ANSH AFT
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  color: "var(--color-muted)",
                }}
              >
                <ShieldCheck size={13} />
                Email sign-in only
              </span>
            </div>
          </div>
        </div>

        <div className="footer-note">
          <p>
            © 2026 AFT VEHICLE INFO. All Rights Reserved. Independent Vehicle Information
            Platform.
          </p>
          <p style={{ maxWidth: "54ch" }}>
            Not affiliated with the Government of India, the Ministry of Road Transport and
            Highways, Vahan, or Parivahan.
          </p>
        </div>
      </div>
    </footer>
  );
}
