import type { LucideIcon } from "lucide-react";

export function FieldIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="field-icon" aria-hidden="true">
      <Icon size={17} strokeWidth={1.9} />
    </span>
  );
}
