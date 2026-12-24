import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--color-background)] px-4 py-12">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-1/3 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.2),transparent_65%)] blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.16),transparent_65%)] blur-3xl" />
      <div className="relative w-full max-w-md">{children}</div>
    </div>
  );
}
