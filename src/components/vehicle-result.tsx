"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  Check,
  Clipboard,
  CloudOff,
  FileCheck2,
  Fingerprint,
  Fuel,
  Gauge,
  MapPin,
  Printer,
  Search,
  Sparkles,
} from "lucide-react";

import type { VehicleRecord } from "@/lib/vehicle";

type Props = {
  record: VehicleRecord;
  remaining: number;
  dailyLimit: number;
  cached: boolean;
  onReset: () => void;
};

function spacedReg(value: string): string {
  const standard = value.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{4})$/);
  if (standard) return `${standard[1]} ${standard[2]} ${standard[3]} ${standard[4]}`;
  const bh = value.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
  if (bh) return `${bh[1]} ${bh[2]} ${bh[3]} ${bh[4]}`;
  return value;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function formatDateTime(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function valueTone(value: string | null | boolean | undefined): string {
  if (typeof value === "boolean") return value ? "value-danger" : "value-good";
  if (!value) return "";
  const text = value.toLowerCase();
  if (text.includes("expired") || text.includes("blacklist") || text.includes("cancelled")) {
    return "value-danger";
  }
  if (text.includes("remaining") || text.includes("active") || text.includes("valid")) {
    return "value-good";
  }
  return "";
}

type Row = {
  label: string;
  value: string | null;
  tone?: string;
  mono?: boolean;
};

function RowList({ rows }: { rows: Row[] }) {
  return (
    <dl className="detail-grid">
      {rows.map((row) => (
        <div className="detail-row" key={row.label}>
          <dt>{row.label}</dt>
          <dd className={`${row.tone ?? ""} ${row.mono ? "mono" : ""}`.trim()}>
            {row.value ?? "Not returned"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function VehicleResult({ record, remaining, dailyLimit, cached, onReset }: Props) {
  const [copied, setCopied] = useState(false);
  const [copiedDetails, setCopiedDetails] = useState(false);

  async function copyRegistration() {
    try {
      await navigator.clipboard.writeText(record.regNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const statusTone =
    record.statusTone === "good"
      ? "pill-good"
      : record.statusTone === "danger"
        ? "pill-danger"
        : record.statusTone === "warn"
          ? "pill-warn"
          : "";

  const identity: Row[] = [
    { label: "Maker", value: record.maker },
    { label: "Model", value: record.model },
    { label: "Vehicle class", value: record.vehicleClass },
    { label: "Category", value: record.category },
    { label: "Body type", value: record.bodyType },
    { label: "Colour", value: record.colour },
    { label: "Seats", value: record.seats },
    { label: "Manufactured", value: record.manufacturingMonthYear },
  ];

  const registration: Row[] = [
    { label: "Registration date", value: formatDate(record.registrationDate) },
    { label: "Registration year", value: record.registrationYear },
    { label: "RTO code", value: record.rtoCode, mono: true },
    { label: "RTO", value: record.rtoName },
    { label: "State", value: record.stateName ? `${record.stateName}${record.stateCode ? ` (${record.stateCode})` : ""}` : null },
    { label: "Ownership", value: record.ownership },
    { label: "Owner name", value: record.ownerName ?? record.ownerNameMasked },
    { label: "Father name", value: record.fatherName },
    { label: "Mobile", value: record.mobile, mono: true },
    { label: "Owner serial", value: record.ownerSerial },
    { label: "Financier", value: record.financier },
    { label: "Vehicle age", value: record.vehicleAge },
    { label: "Record status", value: record.status, tone: valueTone(record.status) },
  ];

  const identifiers: Row[] = [
    { label: "Chassis number", value: record.chassisNumber, mono: true },
    { label: "Engine number", value: record.engineNumber, mono: true },
  ];

  const technical: Row[] = [
    { label: "Fuel type", value: record.fuelType },
    { label: "Cubic capacity", value: record.cubicCapacity ? `${record.cubicCapacity} cc` : null },
    { label: "Cylinders", value: record.cylinders },
    { label: "Fuel norms", value: record.fuelNorms },
    { label: "Unladen weight", value: record.unladenWeight ? `${record.unladenWeight} kg` : null },
    { label: "Commercial use", value: record.isCommercial === null ? null : record.isCommercial ? "Yes" : "No", tone: valueTone(record.isCommercial) },
    { label: "Hypothecation", value: record.hypothecation === null ? null : record.hypothecation ? "Yes" : "No" },
    { label: "Blacklisted", value: record.blacklisted === null ? null : record.blacklisted ? "Yes — flagged" : "No", tone: valueTone(record.blacklisted) },
    { label: "NOC issued", value: record.nocIssued === null ? null : record.nocIssued ? "Yes" : "No" },
  ];

  const compliance: Row[] = [
    { label: "Fitness status", value: record.fitnessStatus, tone: valueTone(record.fitnessStatus) },
    { label: "Fitness valid to", value: formatDate(record.fitnessUpto) },
    { label: "Insurance", value: record.insuranceStatus, tone: valueTone(record.insuranceStatus) },
    { label: "Insurer", value: record.insuranceCompany },
    { label: "Policy number", value: record.insuranceNo, mono: true },
    { label: "Policy valid to", value: formatDate(record.insuranceUpto) },
    { label: "Road tax", value: record.taxStatus, tone: valueTone(record.taxStatus) },
    { label: "Tax valid to", value: formatDate(record.taxUpto) },
    { label: "PUC", value: record.pucStatus ?? (record.pucExpired === false && record.pucUpto ? "Valid" : null), tone: valueTone(record.pucStatus) },
    { label: "PUC number", value: record.pucNo, mono: true },
    { label: "PUC valid to", value: formatDate(record.pucUpto) },
    { label: "Expired documents", value: record.expiredDocuments === null ? null : String(record.expiredDocuments), tone: record.expiredDocuments ? "value-danger" : undefined },
  ];

  async function copyDetails() {
    const sections: { heading: string; rows: Row[] }[] = [
      { heading: "Vehicle identity", rows: identity },
      { heading: "Registration & RTO", rows: registration },
      { heading: "Vehicle identifiers", rows: identifiers },
      { heading: "Engine & specification", rows: technical },
      { heading: "Compliance", rows: compliance },
    ];
    const lines: string[] = [`AFT VEHICLE INFO — ${record.regNumber}`];
    for (const section of sections) {
      const values = section.rows.filter((row) => row.value);
      if (!values.length) continue;
      lines.push("", section.heading.toUpperCase());
      for (const row of values) lines.push(`${row.label}: ${row.value}`);
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedDetails(true);
      window.setTimeout(() => setCopiedDetails(false), 1800);
    } catch {
      setCopiedDetails(false);
    }
  }

  const title = [record.maker, record.model].filter(Boolean).join(" ") || record.vehicleClass || "Vehicle record";

  return (
    <article className="result-card" aria-live="polite">
      <header className="result-head">
        <div className="result-head-top">
          <div className="result-reg">
            <small>Registration record</small>
            <span className="plate plate-small">{spacedReg(record.regNumber)}</span>
            <h2 className="result-title">{title}</h2>
            <p className="result-sub">
              {record.vehicleClass ?? "Indian vehicle"}
              {record.stateName ? ` · ${record.stateName}` : ""}
              {record.registrationYear ? ` · ${record.registrationYear}` : ""}
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, justifyContent: "flex-end" }}>
            <span className={`pill ${statusTone}`}>
              <span className="pill-dot" />
              {record.status ?? "Status unavailable"}
            </span>
            <span className="pill">
              <BadgeCheck size={13} />
              Registry response
            </span>
          </div>
        </div>

        <div className="result-actions">
          <button type="button" className="copy-button" onClick={copyRegistration}>
            {copied ? <Check size={13} /> : <Clipboard size={13} />}
            {copied ? "Copied" : "Copy number"}
          </button>
          <button type="button" className="copy-button" onClick={() => void copyDetails()}>
            {copiedDetails ? <Check size={13} /> : <Clipboard size={13} />}
            {copiedDetails ? "Details copied" : "Copy details"}
          </button>
          <button type="button" className="copy-button" onClick={() => window.print()}>
            <Printer size={13} />
            Print
          </button>
          <button type="button" className="copy-button" onClick={onReset}>
            <Search size={13} />
            New lookup
          </button>
          {cached ? (
            <span className="copy-button" title="This result was served from a short-lived server cache">
              <CloudOff size={13} />
              Cached briefly
            </span>
          ) : null}
        </div>
      </header>

      <div className="result-body">
        <section className="detail-section">
          <h3 className="detail-title">
            <Gauge size={13} />
            Vehicle identity
          </h3>
          <RowList rows={identity} />
        </section>

        <section className="detail-section">
          <h3 className="detail-title">
            <MapPin size={13} />
            Registration &amp; RTO
          </h3>
          <RowList rows={registration} />
        </section>

        <section className="detail-section">
          <h3 className="detail-title">
            <Fingerprint size={13} />
            Vehicle identifiers
          </h3>
          <RowList rows={identifiers} />
        </section>

        <section className="detail-section">
          <h3 className="detail-title">
            <Fuel size={13} />
            Engine &amp; specification
          </h3>
          <RowList rows={technical} />
        </section>

        <section className="detail-section">
          <h3 className="detail-title">
            <FileCheck2 size={13} />
            Compliance
          </h3>
          <RowList rows={compliance} />
        </section>

        <section className="detail-section">
          <h3 className="detail-title">
            <CalendarDays size={13} />
            This lookup
          </h3>
          <RowList
            rows={[
              { label: "Lookups left today", value: `${remaining.toLocaleString("en-IN")} of ${dailyLimit.toLocaleString("en-IN")}` },
              { label: "Data source", value: record.dataOrigin },
              { label: "Data fetched", value: formatDateTime(record.fetchedAt) },
              { label: "Source updated", value: formatDateTime(record.dataUpdatedAt) },
            ]}
          />
        </section>

        {record.alerts.length > 0 ? (
          <section className="detail-section">
            <h3 className="detail-title">
              <AlertTriangle size={13} />
              Alerts
            </h3>
            <ul className="alert-list">
              {record.alerts.map((alert, index) => (
                <li className={`alert-item ${alert.kind ? `alert-${alert.kind}` : ""}`.trim()} key={`${alert.title}-${index}`}>
                  <span className="alert-title">{alert.title}</span>
                  {alert.detail ? <span className="alert-detail">{alert.detail}</span> : null}
                  {alert.actionLabel ? <span className="alert-action">{alert.actionLabel}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <footer className="result-foot">
        <p>
          <strong>Data note:</strong> the fields shown are exactly what the source registry API
          returns (some values may already be partially masked upstream). This independent service
          is not a government record and makes no official claim.
        </p>
        <p style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
          <Sparkles size={11} />
          AFT VEHICLE INFO
        </p>
      </footer>
    </article>
  );
}
