"use client";
import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { Locale } from "@/lib/api";
import { accountCopy } from "./account-copy";
export function PasswordField({
  label,
  hint,
  locale,
  ...input
}: Omit<ComponentProps<"input">, "type"> & {
  label: string;
  hint?: string;
  locale: Locale;
}) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const t = accountCopy(locale);
  return (
    <div className="password-field">
      <label htmlFor={input.id}>{label}</label>
      <div className="password-control">
        <input
          {...input}
          type={visible ? "text" : "password"}
          aria-describedby={hint ? `${input.id}-hint` : undefined}
          onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
          onBlur={() => setCaps(false)}
        />
        <button
          type="button"
          className="icon-button"
          aria-label={visible ? t.hide : t.show}
          aria-pressed={visible}
          disabled={input.disabled}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <small id={`${input.id}-hint`}>{hint}</small>}
      <span className="password-caps" role="status">
        {caps ? t.caps : ""}
      </span>
    </div>
  );
}
