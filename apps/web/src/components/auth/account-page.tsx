"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
import Image from "next/image";
import { MessageCircle, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/api";
import { Brand } from "@/components/ui";
import { copy } from "@/lib/copy";
import { accountCopy } from "./account-copy";
export function AccountPage({
  children,
}: {
  locale?: Locale;
  children: React.ReactNode;
}) {
  const { locale } = useSitePreferences();
  const t = accountCopy(locale);
  return (
    <div className="account-page">
      <header className="account-top">
        <Brand />
        <Link href="/">{copy(locale).back}</Link>
      </header>
      <main id="main" className="account-layout">
        <aside className="account-story">
          <div className="account-illustration" aria-hidden="true">
            <span className="account-bubble">
              <MessageCircle size={40} strokeWidth={1.5} />
            </span>
            <Image
              src="/brand/buzzup-symbol.svg"
              alt=""
              width={104}
              height={104}
            />
            <span className="account-spark">↗</span>
            <span className="account-hello">
              {message(locale, "hello.", "hola.")}
            </span>
          </div>
          <h2>{t.welcome}</h2>
          <p>{t.connection}</p>
          <div className="account-privacy">
            <ShieldCheck size={20} />
            <span>{t.privacy}</span>
          </div>
        </aside>
        <section className="account-content">{children}</section>
      </main>
      <footer className="account-footer">
        <span>BuzzUp</span>
        <Link href="/normas">{copy(locale).norms}</Link>
      </footer>
    </div>
  );
}
