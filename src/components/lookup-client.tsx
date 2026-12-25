"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Info,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  WifiOff,
} from "lucide-react";

import { normaliseRegistration } from "@/lib/registration";
import type { VehicleRecord } from "@/lib/vehicle";
import { VehicleResult } from "@/components/vehicle-result";

type LookupState = "idle" | "loading" | "success" | "error";

type ApiBody = {
  ok?: boolean;
  error?: string;
  code?: string;
  data?: VehicleRecord;
  remaining?: number;
  dailyLimit?: number;
  cached?: boolean;
};

class LookupFailure extends Error {
  code: string;

  constructor(message: string, code = "lookup_failed") {
    super(message);
    this.code = code;
  }
}

function SkeletonResult() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ width: 90, height: 10, marginBottom: 12 }} />
          <div className="skeleton" style={{ width: 180, height: 26, marginBottom: 12 }} />
          <div className="skeleton" style={{ width: 130, height: 11 }} />
        </div>
        <div className="skeleton" style={{ width: 110, height: 30, borderRadius: 999 }} />
      </div>
      <div style={{ marginTop: 26 }}>
        {[0, 1, 2, 3, 4].map((row) => (
          <div className="skeleton-row" key={row}>
            <div className="skeleton" style={{ width: `${55 + row * 6}%`, height: 11 }} />
            <div className="skeleton" style={{ width: `${38 + (row % 3) * 12}%`, height: 11, justifySelf: "end" }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
        <div className="skeleton" style={{ width: 96, height: 34, borderRadius: 999 }} />
        <div className="skeleton" style={{ width: 82, height: 34, borderRadius: 999 }} />
      </div>
    </div>
  );
}

export function LookupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = searchParams.get("reg") ?? "";

  const [value, setValue] = useState(initial.toUpperCase());
  const [state, setState] = useState<LookupState>("idle");
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [record, setRecord] = useState<VehicleRecord | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [dailyLimit, setDailyLimit] = useState(1000);
  const [cached, setCached] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const autoRef = useRef<string | null>(null);
  const sequence = useRef(0);

  useEffect(() => {
    let active = true;
    fetch("/api/session", { cache: "no-store", credentials: "same-origin" })
      .then((res) => res.json())
      .then((body: ApiBody & { dailyLimit?: number }) => {
        if (!active) return;
        if (typeof body.remaining === "number") setRemaining(body.remaining);
        if (typeof body.dailyLimit === "number") setDailyLimit(body.dailyLimit);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runLookup = useCallback(async (raw: string) => {
    const reg = normaliseRegistration(raw);
    if (!reg) {
      setState("error");
      setError("Use a valid Indian registration number, for example KA01AB1234.");
      setErrorCode("invalid_registration");
      return;
    }

    const current = sequence.current + 1;
    sequence.current = current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setValue(reg);
    setState("loading");
    setError("");
    setErrorCode("");
    setRecord(null);

    try {
      const tokenResponse = await fetch("/api/token", {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      const tokenBody = (await tokenResponse.json().catch(() => ({}))) as ApiBody & {
        token?: string;
        csrfToken?: string;
      };
      if (!tokenResponse.ok || !tokenBody.token || !tokenBody.csrfToken) {
        throw new LookupFailure(
          tokenBody.error ?? "We could not start a secure lookup. Please refresh and try again.",
          tokenBody.code ?? "token_failed",
        );
      }

      const response = await fetch("/api/vehicle", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-AFT-Token": tokenBody.token,
          "X-AFT-CSRF": tokenBody.csrfToken,
        },
        body: JSON.stringify({ reg }),
      });
      const body = (await response.json().catch(() => ({}))) as ApiBody;

      if (!response.ok || !body.ok || !body.data) {
        throw new LookupFailure(
          body.error ?? "The lookup could not be completed. Please try again.",
          body.code ?? "lookup_failed",
        );
      }

      if (sequence.current !== current) return;
      setRecord(body.data);
      setCached(Boolean(body.cached));
      if (typeof body.remaining === "number") setRemaining(body.remaining);
      if (typeof body.dailyLimit === "number") setDailyLimit(body.dailyLimit);
      setState("success");

      const url = `/lookup?reg=${encodeURIComponent(reg)}`;
      window.history.replaceState(null, "", url);
    } catch (caught) {
      if (controller.signal.aborted || sequence.current !== current) return;
      const failure =
        caught instanceof LookupFailure
          ? caught
          : new LookupFailure(
              "We could not reach the lookup service. Check your connection and try again.",
              "network_error",
            );
      if (failure.code === "auth_required") {
        router.replace(`/auth/sign-in?redirectTo=${encodeURIComponent(`/lookup?reg=${reg}`)}`);
        return;
      }
      setState("error");
      setError(failure.message);
      setErrorCode(failure.code);
    }
  }, [router]);

  useEffect(() => {
    const candidate = normaliseRegistration(searchParams.get("reg"));
    if (!candidate || autoRef.current === candidate) return;
    autoRef.current = candidate;
    void runLookup(candidate);
  }, [runLookup, searchParams]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    autoRef.current = normaliseRegistration(value);
    void runLookup(value);
  }

  function reset() {
    abortRef.current?.abort();
    sequence.current += 1;
    autoRef.current = null;
    setValue("");
    setRecord(null);
    setError("");
    setErrorCode("");
    setState("idle");
    window.history.replaceState(null, "", "/lookup");
  }

  function tryExample() {
    setValue("KA01AB1234");
    autoRef.current = "KA01AB1234";
    void runLookup("KA01AB1234");
  }

  const isRateLimit = errorCode.includes("rate") || errorCode.includes("limit") || errorCode.includes("blocked");

  return (
    <div className="lookup-layout">
      <div className="lookup-main">
        <div className="search-shell" style={{ marginTop: 20, maxWidth: "100%" }}>
          <form className="search-form" onSubmit={submit} role="search">
            <span className="search-affix" aria-hidden="true">
              <Search size={18} />
            </span>
            <label htmlFor="lookup-registration" className="sr-only">
              Indian vehicle registration number
            </label>
            <input
              id="lookup-registration"
              name="reg"
              className="search-input"
              placeholder="Enter vehicle number"
              value={value}
              onChange={(event) => {
                setValue(event.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 14));
                if (state === "error") {
                  setState(record ? "success" : "idle");
                  setError("");
                }
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={14}
            />
            <button type="submit" className="btn btn-primary search-submit" disabled={state === "loading"}>
              {state === "loading" ? (
                <>
                  <LoaderCircle size={16} className="spin" />
                  <span>Checking</span>
                </>
              ) : (
                <>
                  <span>Check vehicle</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
              marginTop: 12,
            }}
          >
            <span style={{ fontSize: 11.5, color: "var(--color-muted)" }}>Example format:</span>
            <button
              type="button"
              className="copy-button mono"
              onClick={tryExample}
              style={{ letterSpacing: "0.05em" }}
            >
              KA01AB1234
            </button>
            <span className="pill" style={{ minHeight: 27, fontSize: 10.5 }}>
              <ShieldCheck size={12} />
              No CAPTCHA
            </span>
          </div>
        </div>

        <div aria-live="polite" aria-busy={state === "loading"}>
          {state === "loading" ? (
            <>
              <div className="state-card" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <LoaderCircle size={17} className="spin" style={{ color: "var(--color-forest)" }} />
                <p style={{ margin: 0 }}>
                  Verifying <strong className="mono">{normaliseRegistration(value) ?? value}</strong>{" "}
                  with the registry service…
                </p>
              </div>
              <SkeletonResult />
            </>
          ) : null}

          {state === "error" ? (
            <div className="state-card" role="alert">
              <h2>
                <span className="state-icon">
                  {isRateLimit ? <Timer size={17} /> : errorCode === "network_error" ? <WifiOff size={17} /> : <AlertCircle size={17} />}
                </span>
                {isRateLimit ? "Please slow down" : "Lookup not completed"}
              </h2>
              <p>{error}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void runLookup(value)}>
                  Try again
                  <ArrowRight size={14} />
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={tryExample}>
                  Use example number
                </button>
              </div>
            </div>
          ) : null}

          {state === "idle" ? (
            <div className="state-card">
              <h2>
                <span className="field-icon" aria-hidden="true" style={{ width: 34, height: 34 }}>
                  <Info size={16} />
                </span>
                Ready for a registration number
              </h2>
              <p>
                Enter a number above to read its vehicle record. Results include identity,
                registration, RTO and compliance fields — never challan or fine information.
              </p>
            </div>
          ) : null}

          {state === "success" && record ? (
            <VehicleResult
              record={record}
              remaining={remaining ?? dailyLimit}
              dailyLimit={dailyLimit}
              cached={cached}
              onReset={reset}
            />
          ) : null}
        </div>
      </div>

      <aside className="lookup-aside" aria-label="Lookup information">
        <div className="card quota-card">
          <p className="lookup-panel" style={{ padding: 0 }}>
            <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-muted)" }}>
              Free daily allowance
            </span>
          </p>
          <p className="quota-value">
            {remaining === null ? dailyLimit.toLocaleString("en-IN") : remaining.toLocaleString("en-IN")}
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted)", letterSpacing: 0 }}>
              {" "}
              left
            </span>
          </p>
          <p>
            Fair-use limit of {dailyLimit.toLocaleString("en-IN")} lookups per session per day.
            Resets at midnight UTC. No payment, ever.
          </p>
        </div>

        <div className="card lookup-panel">
          <h2>What this checks</h2>
          <ul>
            <li>
              <Check size={13} style={{ marginTop: 2, color: "var(--color-good)" }} />
              Maker, model and vehicle class
            </li>
            <li>
              <Check size={13} style={{ marginTop: 2, color: "var(--color-good)" }} />
              Fuel, registration date and RTO
            </li>
            <li>
              <Check size={13} style={{ marginTop: 2, color: "var(--color-good)" }} />
              Insurance, fitness, tax and PUC
            </li>
            <li>
              <Check size={13} style={{ marginTop: 2, color: "var(--color-good)" }} />
              Status, ownership and vehicle age
            </li>
            <li>
              <Check size={13} style={{ marginTop: 2, color: "var(--color-good)" }} />
              Full owner name when provided
            </li>
          </ul>
        </div>

        <div className="card lookup-panel">
          <h2>Data handling</h2>
          <ul>
            <li>
              <ShieldCheck size={13} style={{ marginTop: 2, color: "var(--color-forest)" }} />
              Owner name shown in full when the source provides it
            </li>
            <li>
              <ShieldCheck size={13} style={{ marginTop: 2, color: "var(--color-forest)" }} />
              Chassis and engine numbers shown as returned by the source
            </li>
            <li>
              <ShieldCheck size={13} style={{ marginTop: 2, color: "var(--color-forest)" }} />
              Contact details and addresses shown where available
            </li>
          </ul>
        </div>

        <div className="card lookup-panel" style={{ background: "var(--color-forest-deep)", color: "#f7f6ed", borderColor: "transparent" }}>
          <h2 style={{ color: "rgba(247,246,237,0.6)" }}>A note on scope</h2>
          <p style={{ marginTop: 10, fontSize: 12, lineHeight: 1.65, color: "rgba(247,246,237,0.72)" }}>
            AFT VEHICLE INFO is only a vehicle information lookup. It does not check challans, fines
            or payments.
          </p>
          <p style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 12, fontSize: 10.5, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-lime)" }}>
            <Sparkles size={12} />
            Founded by ANSH AFT
          </p>
        </div>
      </aside>
    </div>
  );
}
