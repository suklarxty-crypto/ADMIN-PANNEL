"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, Smartphone, LogOut } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingSkeleton } from "@/components/ui/feedback";
import { authClient } from "@/lib/auth-client";
import { relativeTime } from "@/lib/utils";

type SessionRow = {
  id: string;
  token: string;
  createdAt: string;
  ipAddress: string | null;
  userAgent: string | null;
};

export default function CustomerSecurityPage() {
  const router = useRouter();
  const [sessions, setSessions] = React.useState<SessionRow[]>([]);
  const [twoFactorEnabled, setTwoFactorEnabled] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [mfaCode, setMfaCode] = React.useState("");
  const [mfaBusy, setMfaBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const list = await authClient.listSessions();
      setSessions(
        ((list.data ?? []) as unknown as SessionRow[]).map((row) => ({
          ...row,
          createdAt:
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : String(row.createdAt),
        })),
      );

      const profile = await fetch("/api/customer/profile", {
        cache: "no-store",
      });
      const payload = await profile.json();
      if (profile.ok) {
        setTwoFactorEnabled(Boolean(payload.data?.twoFactorEnabled));
      }
    } catch {
      setError("Could not load your security settings.");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    if (newPassword.length < 10) {
      setError("Use at least 10 characters for the new password.");
      return;
    }
    setSavingPassword(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (result.error) {
        setError(result.error.message ?? "Could not change your password.");
        return;
      }
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch {
      setError("Could not change your password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function enableTwoFactor() {
    setError(null);
    setMfaBusy(true);
    try {
      const result = await authClient.twoFactor.enable({ password: currentPassword });
      if (result.error) {
        setError(result.error.message ?? "Could not enable two-factor authentication.");
        return;
      }
      toast.success("Two-factor enabled. Verify the code to finish.");
      setTwoFactorEnabled(true);
    } catch {
      setError("Could not enable two-factor authentication.");
    } finally {
      setMfaBusy(false);
    }
  }

  async function disableTwoFactor() {
    setError(null);
    setMfaBusy(true);
    try {
      const result = await authClient.twoFactor.disable({ password: currentPassword });
      if (result.error) {
        setError(result.error.message ?? "Could not disable two-factor authentication.");
        return;
      }
      toast.success("Two-factor disabled");
      setTwoFactorEnabled(false);
      setMfaCode("");
    } catch {
      setError("Could not disable two-factor authentication.");
    } finally {
      setMfaBusy(false);
    }
  }

  async function verifyTotp() {
    setError(null);
    setMfaBusy(true);
    try {
      const result = await authClient.twoFactor.verifyTotp({ code: mfaCode.trim() });
      if (result.error) {
        setError(result.error.message ?? "That code was not accepted.");
        return;
      }
      toast.success("Two-factor verified");
      setMfaCode("");
      await load();
    } catch {
      setError("That code was not accepted.");
    } finally {
      setMfaBusy(false);
    }
  }

  async function revokeSession(token: string) {
    try {
      await authClient.revokeSession({ token });
      toast.success("Session revoked");
      await load();
    } catch {
      toast.error("Could not revoke that session.");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Security"
        description="Password, two-factor authentication and active sessions."
      />

      {error ? (
        <p className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.06)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}

      <Card className="max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Password
            </CardTitle>
            <CardDescription className="mt-1">
              Changing your password signs out every other device.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={10}
                required
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={10}
                required
              />
            </div>
            <Button type="submit" disabled={savingPassword}>
              {savingPassword ? "Updating…" : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Two-factor authentication
            </CardTitle>
            <CardDescription className="mt-1">
              Protect the account with a TOTP code from your authenticator app.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <span className="text-xs">Status</span>
            {twoFactorEnabled ? (
              <Badge variant="success">Enabled</Badge>
            ) : (
              <Badge variant="warning">Not enabled</Badge>
            )}
          </div>

          {twoFactorEnabled ? (
            <>
              <div className="flex items-center gap-3">
                <Input
                  value={mfaCode}
                  onChange={(event) => setMfaCode(event.target.value)}
                  placeholder="6-digit code"
                  inputMode="numeric"
                  maxLength={6}
                />
                <Button variant="outline" onClick={verifyTotp} disabled={mfaBusy || mfaCode.length < 6}>
                  Verify
                </Button>
              </div>
              <Button variant="danger" onClick={disableTwoFactor} disabled={mfaBusy}>
                {mfaBusy ? "Working…" : "Disable two-factor"}
              </Button>
            </>
          ) : (
            <Button onClick={enableTwoFactor} disabled={mfaBusy}>
              {mfaBusy ? "Working…" : "Enable two-factor"}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Active sessions
            </CardTitle>
            <CardDescription className="mt-1">
              Sign out devices you no longer use.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <LoadingSkeleton rows={3} />
            </div>
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No active sessions"
              description="Sessions appear here once you sign in."
              icon={<LogOut className="h-5 w-5" />}
              className="border-none bg-transparent"
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {sessions.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs">
                      {row.userAgent ?? "Unknown device"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                      {row.ipAddress ?? "unknown IP"} · {relativeTime(row.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[var(--color-danger)]"
                    onClick={() => revokeSession(row.id)}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
