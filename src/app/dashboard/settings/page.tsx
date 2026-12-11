"use client";

import { LuSave as Save, LuShieldAlert as ShieldAlert } from "react-icons/lu";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FileUploader } from "@/components/shared/file-uploader";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COUNTRIES, LANGUAGES } from "@/config/locale";
import { services } from "@/services";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [country, setCountry] = useState("IN");
  const [language, setLanguage] = useState("en");
  const [twoFactor, setTwoFactor] = useState(false);
  const [notifLeads, setNotifLeads] = useState(true);
  const [notifDigest, setNotifDigest] = useState(true);
  const [indexPublic, setIndexPublic] = useState(true);
  const [showPhoneMask, setShowPhoneMask] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      services.account.getProfile(),
      services.account.getPreferences(),
      services.account.getPrivacy(),
    ]).then(([profile, prefs, privacy]) => {
      if (!active) return;
      if (profile) {
        setName(profile.name);
        setEmail(profile.email);
        setAvatarUrl(profile.avatarUrl);
        setCountry(profile.country);
        setLanguage(profile.language);
      }
      setNotifLeads(prefs.leadAlerts);
      setNotifDigest(prefs.weeklyDigest);
      setIndexPublic(privacy.allowSearchIndexingByDefault);
      setShowPhoneMask(!privacy.showPoweredByBadge);
    });
    return () => {
      active = false;
    };
  }, []);

  async function saveProfile() {
    const res = await services.account.updateProfile({ name, email, country, language, avatarUrl });
    if (res.ok) toast.success("Profile updated (demo)");
    else toast.error(res.error ?? "Unable to update profile");
  }

  async function savePreferences() {
    const res = await services.account.updatePreferences({ language });
    if (res.ok) toast.success("Preferences saved (demo)");
    else toast.error(res.error ?? "Unable to save preferences");
  }

  async function handleAccountDelete() {
    const res = await services.account.requestAccountDeletion({ confirmationText: "DELETE" });
    if (res.ok) toast.success("Account deletion preview confirmed (no data removed in Phase 2A)");
    else toast.error(res.error ?? "Confirmation failed");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Account Settings"
        description="Manage your personal profile, security preferences, language, notifications and privacy controls."
      />

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="flex w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="profile">Profile &amp; Account</TabsTrigger>
          <TabsTrigger value="security">Security &amp; Connections</TabsTrigger>
          <TabsTrigger value="preferences">Preferences &amp; Language</TabsTrigger>
          <TabsTrigger value="notifications">Notifications &amp; Privacy</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <SectionCard title="Personal Profile" description="Your personal identity across workspaces.">
            <div className="max-w-xl space-y-5">
              <FileUploader variant="avatar" label="Profile Avatar" value={avatarUrl} onChange={(u) => setAvatarUrl(u)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-name">Full Name</Label>
                  <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Account Email</Label>
                  <Input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <Button onClick={saveProfile}>
                <Save /> Save Profile
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Account & Danger Zone" description="Permanent account actions.">
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
                  <ShieldAlert className="size-4" /> Delete Account
                </p>
                <p className="text-xs text-muted-foreground">
                  Permanently removes your account, cards and lead history once live backend is connected.
                </p>
              </div>
              <ConfirmDialog
                trigger={<Button variant="destructive">Delete Account</Button>}
                title="Delete your account?"
                description="This action is irreversible. All published cards and QR links will stop working."
                confirmText="DELETE"
                confirmLabel="Permanently Delete"
                destructive
                onConfirm={handleAccountDelete}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <SectionCard title="Security" description="Password and multi-factor authentication UI.">
            <div className="max-w-xl space-y-4">
              <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
                <div>
                  <p className="text-sm font-medium">Two-Factor Authentication (2FA)</p>
                  <p className="text-xs text-muted-foreground">Require an authenticator code when signing in.</p>
                </div>
                <Switch
                  checked={twoFactor}
                  onCheckedChange={(v) => {
                    setTwoFactor(v);
                    toast.success(`2FA ${v ? "enabled" : "disabled"} (demo)`);
                  }}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sec-pw">New Password</Label>
                  <Input id="sec-pw" type="password" placeholder="••••••••" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sec-pw2">Confirm Password</Label>
                  <Input id="sec-pw2" type="password" placeholder="••••••••" />
                </div>
              </div>
              <Button variant="outline" onClick={() => toast.success("Password update preview saved")}>
                Update Password
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Connected Accounts" description="OAuth providers linked to your sign-in.">
            <div className="flex max-w-xl items-center justify-between rounded-xl border bg-subtle p-4">
              <div>
                <p className="text-sm font-medium">Google Workspace</p>
                <p className="text-xs text-muted-foreground">{email}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.info("Google OAuth connects in Phase 2")}>
                Manage
              </Button>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <SectionCard title="Preferences & Language" description="Appearance, regional format and multi-language defaults.">
            <div className="max-w-xl space-y-4">
              <div className="space-y-1.5">
                <Label>Color Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System Default</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Country / Region</Label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Interface Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l.code} value={l.code}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={savePreferences}>Save Preferences</Button>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <SectionCard title="Notifications" description="Choose when Business Smart Card alerts you.">
            <div className="max-w-xl space-y-3">
              <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
                <div>
                  <p className="text-sm font-medium">Instant Lead Alerts</p>
                  <p className="text-xs text-muted-foreground">Email notification whenever a visitor submits an enquiry.</p>
                </div>
                <Switch checked={notifLeads} onCheckedChange={setNotifLeads} />
              </div>
              <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
                <div>
                  <p className="text-sm font-medium">Weekly Performance Digest</p>
                  <p className="text-xs text-muted-foreground">Summary of views, QR scans and top cards every Monday.</p>
                </div>
                <Switch checked={notifDigest} onCheckedChange={setNotifDigest} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Privacy" description="Control how your published profiles appear to search engines.">
            <div className="max-w-xl space-y-3">
              <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
                <div>
                  <p className="text-sm font-medium">Search Engine Indexing</p>
                  <p className="text-xs text-muted-foreground">Allow public cards to be indexed by search engines.</p>
                </div>
                <Switch checked={indexPublic} onCheckedChange={setIndexPublic} />
              </div>
              <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
                <div>
                  <p className="text-sm font-medium">Hide Phone Number from Unlisted Cards</p>
                  <p className="text-xs text-muted-foreground">Require enquiry form instead of direct tel: link.</p>
                </div>
                <Switch checked={showPhoneMask} onCheckedChange={setShowPhoneMask} />
              </div>
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
