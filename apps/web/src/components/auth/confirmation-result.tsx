import Link from "@/components/navigation/localized-link";
import { Send, ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
export function ConfirmationResult({
  locale,
  delivery,
  requestedAgain,
  onResend,
  onSignin,
}: {
  locale: Locale;
  delivery: string;
  requestedAgain: boolean;
  onResend: () => void;
  onSignin: () => void;
}) {
  const t = copy(locale);
  return (
    <div className="confirmation">
      <span className="empty-icon">
        <Send size={25} />
      </span>
      <h3>{requestedAgain ? t.confirmationRequestTitle : t.checkEmail}</h3>
      <p role="status">
        {requestedAgain
          ? t.confirmationRequestBody
          : delivery === "local"
            ? t.checkEmailBody
            : t.checkEmailSmtp}
      </p>
      <div className="confirmation-actions">
        <button className="button button-ink" onClick={onSignin}>
          {t.signin}
          <ArrowRight size={16} />
        </button>
        <Link className="account-text-link" href="/recover-password">
          {t.confirmationRecoverAction}
        </Link>
        <button className="button button-outline" onClick={onResend}>
          {t.resendConfirmation}
        </button>
      </div>
    </div>
  );
}
