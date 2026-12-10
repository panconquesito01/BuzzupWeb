import { serverPreferences } from "@/lib/server-preferences";
import { Suspense } from "react";
import { AccountPage } from "@/components/auth/account-page";
import { SignInPanel } from "@/components/auth/sign-in-panel";
export default async function Page() {
  const locale = (await serverPreferences()).locale;
  return (
    <AccountPage locale={locale}>
      <Suspense fallback={<p>{locale === "es" ? "Cargando…" : "Loading…"}</p>}>
        <SignInPanel locale={locale} />
      </Suspense>
    </AccountPage>
  );
}
