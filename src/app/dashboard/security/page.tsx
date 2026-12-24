"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, Mail, ShieldCheck, Smartphone } from "lucide-react";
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
  const [loading, setLoading] = React.useState(true);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const list = await authClient.listSessions();
      setSessions(
        ((list.data ?? []) as unknown as SessionRow[]).map((row) => ({
          ...row,
          createdAt: new Date(row.createdAt).toISOString(),
        })),
      );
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
        description="Password, sign-in verification and active sessions."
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
              Every sign-in is confirmed with a 6-digit code sent to your email.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <span className="flex items-center gap-2 text-xs">
              <Mail className="h-3.5 w-3.5 text-[var(--color-subtle)]" />
              Email sign-in code
            </span>
            <Badge variant="success">Always on</Badge>
          </div>
          <p className="text-xs leading-relaxed text-[var(--color-muted)]">
            Email verification is mandatory for all customer accounts and cannot
            be disabled. After your password you will enter the one-time code we
            send to your registered email address. If you lose access to that
            mailbox, contact platform support to recover your account.
          </p>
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
                    onClick={() => revokeSession(row.token)}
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
