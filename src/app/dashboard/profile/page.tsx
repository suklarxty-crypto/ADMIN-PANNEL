"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { LogOut, Upload, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/ui/feedback";
import { Switch } from "@/components/ui/primitives";
import { authClient } from "@/lib/auth-client";

type Preferences = {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  billingAlerts: boolean;
  productUpdates: boolean;
  weeklyDigest: boolean;
};

type Profile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: string;
  twoFactorEnabled: boolean;
  createdAt: string;
  preferences: Preferences;
};

const PREFERENCE_ROWS: {
  key: keyof Preferences;
  label: string;
  description: string;
}[] = [
  {
    key: "emailNotifications",
    label: "Email notifications",
    description:
      "Order receipts, key alerts and account activity sent to your inbox.",
  },
  {
    key: "inAppNotifications",
    label: "In-app notifications",
    description: "Show alerts inside the dashboard notification centre.",
  },
  {
    key: "billingAlerts",
    label: "Billing alerts",
    description:
      "Notify me before a subscription renews and when a payment fails.",
  },
  {
    key: "productUpdates",
    label: "Product updates",
    description:
      "Occasional emails about new APIs, features and platform changes.",
  },
  {
    key: "weeklyDigest",
    label: "Weekly usage digest",
    description:
      "A weekly summary of requests, credits and your top endpoints.",
  },
];

export default function CustomerProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [preferences, setPreferences] = React.useState<Preferences | null>(null);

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
        setPreferences(payload.data?.preferences ?? null);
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

  async function savePreference(key: keyof Preferences, value: boolean) {
    const previous = preferences;
    const next = { ...(preferences as Preferences), [key]: value };
    setPreferences(next);
    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: next }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not save your preferences");
      }
      toast.success("Preferences updated");
    } catch (caught) {
      setPreferences(previous);
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Could not save your preferences",
      );
    }
  }

  async function uploadAvatar(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Pick an image smaller than 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read the file"));
        reader.readAsDataURL(file);
      });

      const response = await fetch("/api/customer/profile/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: dataUrl }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not upload the image");
      }
      setProfile((current) => ({ ...(current as Profile), image: payload.data.url }));
      toast.success("Profile picture updated");
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Could not upload the image",
      );
    } finally {
      setUploading(false);
    }
  }

  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Profile"
        description="Your account details. Changing your email requires re-verification."
        actions={
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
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
                  <Label>Profile picture</Label>
                  <div className="mt-1.5 flex items-center gap-4">
                    {profile?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.image}
                        alt="Profile picture"
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        className="h-14 w-14 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-surface-3)]">
                        <UserRound className="h-6 w-6 text-[var(--color-subtle)]" />
                      </span>
                    )}
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border-strong)] px-3 text-xs text-[var(--color-muted)] transition-colors hover:text-[var(--color-foreground)]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? "Uploading…" : "Upload image"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadAvatar(file);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>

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
                      Member since{" "}
                      {new Date(
                        profile?.createdAt ?? Date.now(),
                      ).toLocaleDateString()}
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

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Notification preferences</CardTitle>
              <CardDescription className="mt-1">
                Choose what the platform contacts you about.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {loading || !preferences ? (
              <LoadingSkeleton rows={5} />
            ) : (
              <ul className="space-y-4">
                {PREFERENCE_ROWS.map((row) => (
                  <li
                    key={row.key}
                    className="flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium">{row.label}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--color-muted)]">
                        {row.description}
                      </p>
                    </div>
                    <Switch
                      checked={preferences[row.key]}
                      onCheckedChange={(value) =>
                        void savePreference(row.key, value)
                      }
                      aria-label={row.label}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
