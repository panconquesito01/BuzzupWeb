Project rules: read ../../AGENTS.md and ../../.agents/SKILLS.md. This file adds framework guidance without replacing the root BuzzUp decisions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI localization

Supported UI locales are es/en/pt/fr/de/ru/zh/ja. Use lib/i18n/locales.ts and message/formatMessage or the common dictionary; keep user content outside translation. Update all six static JSON catalogs and run npm run i18n:check from the root. Legal drafts in content/legal/catalog.json and transactional templates in content/email/catalog.json cover all eight locales. Keep legal receipts in the language displayed. Preserve locale in internal links and account-action URLs even without functional cookies. Translations remain drafts requiring legal and native linguistic review. Use shared SelectField instead of visible native select/datalist controls.
