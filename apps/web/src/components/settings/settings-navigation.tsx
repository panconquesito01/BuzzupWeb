"use client";
import { useRef, useState } from "react";
import {
  UserRound,
  Bell,
  ShieldCheck,
  Palette,
  LockKeyhole,
  FileCheck2,
  Search,
  X,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import Link from "@/components/navigation/localized-link";
import { Avatar } from "@/components/ui";
import type { Account, Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";

export function settingsSections(locale: Locale) {
  return [
    {
      id: "profile",
      Icon: UserRound,
      title: message(locale, "Profile", "Perfil"),
      description: message(
        locale,
        "Names, bio, photos and personal details.",
        "Nombres, biografía, fotos y datos personales.",
      ),
    },
    {
      id: "privacy",
      Icon: ShieldCheck,
      title: message(locale, "Privacy", "Privacidad"),
      description: message(
        locale,
        "Visibility, personal information and cookies.",
        "Visibilidad, información personal y cookies.",
      ),
    },
    {
      id: "appearance",
      Icon: Palette,
      title: message(locale, "Appearance", "Apariencia"),
      description: message(
        locale,
        "Theme, language and feed layout.",
        "Tema, idioma y distribución del feed.",
      ),
    },
    {
      id: "account",
      Icon: LockKeyhole,
      title: message(locale, "Security and access", "Seguridad y acceso"),
      description: message(
        locale,
        "Password, 2FA, recovery codes and passkeys.",
        "Contraseña, 2FA, códigos de recuperación y passkeys.",
      ),
    },
    {
      id: "notifications",
      Icon: Bell,
      title: message(locale, "Notifications", "Notificaciones"),
      description: message(
        locale,
        "Choose whether to receive new activity alerts.",
        "Elige si quieres recibir nuevos avisos de actividad.",
      ),
    },
    {
      id: "agreements",
      Icon: FileCheck2,
      title: message(locale, "Agreements", "Acuerdos"),
      description: message(
        locale,
        "Accepted documents, versions and dates.",
        "Documentos aceptados, versiones y fechas.",
      ),
    },
  ];
}
export function SettingsNavigation({
  locale,
  active,
  me,
}: {
  locale: Locale;
  active: string;
  me: Account;
}) {
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase(locale);
  const sections = settingsSections(locale).filter((s) =>
    normalize(s.title + " " + s.description).includes(normalize(query.trim())),
  );
  return (
    <aside className="settings-sidebar">
      <div className="settings-search">
        <Search size={18} aria-hidden="true" />
        <input
          ref={field}
          type="search"
          aria-label={message(
            locale,
            "Search settings",
            "Buscar en configuración",
          )}
          placeholder={message(
            locale,
            "Search settings",
            "Buscar en configuración",
          )}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        {query && (
          <button
            className="icon-button"
            aria-label={message(locale, "Clear search", "Limpiar búsqueda")}
            onClick={() => {
              setQuery("");
              field.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <nav
        aria-label={message(
          locale,
          "Settings sections",
          "Secciones de configuración",
        )}
      >
        {sections.map(({ id, Icon, title, description }) => (
          <Link
            key={id}
            href={`/settings?section=${id}`}
            scroll={false}
            aria-current={active === id ? "page" : undefined}
            onClick={() => {
              setQuery("");
              field.current?.focus();
            }}
          >
            <Icon size={20} aria-hidden="true" />
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
            <ChevronRight
              size={15}
              className="settings-nav-arrow"
              aria-hidden="true"
            />
          </Link>
        ))}
      </nav>
      {!sections.length && (
        <p className="settings-search-empty" role="status">
          {message(
            locale,
            "No matching settings. Try another word.",
            "No encontramos opciones. Prueba con otra palabra.",
          )}
        </p>
      )}
      <Link className="settings-profile-link" href={`/u/${me.username}`}>
        <Avatar name={me.username} src={me.avatarUrl} />
        <span>
          <strong>@{me.username}</strong>
          <small>{message(locale, "View profile", "Ver perfil")}</small>
        </span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
    </aside>
  );
}
