"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";

import { normaliseRegistration } from "@/lib/registration";

export function HeroSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reg = normaliseRegistration(value);
    if (!reg) {
      setError("Enter a valid Indian registration number, for example KA01AB1234.");
      return;
    }
    setError("");
    router.push(`/lookup?reg=${encodeURIComponent(reg)}`);
  }

  return (
    <div className="search-shell">
      <form className="search-form" onSubmit={submit} role="search">
        <span className="search-affix" aria-hidden="true">
          <Search size={18} />
        </span>
        <label htmlFor="hero-registration" className="sr-only">
          Indian vehicle registration number
        </label>
        <input
          id="hero-registration"
          name="reg"
          className="search-input"
          placeholder="Enter vehicle number"
          value={value}
          onChange={(event) => {
            setValue(event.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 14));
            if (error) setError("");
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          maxLength={14}
        />
        <button type="submit" className="btn btn-primary search-submit">
          <span>Check vehicle</span>
          <ArrowRight size={16} />
        </button>
      </form>
      {error ? <p className="search-error">{error}</p> : null}
      <p className="search-note">
        <span aria-hidden="true">✦</span>
        Free to use. No login, no CAPTCHA. Only registration details are returned — identifiers
        stay masked.
      </p>
    </div>
  );
}
