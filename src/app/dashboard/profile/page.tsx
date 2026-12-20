"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/ui/feedback";

type Profile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  twoFactorEnabled: boolean;
  createdAt: string;
};

export default function CustomerProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/customer/profile", {
          cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error ?? "Could not load your profile");
        }
        setProfile(payload.data);
        setName(payload.data?.name ?? "");
        setEmail(payload.data?.email ?? "");
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : "Could not load your profile",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not save your profile");
      }
      setProfile((current) => ({ ...(current as Profile), ...payload.data }));
      toast.success("Profile updated");
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Could not save your profile";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Profile"
        description="Your account details. Changing your email requires re-verification."
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <div>
            <CardTitle>Account details</CardTitle>
            <CardDescription className="mt-1">
              This information appears on your invoices and API usage reports.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <form onSubmit={save} className="space-y-4">
              <div>
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                />
              </div>
              <div>
                <Label htmlFor="profile-email">Email address</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
                {profile?.emailVerified ? (
                  <p className="mt-1 text-[11px] text-[var(--color-success)]">
                    Email verified
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[var(--color-warning)]">
                    Email not verified yet
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] px-3 py-2.5">
                <UserRound className="h-4 w-4 text-[var(--color-subtle)]" />
                <div className="text-xs">
                  <p className="capitalize">
                    Role: <span className="font-medium">{profile?.role}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                    Member since {new Date(profile?.createdAt ?? Date.now()).toLocaleDateString()}
                  </p>
                </div>
              </div>
              {error ? (
                <p className="text-xs text-[var(--color-danger)]">{error}</p>
              ) : null}
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
