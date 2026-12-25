const STANDARD_REG = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;
const BH_REG = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;
const CLASSIC_REG = /^[A-Z]{2}[0-9]{1,2}[0-9]{4}$/;

export function normaliseRegistration(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 13);
  if (!cleaned) return null;
  if (STANDARD_REG.test(cleaned) || BH_REG.test(cleaned) || CLASSIC_REG.test(cleaned)) {
    return cleaned;
  }
  return null;
}
