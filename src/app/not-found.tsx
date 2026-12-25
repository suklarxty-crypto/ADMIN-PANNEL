import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <section className="page-hero">
      <div className="container-narrow" style={{ paddingBlock: "60px 90px" }}>
        <p className="eyebrow">404 · Road ends here</p>
        <h1 className="display" style={{ marginTop: 16, fontSize: "clamp(2.6rem, 9vw, 4.4rem)" }}>
          This page took a wrong turn.
        </h1>
        <p className="lead">
          The address you followed does not exist on AFT VEHICLE INFO. Head back home or start a
          vehicle lookup.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 24 }}>
          <Link href="/" className="btn btn-ghost">
            <ArrowLeft size={15} />
            Back home
          </Link>
          <Link href="/lookup" className="btn btn-primary">
            <Search size={15} />
            Vehicle lookup
          </Link>
        </div>
      </div>
    </section>
  );
}
