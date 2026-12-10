import { Suspense } from "react";
import { serverPreferences } from "@/lib/server-preferences";
import { Confirmation } from "./view";
export default async function ConfirmEmail() {
  const locale = (await serverPreferences()).locale;
  return (
    <Suspense>
      <Confirmation locale={locale} />
    </Suspense>
  );
}
