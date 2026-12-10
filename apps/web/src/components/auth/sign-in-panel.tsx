"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import type { Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
import { AuthForm } from "@/components/auth-form";
export function SignInPanel({ locale }: { locale: Locale }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const t = copy(locale);
  return (
    <>
      <h1>{mode === "login" ? t.accountTitle : t.registerTitle}</h1>
      <p className="account-description">
        {mode === "login" ? t.accountIntro : t.registerIntro}
      </p>
      <AuthForm
        key={mode}
        mode={mode}
        locale={locale}
        onSwitch={() => setMode(mode === "login" ? "register" : "login")}
        onDone={async () => {
          await Promise.allSettled([mutate("account")]);
          router.replace("/");
          router.refresh();
        }}
      />
    </>
  );
}
