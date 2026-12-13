import { LocalizedLoading } from "@/components/navigation/localized-loading";
import { serverPreferences } from "@/lib/server-preferences";
import { Suspense } from "react";
import { AccountPage } from "@/components/auth/account-page";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
export default async function Page() {
  const locale = (await serverPreferences()).locale;
  return (
    <AccountPage locale={locale}>
      <Suspense fallback={<LocalizedLoading />}>
        <ResetPasswordForm />
      </Suspense>
    </AccountPage>
  );
}
