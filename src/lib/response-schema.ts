/**
 * Infers a response schema from an actual upstream response and produces a
 * sanitized sample that is safe to publish in public documentation.
 */

export type FieldType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "null"
  | "array"
  | "object"
  | "unknown";

export type ResponseField = {
  path: string;
  type: FieldType;
  nullable: boolean;
  description: string | null;
  sample: unknown;
};

export type ResponseSchema = {
  fields: ResponseField[];
  rootType: FieldType;
  fieldCount: number;
};

export type ContentKind =
  | "json"
  | "text"
  | "html"
  | "image"
  | "pdf"
  | "binary"
  | "xml"
  | "empty"
  | "unknown";

/** Detects the payload kind from the response content type. */
export function detectContentKind(contentType: string | null): ContentKind {
  const type = (contentType ?? "").toLowerCase();
  if (!type) return "unknown";
  if (type.includes("json")) return "json";
  if (type.includes("html")) return "html";
  if (type.includes("xml")) return "xml";
  if (type.includes("pdf")) return "pdf";
  if (type.includes("image/")) return "image";
  if (type.startsWith("text/")) return "text";
  if (type.includes("octet-stream") || type.includes("multipart")) return "binary";
  return "unknown";
}

function valueType(value: unknown): FieldType {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  switch (typeof value) {
    case "string":
      return "string";
    case "number":
      return Number.isInteger(value) ? "integer" : "number";
    case "boolean":
      return "boolean";
    case "object":
      return "object";
    default:
      return "unknown";
  }
}

const MAX_DEPTH = 6;
const MAX_FIELDS = 400;

/**
 * Walks a real payload and records the observed field paths, their types and
 * whether they were null. Nothing is invented: only fields that were actually
 * present are listed.
 */
export function inferSchema(payload: unknown): ResponseSchema {
  const fields: ResponseField[] = [];
  const seen = new Set<string>();
  // Field samples share one budget so a large payload cannot multiply the
  // stored schema size by the number of fields.
  const fieldBudget = { bytes: MAX_SAMPLE_BYTES };

  const walk = (value: unknown, path: string, depth: number) => {
    if (fields.length >= MAX_FIELDS) return;
    if (depth > MAX_DEPTH) return;

    const type = valueType(value);

    if (type === "object") {
      const record = value as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        if (fields.length >= MAX_FIELDS) return;
        const childPath = path ? `${path}.${key}` : key;
        if (!seen.has(childPath)) {
          seen.add(childPath);
          const childType = valueType(record[key]);
          fields.push({
            path: childPath,
            type: childType,
            nullable: record[key] === null,
            description: null,
            sample: redactValue(record[key], key, 0, fieldBudget),
          });
        }
        walk(record[key], childPath, depth + 1);
      }
      return;
    }

    if (type === "array") {
      const items = value as unknown[];
      if (items.length > 0) {
        walk(items[0], `${path}[]`, depth + 1);
      }
      return;
    }
  };

  walk(payload, "", 0);

  return {
    fields,
    rootType: valueType(payload),
    fieldCount: fields.length,
  };
}

const SENSITIVE_KEY_PATTERN =
  /(api[_-]?key|token|secret|password|passwd|authorization|auth|bearer|session|cookie|otp|pin|aadhaar|aadhar|pan|pan_number|card|card_number|cvv|ifsc|account|account_number|phone|mobile|email|owner|chassis|engine|rto|address|licence|license|dl|vin|utr|upi)/i;

/** Keys whose values must never be published. */
export function isSensitiveKey(key: string) {
  return SENSITIVE_KEY_PATTERN.test(key);
}

const PHONE_PATTERN = /^[+]?[\d\s-]{10,15}$/;
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/**
 * Replaces sensitive values with a placeholder. The shape of the value is
 * preserved so the documentation still describes the real response.
 */
/**
 * Bounds applied to every published sample. Real upstreams can return very
 * large documents (a npm packument is megabytes) and those must never be
 * copied into the documentation store.
 */
export const MAX_SAMPLE_KEYS = 50;
export const MAX_SAMPLE_ARRAY = 10;
export const MAX_SAMPLE_STRING = 300;
export const MAX_SAMPLE_DEPTH = 4;
/** Hard ceiling for one published sample, in bytes. */
export const MAX_SAMPLE_BYTES = 32_000;

type Budget = { bytes: number };

export function redactValue(
  value: unknown,
  key?: string,
  depth = 0,
  budget: Budget = { bytes: MAX_SAMPLE_BYTES },
): unknown {
  if (key && isSensitiveKey(key)) {
    if (typeof value === "number") return 0;
    if (typeof value === "boolean") return false;
    if (Array.isArray(value)) return [];
    if (value === null) return null;
    return "[redacted]";
  }

  if (budget.bytes <= 0) return "[truncated]";

  if (typeof value === "string") {
    if (EMAIL_PATTERN.test(value)) {
      budget.bytes -= 18;
      return "[email redacted]";
    }
    if (PHONE_PATTERN.test(value) && value.replace(/\D/g, "").length >= 10) {
      budget.bytes -= 18;
      return "[phone redacted]";
    }
    const text = redactText(value).slice(0, MAX_SAMPLE_STRING);
    budget.bytes -= text.length + 2;
    return text;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    budget.bytes -= 12;
    return value;
  }

  if (Array.isArray(value)) {
    budget.bytes -= 2;
    return value
      .slice(0, MAX_SAMPLE_ARRAY)
      .map((item) => {
        budget.bytes -= 1;
        return redactValue(item, undefined, depth + 1, budget);
      });
  }

  if (value && typeof value === "object") {
    if (depth >= MAX_SAMPLE_DEPTH) return "[truncated]";
    const out: Record<string, unknown> = {};
    let count = 0;
    budget.bytes -= 2;
    for (const [childKey, childValue] of Object.entries(
      value as Record<string, unknown>,
    )) {
      if (count >= MAX_SAMPLE_KEYS) break;
      if (budget.bytes <= 0) {
        out["[truncated]"] = true;
        break;
      }
      budget.bytes -= childKey.length + 8;
      count += 1;
      out[childKey] = redactValue(childValue, childKey, depth + 1, budget);
    }
    return out;
  }

  budget.bytes -= 4;
  return value;
}

const SECRET_ASSIGNMENT_PATTERN =
  /(["']?\b(?:api[_-]?key|apiKey|token|access[_-]?token|refresh[_-]?token|secret|client[_-]?secret|password|passwd|authorization|auth|bearer|session[_-]?id|cookie|otp|pin|private[_-]?key|signature)\b["']?\s*[:=]\s*)("?)([^"'\s,;}&]{1,})("?)/gi;

const EMAIL_ASSIGNMENT_PATTERN =
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

/**
 * Redacts credentials, e-mail addresses and phone numbers inside a plain
 * text payload so a non-JSON response can never publish a secret.
 */
export function redactText(text: string) {
  let out = text.replace(
    SECRET_ASSIGNMENT_PATTERN,
    (_match, prefix: string, quote: string) =>
      `${prefix}${quote}[redacted]${quote}`,
  );
  out = out.replace(EMAIL_ASSIGNMENT_PATTERN, "[email redacted]");
  out = out.replace(
    /(?<![\d+])\+?\d[\d\s-]{9,14}\d(?![\d])/g,
    "[phone redacted]",
  );
  return out;
}

/** Produces the sanitized sample stored alongside the observed response. */
export function sanitizeSample(payload: unknown) {
  return redactValue(payload);
}

/**
 * Human readable description of an observed field, generated from the actual
 * response only.
 */
export function describeField(field: ResponseField): string | null {
  switch (field.type) {
    case "string":
      return field.nullable ? "Text value (may be null)" : "Text value";
    case "integer":
      return field.nullable ? "Whole number (may be null)" : "Whole number";
    case "number":
      return field.nullable ? "Decimal number (may be null)" : "Decimal number";
    case "boolean":
      return field.nullable ? "True/false flag (may be null)" : "True/false flag";
    case "array":
      return field.nullable ? "List of values (may be null)" : "List of values";
    case "object":
      return field.nullable ? "Nested object (may be null)" : "Nested object";
    case "null":
      return "Always null in the observed response";
    default:
      return null;
  }
}
