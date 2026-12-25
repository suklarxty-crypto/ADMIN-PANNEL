import fs from "node:fs";
import { execSync } from "node:child_process";
import { Client } from "pg";

const BASE = "http://localhost:4000";
const MAIL_LOG = "/tmp/mail-capture/mail.jsonl";
const OWNER_EMAIL = "admin@ansh-aft.test";
const OWNER_PASSWORD = process.env.OWNER_PASSWORD;

const failures = [];
let ipCounter = 20;

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`PASS  ${name}`);
  } else {
    console.log(`FAIL  ${name}${detail ? ` :: ${detail}` : ""}`);
    failures.push(name);
  }
}

class Jar {
  constructor() {
    this.map = new Map();
  }
  store(res) {
    const cookies =
      typeof res.headers.getSetCookie === "function"
        ? res.headers.getSetCookie()
        : [];
    for (const cookie of cookies) {
      const pair = cookie.split(";")[0];
      const index = pair.indexOf("=");
      if (index <= 0) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      const expired = /expires=Thu, 01 Jan 1970/i.test(cookie);
      if (expired || value === "") this.map.delete(name);
      else this.map.set(name, value);
    }
  }
  header() {
    return [...this.map].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  hasSession() {
    return [...this.map.keys()].some((name) => name.includes("session_token"));
  }
}

function nextIp() {
  ipCounter = (ipCounter % 250) + 1;
  return `198.51.100.${ipCounter}`;
}

async function post(path, body, { jar, captcha = true, ip } = {}) {
  const headers = {
    "content-type": "application/json",
    origin: BASE,
    "x-forwarded-for": ip ?? nextIp(),
  };
  if (captcha) headers["x-captcha-response"] = "e2e-turnstile-token";
  if (jar) headers.cookie = jar.header();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body ?? {}),
  });
  if (jar) jar.store(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

async function get(path, jar) {
  const headers = { origin: BASE, "x-forwarded-for": nextIp() };
  if (jar) headers.cookie = jar.header();
  const res = await fetch(`${BASE}${path}`, { headers, redirect: "manual" });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json, location: res.headers.get("location") };
}

function readMails() {
  if (!fs.existsSync(MAIL_LOG)) return [];
  return fs
    .readFileSync(MAIL_LOG, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

const KIND_MARKERS = {
  verify: ["one-time code to verify your email", "verify your email address"],
  login: ["sign-in verification code", "sign-in code"],
  reset: ["reset your password"],
};

function extractCode(raw) {
  const html = raw.match(/letter-spacing:4px">(\d{6})</);
  if (html) return html[1];
  const text = raw.match(/is (\d{6})\./);
  if (text) return text[1];
  const all = [...raw.matchAll(/\b(\d{6})\b/g)].map((m) => m[1]);
  return all.length ? all[all.length - 1] : null;
}

async function waitForCode(email, kind, sinceMs) {
  const deadline = Date.now() + 15000;
  const markers = KIND_MARKERS[kind];
  while (Date.now() < deadline) {
    const candidates = readMails().filter((mail) => {
      if (!Array.isArray(mail.to) || !mail.to.includes(email)) return false;
      if (new Date(mail.at).getTime() < sinceMs) return false;
      const lower = String(mail.data).toLowerCase();
      return markers.some((marker) => lower.includes(marker));
    });
    if (candidates.length) {
      const last = candidates[candidates.length - 1];
      const code = extractCode(last.data);
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return null;
}

function ownerTotp() {
  const output = execSync("npm run -s owner:2fa-code", {
    cwd: "/home/user/project",
    encoding: "utf8",
  });
  const match = output.match(/\b(\d{6})\b/);
  if (!match) throw new Error("Could not generate owner TOTP code");
  return match[1];
}

const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const ts = Date.now();
const email = `e2e.otp.${ts}@gmail.com`;
const password = `E2ePass!${ts}`;
const newPassword = `E2eReset!${ts}`;

try {
  console.log("== CAPTCHA enforcement (missing header) ==");
  const noCaptchaSignup = await post("/api/auth/sign-up/email", {
    email: `nocap.${ts}@gmail.com`,
    password,
    name: "No Captcha",
  }, { captcha: false });
  check("sign-up rejected without captcha", noCaptchaSignup.status >= 400, `status ${noCaptchaSignup.status}`);

  const noCaptchaSignin = await post("/api/auth/sign-in/email", {
    email,
    password,
  }, { captcha: false });
  check("sign-in rejected without captcha", noCaptchaSignin.status >= 400, `status ${noCaptchaSignin.status}`);

  const noCaptchaOtp = await post("/api/auth/email-otp/send-verification-otp", {
    email,
    type: "email-verification",
  }, { captcha: false });
  check("email OTP send rejected without captcha", noCaptchaOtp.status >= 400, `status ${noCaptchaOtp.status}`);

  const noCaptcha2faSend = await post("/api/auth/two-factor/send-otp", {}, { captcha: false });
  check("2FA send-otp rejected without captcha", noCaptcha2faSend.status >= 400, `status ${noCaptcha2faSend.status}`);

  const noCaptchaTotp = await post("/api/auth/two-factor/verify-totp", { code: "000000" }, { captcha: false });
  check("TOTP verify rejected without captcha", noCaptchaTotp.status >= 400, `status ${noCaptchaTotp.status}`);

  const blockedPasswordless = await post("/api/auth/sign-in/email-otp", { email, otp: "000000" });
  check("passwordless email sign-in blocked", blockedPasswordless.status === 403, `status ${blockedPasswordless.status}`);

  const blockedLegacyReset = await post("/api/auth/forget-password/email-otp", { email });
  check("legacy email OTP reset blocked", blockedLegacyReset.status === 403, `status ${blockedLegacyReset.status}`);

  console.log("== Register -> verify email -> sign in with email OTP ==");
  const signupAt = Date.now();
  const signup = await post("/api/auth/sign-up/email", {
    email,
    password,
    name: "E2E OTP",
    callbackURL: "/dashboard",
  });
  check("registration accepted with captcha", signup.status === 200, `status ${signup.status} ${JSON.stringify(signup.json)}`);

  const row1 = await db.query(
    'select email_verified, two_factor_enabled, role from "user" where email = $1',
    [email],
  );
  check("new user starts unverified", row1.rows[0]?.email_verified === false, JSON.stringify(row1.rows[0]));
  check("new user has 2FA enabled by default", row1.rows[0]?.two_factor_enabled === true, JSON.stringify(row1.rows[0]));

  const verifyCode = await waitForCode(email, "verify", signupAt);
  check("verification OTP email delivered via SMTP", Boolean(verifyCode));

  const unverifiedSignin = await post("/api/auth/sign-in/email", { email, password });
  check(
    "unverified password sign-in rejected",
    unverifiedSignin.status === 403 || unverifiedSignin.status === 401,
    `status ${unverifiedSignin.status} ${JSON.stringify(unverifiedSignin.json)}`,
  );

  const verifyAt = Date.now() - 1000;
  const freshVerifyCode = (await waitForCode(email, "verify", verifyAt)) ?? verifyCode;
  const verified = await post("/api/auth/email-otp/verify-email", {
    email,
    otp: freshVerifyCode,
  });
  check("email verified with OTP", verified.status === 200 && verified.json?.status === true, `status ${verified.status} ${JSON.stringify(verified.json)}`);

  const row2 = await db.query('select email_verified from "user" where email = $1', [email]);
  check("user marked emailVerified", row2.rows[0]?.email_verified === true, JSON.stringify(row2.rows[0]));

  const jar = new Jar();
  const customerSignin = await post("/api/auth/sign-in/email", { email, password }, { jar });
  check("password sign-in returns 2FA challenge", customerSignin.status === 200 && customerSignin.json?.twoFactorRedirect === true, `status ${customerSignin.status} ${JSON.stringify(customerSignin.json)}`);
  check(
    "customer challenge offers email OTP",
    Array.isArray(customerSignin.json?.twoFactorMethods) && customerSignin.json.twoFactorMethods.includes("otp"),
    JSON.stringify(customerSignin.json?.twoFactorMethods),
  );
  check("no session issued before 2FA", !jar.hasSession(), jar.header() ? "cookies present" : "none");

  const preSession = await get("/api/auth/get-session", jar);
  check("session is empty before 2FA", !preSession.json, JSON.stringify(preSession.json));

  const otpSendAt = Date.now();
  const sendOtp = await post("/api/auth/two-factor/send-otp", {}, { jar });
  check("2FA email OTP sent", sendOtp.status === 200 && sendOtp.json?.status === true, `status ${sendOtp.status} ${JSON.stringify(sendOtp.json)}`);

  const loginCode = await waitForCode(email, "login", otpSendAt);
  check("sign-in OTP email delivered via SMTP", Boolean(loginCode));

  const noCaptchaVerify = await post("/api/auth/two-factor/verify-otp", { code: loginCode ?? "000000" }, { jar, captcha: false });
  check("2FA verify rejected without captcha", noCaptchaVerify.status >= 400, `status ${noCaptchaVerify.status}`);

  const verifyOtpRes = await post("/api/auth/two-factor/verify-otp", { code: loginCode ?? "000000" }, { jar });
  check("2FA email OTP accepted", verifyOtpRes.status === 200 && verifyOtpRes.json?.user?.email === email, `status ${verifyOtpRes.status} ${JSON.stringify(verifyOtpRes.json).slice(0, 200)}`);
  check("session cookie issued after 2FA", jar.hasSession());

  const session = await get("/api/auth/get-session", jar);
  check("authenticated session resolves to customer", session.json?.user?.email === email, JSON.stringify(session.json?.user?.email));

  const profile = await get("/api/customer/profile", jar);
  check("customer profile reachable after OTP", profile.status === 200 && profile.json?.data?.email === email, `status ${profile.status}`);
  check("profile reports mandatory 2FA", profile.json?.data?.twoFactorEnabled === true, JSON.stringify(profile.json?.data?.twoFactorEnabled));

  console.log("== Forgot password with OTP ==");
  const resetRequestAt = Date.now();
  const resetRequest = await post("/api/auth/email-otp/request-password-reset", { email });
  check("reset code requested", resetRequest.status === 200 && resetRequest.json?.success === true, `status ${resetRequest.status} ${JSON.stringify(resetRequest.json)}`);

  const resetCode = await waitForCode(email, "reset", resetRequestAt);
  check("reset OTP email delivered via SMTP", Boolean(resetCode));

  const noCaptchaReset = await post("/api/auth/email-otp/reset-password", {
    email,
    otp: resetCode ?? "000000",
    password: newPassword,
  }, { captcha: false });
  check("password reset rejected without captcha", noCaptchaReset.status >= 400, `status ${noCaptchaReset.status}`);

  const reset = await post("/api/auth/email-otp/reset-password", {
    email,
    otp: resetCode ?? "000000",
    password: newPassword,
  });
  check("password reset with OTP accepted", reset.status === 200 && reset.json?.success === true, `status ${reset.status} ${JSON.stringify(reset.json)}`);

  const weakReset = await post("/api/auth/email-otp/request-password-reset", { email });
  const weakCode = weakReset.status === 200 ? await waitForCode(email, "reset", Date.now() - 1000) : null;
  const weakPassword = await post("/api/auth/email-otp/reset-password", {
    email,
    otp: weakCode ?? "000000",
    password: "short",
  });
  check("weak password rejected by policy", weakPassword.status === 422 || weakPassword.status === 400, `status ${weakPassword.status}`);

  const oldLogin = await post("/api/auth/sign-in/email", { email, password });
  check("old password no longer works", oldLogin.status >= 400, `status ${oldLogin.status}`);
  const newLogin = await post("/api/auth/sign-in/email", { email, password: newPassword });
  check("new password accepted and requires 2FA", newLogin.status === 200 && newLogin.json?.twoFactorRedirect === true, `status ${newLogin.status} ${JSON.stringify(newLogin.json)}`);

  console.log("== Owner mandatory TOTP ==");
  if (!OWNER_PASSWORD) throw new Error("OWNER_PASSWORD env var is required");
  const ownerJar = new Jar();
  const ownerSignin = await post("/api/auth/sign-in/email", {
    email: OWNER_EMAIL,
    password: OWNER_PASSWORD,
  }, { jar: ownerJar });
  check("owner password sign-in returns challenge", ownerSignin.status === 200 && ownerSignin.json?.twoFactorRedirect === true, `status ${ownerSignin.status} ${JSON.stringify(ownerSignin.json)}`);
  check(
    "owner challenge offers TOTP",
    Array.isArray(ownerSignin.json?.twoFactorMethods) && ownerSignin.json.twoFactorMethods.includes("totp"),
    JSON.stringify(ownerSignin.json?.twoFactorMethods),
  );

  const totpCode = ownerTotp();
  const ownerVerify = await post("/api/auth/two-factor/verify-totp", { code: totpCode }, { jar: ownerJar });
  check("owner TOTP accepted", ownerVerify.status === 200 && ownerVerify.json?.user?.email === OWNER_EMAIL, `status ${ownerVerify.status} ${JSON.stringify(ownerVerify.json).slice(0, 200)}`);

  const ownerSession = await get("/api/auth/get-session", ownerJar);
  check("owner session is super_admin", ownerSession.json?.user?.email === OWNER_EMAIL && ownerSession.json?.user?.role === "super_admin", JSON.stringify(ownerSession.json?.user));

  const adminDashboard = await get("/admin/dashboard", ownerJar);
  check("owner can open admin dashboard", adminDashboard.status === 200, `status ${adminDashboard.status} location ${adminDashboard.location}`);

  const disableRes = await post("/api/auth/two-factor/disable", { password: OWNER_PASSWORD }, { jar: ownerJar });
  check("owner cannot disable 2FA", disableRes.status === 403, `status ${disableRes.status} ${JSON.stringify(disableRes.json)}`);

  const ownerRow = await db.query(
    'select two_factor_enabled, email_verified from "user" where email = $1',
    [OWNER_EMAIL],
  );
  check("owner 2FA still enabled in database", ownerRow.rows[0]?.two_factor_enabled === true, JSON.stringify(ownerRow.rows[0]));
  check("owner email still verified", ownerRow.rows[0]?.email_verified === true, JSON.stringify(ownerRow.rows[0]));
} finally {
  await db.query('delete from "user" where email = $1', [email]).catch(() => {});
  await db.query("delete from email_logs where \"to\" = $1", [email]).catch(() => {});
  await db.query("delete from api_rate_limits where identifier = $1", [email]).catch(() => {});
  await db.end();
}

console.log("");
if (failures.length) {
  console.log(`RESULT: ${failures.length} failure(s):`);
  for (const failure of failures) console.log(` - ${failure}`);
  process.exit(1);
}
console.log("RESULT: all checks passed");
