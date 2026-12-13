import { Suspense } from "react";
import { Confirmation } from "./view";
import { LocalizedLoading } from "@/components/navigation/localized-loading";
export default function ConfirmEmail() {
  return (
    <Suspense fallback={<LocalizedLoading />}>
      <Confirmation />
    </Suspense>
  );
}
