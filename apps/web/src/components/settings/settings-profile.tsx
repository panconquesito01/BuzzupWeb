"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { SettingsForm } from "@/components/profile-settings";
import type { Account, Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
export function SettingsProfile({
  me,
  locale,
  onChanged,
  onLogout,
}: {
  me: Account;
  locale: Locale;
  onChanged: () => Promise<unknown>;
  onLogout: () => Promise<void>;
}) {
  const [saved, setSaved] = useState(false);
  return (
    <div
      className="settings-panel-body"
      onChangeCapture={() => setSaved(false)}
      onClickCapture={() => setSaved(false)}
    >
      <SettingsForm
        me={me}
        locale={locale}
        onDone={async () => {
          await onChanged();
          setSaved(true);
        }}
        onLogout={onLogout}
      />
      {saved && (
        <p className="settings-feedback" role="status">
          <Check size={16} aria-hidden="true" />
          {copy(locale).updated}
        </p>
      )}
    </div>
  );
}
