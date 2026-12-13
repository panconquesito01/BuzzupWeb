"use client";
import Link from "@/components/navigation/localized-link";
import { useRouter } from "@/components/navigation/use-localized-router";
import useSWR from "swr";
import { currentAccount } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { ComposeForm } from "@/components/compose-form";
import { AgreementReview } from "@/components/legal/agreement-review";
import { useSitePreferences } from "@/components/navigation/site-preferences";
export function CreatePage() {
  const { locale } = useSitePreferences(),
    t = copy(locale),
    router = useRouter();
  const {
    data: me,
    isLoading,
    error,
    mutate,
  } = useSWR("account", currentAccount, { shouldRetryOnError: false });
  return (
    <main id="main" className="create-page">
      <h1>{t.create}</h1>
      {isLoading ? (
        <p role="status">{t.loading}…</p>
      ) : error ? (
        <p className="form-error" role="alert">
          {errorText(error, locale)}
        </p>
      ) : !me ? (
        <p>
          <Link className="button button-ink" href="/sign-in">
            {t.signin}
          </Link>
        </p>
      ) : me.needsAgreements ? (
        <AgreementReview
          locale={locale}
          onDone={async () => {
            await mutate();
          }}
        />
      ) : (
        <ComposeForm
          me={me}
          locale={locale}
          onDone={async (post) => {
            router.push(`/post/${post.id}`);
          }}
        />
      )}
    </main>
  );
}
