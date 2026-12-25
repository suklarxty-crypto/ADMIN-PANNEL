import { normaliseRegistration } from "@/lib/registration";

export { normaliseRegistration };

export type VehicleAlert = {
  title: string;
  detail: string | null;
  actionLabel: string | null;
  kind: string | null;
};

export type VehicleRecord = {
  regNumber: string;
  maker: string | null;
  model: string | null;
  vehicleClass: string | null;
  category: string | null;
  bodyType: string | null;
  colour: string | null;
  seats: string | null;
  cubicCapacity: string | null;
  cylinders: string | null;
  manufacturingMonthYear: string | null;
  fuelType: string | null;
  fuelNorms: string | null;
  registrationDate: string | null;
  registrationYear: string | null;
  ownership: string | null;
  ownerName: string | null;
  ownerNameMasked: string | null;
  fatherName: string | null;
  mobile: string | null;
  ownerSerial: string | null;
  chassisNumber: string | null;
  engineNumber: string | null;
  vehicleAge: string | null;
  rtoCode: string | null;
  rtoName: string | null;
  stateName: string | null;
  stateCode: string | null;
  unladenWeight: string | null;
  status: string | null;
  statusTone: "good" | "warn" | "danger" | "neutral";
  isCommercial: boolean | null;
  blacklisted: boolean | null;
  hypothecation: boolean | null;
  nocIssued: boolean | null;
  financier: string | null;
  fitnessStatus: string | null;
  fitnessUpto: string | null;
  insuranceCompany: string | null;
  insuranceNo: string | null;
  insuranceStatus: string | null;
  insuranceUpto: string | null;
  insuranceExpired: boolean | null;
  taxStatus: string | null;
  taxUpto: string | null;
  pucStatus: string | null;
  pucNo: string | null;
  pucUpto: string | null;
  pucExpired: boolean | null;
  expiredDocuments: number | null;
  alerts: VehicleAlert[];
  dataOrigin: string | null;
  fetchedAt: string | null;
  dataUpdatedAt: string | null;
  masked: boolean;
};

export type VehicleResult = {
  record: VehicleRecord;
  remaining: number;
  dailyLimit: number;
  cached: boolean;
};

type Upstream = Record<string, unknown>;

export class VehicleLookupError extends Error {
  code: string;
  status: number;
  publicMessage: string;
  retryAfter?: number;

  constructor(code: string, status: number, publicMessage: string, retryAfter?: number) {
    super(publicMessage);
    this.name = "VehicleLookupError";
    this.code = code;
    this.status = status;
    this.publicMessage = publicMessage;
    this.retryAfter = retryAfter;
  }
}

const CACHE_TTL = 10 * 60_000;
const cache = new Map<string, { record: VehicleRecord; expiresAt: number }>();
const inFlight = new Map<string, Promise<VehicleRecord>>();

function text(value: unknown, max = 120): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, max);
}

function bool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function scalar(value: unknown, max = 60): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value).slice(0, max);
  if (typeof value === "string") return text(value, max);
  return null;
}

function dateText(value: unknown): string | null {
  const raw = text(value, 40);
  if (!raw || raw.startsWith("1970-01-01") || raw.startsWith("0000")) return null;
  return raw;
}

function maskName(value: unknown): string | null {
  const raw = text(value, 120);
  if (!raw) return null;
  const parts = raw.split(" ").filter(Boolean).slice(0, 4);
  if (parts.length === 0) return null;
  return parts
    .map((part, index) => {
      const letters = part.replace(/[^A-Za-z]/g, "");
      if (!letters) return "*";
      if (index === 0) return letters;
      return `${letters[0].toUpperCase()}***`;
    })
    .join(" ");
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function mapAlerts(value: unknown): VehicleAlert[] {
  if (!Array.isArray(value)) return [];
  const alerts: VehicleAlert[] = [];
  for (const item of value.slice(0, 4)) {
    if (typeof item !== "object" || item === null) continue;
    const entry = item as Upstream;
    const title = text(entry.title, 80);
    if (!title) continue;
    alerts.push({
      title,
      detail: text(entry.detail, 120),
      actionLabel: text(entry.actionLabel ?? entry.action_label, 60),
      kind: text(entry.kind, 40),
    });
  }
  return alerts;
}

function toneFor(upstream: Upstream): VehicleRecord["statusTone"] {
  const status = `${text(upstream.status) ?? ""}`.toLowerCase();
  if (upstream.blacklisted === true) return "danger";
  if (status.includes("blacklist") || status.includes("scrapped") || status.includes("cancelled")) {
    return "danger";
  }
  if (status.includes("expired") || status.includes("invalid") || status.includes("suspended")) {
    return "warn";
  }
  if (status.includes("active") || status.includes("valid")) return "good";
  return "neutral";
}

function mapRecord(upstream: Upstream, reg: string): VehicleRecord {
  return {
    regNumber: text(upstream.reg_number) ?? reg,
    maker: text(upstream.maker) ?? text(upstream.brand),
    model: text(upstream.model),
    vehicleClass: text(upstream.vehicle_class),
    category: text(upstream.vehicle_kind) ?? text(upstream.body_type),
    bodyType: text(upstream.body_type),
    colour: text(upstream.colour),
    seats: scalar(upstream.seats, 12),
    cubicCapacity: scalar(upstream.cubic_capacity, 20),
    cylinders: scalar(upstream.cylinders, 12),
    manufacturingMonthYear: text(upstream.manufacturing_month_year, 30),
    fuelType: text(upstream.fuel_type, 40),
    fuelNorms: text(upstream.fuel_norms, 60),
    registrationDate: dateText(upstream.registration_date),
    registrationYear: scalar(upstream.registration_year, 10),
    ownership: text(upstream.ownership),
    ownerName: text(upstream.owner_name, 120),
    ownerNameMasked: maskName(upstream.owner_name) ?? text(upstream.owner_name_masked, 120),
    fatherName: text(upstream.father_name, 120),
    mobile: text(upstream.mobile, 20),
    ownerSerial: scalar(upstream.owner_serial, 10),
    chassisNumber: text(upstream.chassis_number, 40),
    engineNumber: text(upstream.engine_number, 40),
    vehicleAge: text(upstream.vehicle_age, 80),
    rtoCode: text(upstream.rto_code, 30),
    rtoName: text(upstream.rto_name),
    stateName: text(upstream.state_name),
    stateCode: text(upstream.state_code, 10),
    unladenWeight: scalar(upstream.unladen_weight_kg, 20),
    status: text(upstream.status, 80),
    statusTone: toneFor(upstream),
    isCommercial: bool(upstream.is_commercial),
    blacklisted: bool(upstream.blacklisted),
    hypothecation: bool(upstream.hypothecation),
    nocIssued: bool(upstream.rto_noc_issued),
    financier: text(upstream.financier, 100),
    fitnessStatus: text(upstream.fitness_status, 80),
    fitnessUpto: dateText(upstream.fitness_upto),
    insuranceCompany: text(upstream.insurance_company),
    insuranceNo: text(upstream.insurance_no, 60),
    insuranceStatus: text(upstream.insurance_status, 80),
    insuranceUpto: dateText(upstream.insurance_upto),
    insuranceExpired: bool(upstream.insurance_expired),
    taxStatus: text(upstream.tax_status, 80),
    taxUpto: dateText(upstream.tax_upto),
    pucStatus: bool(upstream.puc_expired) === true ? "Expired" : dateText(upstream.puc_upto) ? "Valid" : null,
    pucNo: text(upstream.puc_no, 40),
    pucUpto: dateText(upstream.puc_upto),
    pucExpired: bool(upstream.puc_expired),
    expiredDocuments: numberValue(upstream.expired_documents),
    alerts: mapAlerts(upstream.alerts),
    dataOrigin: text(upstream.data_origin, 40),
    fetchedAt: text(upstream.data_fetched_at, 40) ?? new Date().toISOString(),
    dataUpdatedAt: text(upstream.data_updated_at, 40),
    masked: upstream.data_masked === true,
  };
}

function upstreamUrl(reg: string): string {
  const base =
    process.env.VEHICLE_API_BASE_URL?.trim() ||
    "https://vehicle-number-info-by-ansh.vercel.app/api/vahan";
  const url = new URL(base);
  const key = process.env.VEHICLE_API_KEY?.trim();
  if (!key) {
    throw new VehicleLookupError(
      "configuration_error",
      503,
      "Vehicle lookup is not configured yet. Please try again later.",
    );
  }
  url.searchParams.set("key", key);
  url.searchParams.set("num", reg);
  return url.toString();
}

async function fetchUpstream(reg: string): Promise<VehicleRecord> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(upstreamUrl(reg), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    const raw = await response.text();
    if (raw.length > 250_000) {
      throw new VehicleLookupError("invalid_response", 502, "The vehicle service returned an unexpected response.");
    }

    let body: Upstream;
    try {
      body = JSON.parse(raw) as Upstream;
    } catch {
      throw new VehicleLookupError("invalid_response", 502, "The vehicle service returned an unexpected response.");
    }

    if (body.success === false) {
      const code = text(body.error_code, 40) ?? "";
      const message = text(body.message, 160);
      if (code === "INVALID_FORMAT" || code === "INVALID_NUMBER") {
        throw new VehicleLookupError(
          "invalid_registration",
          400,
          "That registration number does not look valid. Check it and try again.",
        );
      }
      if (code === "NOT_FOUND" || code === "NO_DATA" || code === "NOT_FOUND_DATA") {
        throw new VehicleLookupError(
          "not_found",
          404,
          "No registry record was found for that registration number.",
        );
      }
      throw new VehicleLookupError(
        "upstream_error",
        502,
        message || "The vehicle service could not complete this lookup.",
      );
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new VehicleLookupError(
          "provider_limit",
          503,
          "The lookup service is briefly at capacity. Please try again in a minute.",
          60,
        );
      }
      throw new VehicleLookupError("upstream_error", 502, "The vehicle service is unavailable right now.");
    }

    if (!text(body.reg_number) && !text(body.vehicle)) {
      throw new VehicleLookupError(
        "not_found",
        404,
        "No registry record was found for that registration number.",
      );
    }

    return mapRecord(body, reg);
  } catch (error) {
    if (error instanceof VehicleLookupError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new VehicleLookupError(
        "timeout",
        504,
        "The vehicle service took too long to respond. Please try again.",
      );
    }
    throw new VehicleLookupError(
      "network_error",
      502,
      "We could not reach the vehicle service. Please try again shortly.",
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupVehicle(reg: string): Promise<{ record: VehicleRecord; cached: boolean }> {
  const cached = cache.get(reg);
  if (cached && cached.expiresAt > Date.now()) {
    return { record: cached.record, cached: true };
  }
  if (cached) cache.delete(reg);

  const pending = inFlight.get(reg);
  if (pending) {
    return { record: await pending, cached: true };
  }

  const request = fetchUpstream(reg)
    .then((record) => {
      cache.set(reg, { record, expiresAt: Date.now() + CACHE_TTL });
      return record;
    })
    .finally(() => {
      inFlight.delete(reg);
    });

  inFlight.set(reg, request);
  return { record: await request, cached: false };
}
