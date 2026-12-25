import Link from "next/link";

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="14" rx="4" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 10.2h10M7 13.8h6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="17.4" cy="14" r="1.15" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="AFT Vehicle Info — home">
      <BrandMark />
      <span className="brand-name">
        <strong>AFT VEHICLE INFO</strong>
        <span>{footer ? "Founded by ANSH AFT" : "Independent vehicle lookup"}</span>
      </span>
    </Link>
  );
}
