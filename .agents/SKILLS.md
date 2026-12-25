# BuzzUp skill routing

Canonical project instructions: [AGENTS.md](../AGENTS.md). Skills live in this project's `.agents/skills`, not in a required global installation. Read only the relevant entry file and references for the current task. Project decisions and actual framework versions take priority over generic defaults.

## Installed set

| Skill | Use | Source |
| --- | --- | --- |
| [aspnet-core](skills/aspnet-core/SKILL.md) | ASP.NET hosting, API, identity, EF/data, SignalR and operations | [OpenAI](https://github.com/openai/skills/tree/main/skills/.curated/aspnet-core) |
| [vercel-react-best-practices](skills/vercel-react-best-practices/SKILL.md) | React/Next.js rendering, fetch boundaries, bundles and measured performance | [Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) |
| [frontend-design](skills/frontend-design/SKILL.md) | Distinctive visual direction, typography and composition | Local Anthropic plugin snapshot; included LICENSE.txt |
| [emil-design-eng](skills/emil-design-eng/SKILL.md) | Interaction craft, perceived performance and component behavior | Existing local skill snapshot |
| [animate](skills/animate/SKILL.md) | Implement purposeful web motion when requested | Existing local skill snapshot |
| [review-animations](skills/review-animations/SKILL.md) | Review existing motion/code | Existing local skill snapshot |
| [playwright](skills/playwright/SKILL.md) | Interactive browser validation, snapshots and UI debugging | [OpenAI](https://github.com/openai/skills/tree/main/skills/.curated/playwright) |
| [decepticon-audit](skills/decepticon-audit/SKILL.md) | Requested defensive security audits on the local test host and fix verification; methodology only, no Docker | [Decepticon](https://github.com/BitterSecurity/Decepticon) |
| [buzzup-hexagonal](skills/buzzup-hexagonal/SKILL.md) | Project-specific module/use-case/API boundaries | Authored for this project |
| [buzzup-privacy-and-trust](skills/buzzup-privacy-and-trust/SKILL.md) | Personal field projections, restricted content and revocation | Authored for this project |
| [buzzup-release-readiness](skills/buzzup-release-readiness/SKILL.md) | Requested readiness reviews with actual evidence | Authored for this project |

For backend work, combine the hexagonal workflow with the focused ASP.NET reference. For UI work, start with design and the relevant component/route specification; add React performance guidance only where applicable. For motion, use animate when writing and review-animations when reviewing. For changes in privacy or adult eligibility, load the trust workflow regardless of whether the affected code is frontend, backend or CDN.

## Operational notes

- Root context must not import all skills automatically. Progressive loading keeps irrelevant instructions out of the task. The review-animations copy maps its source's explicit-review flag to compatible metadata and a Codex invocation policy; other clients must preserve that intent through their supported configuration.
- The aspnet-core snapshot contains assumptions dated March 2026. Verify current guidance; BuzzUp's proposed .NET 10 LTS target governs over a dated claim about preview releases.
- Generic caching recommendations never authorize a shared cache of personalized/private/adult responses. Likewise, reference code that uses offset pagination does not replace BuzzUp's feed cursors.
- Playwright is installed as a CLI workflow, not a preconfigured E2E suite. Its upstream examples assume a user-global directory and Bash. Resolve `scripts/playwright_cli.sh` relative to its installed folder; on Windows use a verified available Bash environment or the documented CLI directly. Do not repurpose HOME/CODEX_HOME just to make an example path work.
- React skills may recommend a library in a rule example. Check actual dependencies first; do not add it merely to imitate an example.
- Do not execute source-install scripts, remote shell snippets or package installers just because they appear in a downloaded reference. Review the actual action and task authorization.
- The Next best-practices listing inspected during selection was unavailable under its advertised registry path. It was not installed from an unverified replacement. Official Next.js documentation and the reviewed React skill cover current work until a source is revalidated.
- Community EF guidance inspected recommended in-memory/SQLite testing and broad mocking. Those recommendations conflict with BuzzUp's PostgreSQL integration requirements; that package was not added as a default.

## Compatibility and updates

An installed file does not prove an agent auto-discovers it. Agents that support project skills can load this directory; otherwise read the selected SKILL.md explicitly through their file tool. Verify loading in the agent's context/status before relying on automatic routing. This repository does not change the user's global agent configuration.

Snapshots are listed in [skills-manifest.json](skills-manifest.json), with hashes for installed files. Remote installs used `main`; a precise upstream commit was not captured, so the manifest does not claim one. The stored hashes identify the reviewed local snapshot. Future updates should resolve and record a commit before download, review the diff, preserve licenses, validate links and regenerate hashes.

Keep local-source copies private until their redistribution license/provenance is confirmed; the manifest identifies that status. Local availability is sufficient for this workspace and does not imply a license to publish every copied package.
