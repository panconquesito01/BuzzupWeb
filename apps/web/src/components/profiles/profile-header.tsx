"use client";

import { useRef, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronRight,
  Link2,
  MapPin,
  MoreHorizontal,
  Pencil,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { SafetyActions } from "@/components/safety/safety-actions";
import { Avatar } from "@/components/ui";
import { MotionImage } from "@/components/media/motion-image";
import { ShareMenu } from "@/components/sharing/share-menu";
import type { Locale, Profile } from "@/lib/api";
import { copy } from "@/lib/copy";
import { message, formatMessage } from "@/lib/i18n/messages";

export function ProfileHeader({
  profile: p,
  locale,
  own,
  signedIn,
  pending,
  onEdit,
  onFollow,
  onPeople,
  children,
}: {
  profile: Profile;
  locale: Locale;
  own: boolean;
  signedIn: boolean;
  pending: boolean;
  onEdit: () => void;
  onFollow: () => void;
  onPeople: (kind: "followers" | "following") => void;
  children?: ReactNode;
}) {
  const t = copy(locale);
  const menu = useRef<HTMLDetailsElement>(null);
  const number = new Intl.NumberFormat(locale);
  const location = [p.details?.city, p.details?.country]
    .filter(Boolean)
    .join(", ");
  return (
    <section className="profile-header" aria-labelledby="profile-name">
      <div
        className={`profile-cover ${p.coverUrl ? "" : "profile-cover-empty"}`}
      >
        {p.coverUrl ? (
          <MotionImage
            src={p.coverUrl}
            alt={formatMessage(locale, "Cover for {0}", "Portada de {0}", [
              p.displayName,
            ])}
            fill
            eager
          />
        ) : (
          <span aria-hidden="true">↗</span>
        )}
      </div>
      <div className="profile-heading-row">
        <Avatar name={p.username} src={p.avatarUrl} size="large" />
        <div className="profile-heading-actions">
          <ShareMenu profileUsername={p.username} locale={locale} labeled />
          {own ? (
            <button className="button button-ink" onClick={onEdit}>
              <Pencil size={16} aria-hidden="true" />
              {message(locale, "Edit profile", "Editar perfil")}
            </button>
          ) : (
            <button
              className={`button ${p.isFollowing ? "button-outline" : "button-ink"}`}
              onClick={onFollow}
              disabled={pending}
              aria-pressed={p.isFollowing}
            >
              {p.isFollowing ? (
                <UserCheck size={17} aria-hidden="true" />
              ) : (
                <UserPlus size={17} aria-hidden="true" />
              )}
              {p.isFollowing ? t.following : t.follow}
            </button>
          )}
          {!own && signedIn && (
            <details className="comment-more profile-more" ref={menu}>
              <summary
                aria-label={message(
                  locale,
                  "Profile options",
                  "Opciones del perfil",
                )}
              >
                <MoreHorizontal size={20} />
              </summary>
              <div className="comment-more-options">
                <SafetyActions
                  target={{ kind: "Profile", id: p.id }}
                  author={p}
                  locale={locale}
                  onSelect={() => {
                    if (menu.current) menu.current.open = false;
                    menu.current?.querySelector("summary")?.focus();
                  }}
                />
              </div>
            </details>
          )}
        </div>
      </div>
      <div className="profile-introduction">
        <div className="profile-identity">
          <h1 id="profile-name">{p.displayName}</h1>
          <p className="profile-username">@{p.username}</p>
        </div>
        {(p.details?.pronouns || p.details?.gender) && (
          <p className="profile-identity-details">
            {[p.details.pronouns, p.details.gender].filter(Boolean).join(" · ")}
          </p>
        )}
        {p.bio && <p className="profile-bio">{p.bio}</p>}
        <div className="profile-public-details">
          {location && (
            <span>
              <MapPin size={16} aria-hidden="true" />
              {location}
            </span>
          )}
          {p.details?.website && (
            <a
              href={p.details.website}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
            >
              <Link2 size={16} aria-hidden="true" />
              {p.details.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          )}
          {p.joinedAt && (
            <span className="profile-joined">
              <CalendarDays size={16} aria-hidden="true" />
              {message(locale, "Joined ", "Se unió en ")}
              {new Intl.DateTimeFormat(locale, {
                month: "long",
                year: "numeric",
              }).format(new Date(p.joinedAt))}
            </span>
          )}
        </div>
        {!!p.details?.interests?.length && (
          <ul className="profile-interests">
            {p.details.interests.map((interest) => (
              <li key={interest}>{interest}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="profile-stats">
        <span>
          <strong>{number.format(p.posts)}</strong>
          <span>{message(locale, "posts", "publicaciones")}</span>
        </span>
        <button onClick={() => onPeople("followers")} aria-haspopup="dialog">
          <strong>{number.format(p.followers)}</strong>
          <span>
            {message(locale, "followers", "seguidores")}
            <ChevronRight size={14} aria-hidden="true" />
          </span>
        </button>
        <button onClick={() => onPeople("following")} aria-haspopup="dialog">
          <strong>{number.format(p.following)}</strong>
          <span>
            {message(locale, "following", "seguidos")}
            <ChevronRight size={14} aria-hidden="true" />
          </span>
        </button>
      </div>
      {children}
    </section>
  );
}
