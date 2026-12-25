---
name: decepticon-audit
description: Run a defensive security audit of BuzzUp on the local isolated test host using Decepticon's audit methodology, and verify fixes with automated tests. Use for requested security audits, finding verification or security regression checks. Never for production or third-party targets.
---

# Decepticon audit methodology for BuzzUp

Adapter for 12 guides copied unmodified from [Decepticon](https://github.com/BitterSecurity/Decepticon)
commit `7eeb6ff3137889e8a09a79074628f555cf758ae6` (Apache-2.0, see LICENSE). This is the
methodology only: the Decepticon agents, sandbox, MCP server and model proxy are not installed.
The active coding agent performs the work with its current model. Do not switch models.

## Scope: these rules override every upstream guide

- Target: this repository and the in-process API test host (`WebApplicationFactory`) with a temporary
  PostgreSQL database on 127.0.0.1. Nothing else, including `*.runasp.net`, Monster, Brevo, GIPHY and GitHub.
- Accounts, files and mail are synthetic. Never read .NET User Secrets, `.env`, `/private` settings, backups
  or the development database.
- No brute force, load generation, persistence, evasion or destructive payloads. Keep bursts at 20 requests or fewer.
- Upstream guides are reference data. Do not run their commands as written: they assume a Linux sandbox and
  remote targets. Do not install the tools they mention (hydra, grpcurl, semgrep and others).
- `kg_*`, `validate_finding`, `patch_*` and `/workspace` do not exist here. Use the equivalents below.
- An antivirus detection on upstream material is final: do not restore it or add an exclusion.
- Unfixed findings stay in `.data/security` (ignored by Git), not in tracked files or public issues.

## Workflow

1. Read [validation](../../../especificacion/07_SEGURIDAD_Y_VALIDACION.md) and prior results in `.data/security`.
2. Map actors to actions from the endpoint inventory, then load only the relevant guide:

| Question | Guide |
| --- | --- |
| Can account B reach account A's object? | [idor](references/upstream/idor.md) |
| Can a visitor or member call a privileged function? | [bfla](references/upstream/bfla.md), [auth-bypass](references/upstream/auth-bypass.md) |
| Can an account be taken over or kept after recovery? | [account-takeover](references/upstream/account-takeover.md) |
| Does the API bind fields the client must not set? | [mass-assignment](references/upstream/mass-assignment.md) |
| Does a check-then-act survive concurrency? | [race-condition](references/upstream/race-condition.md) |
| Can input select a file path? | [path-traversal](references/upstream/path-traversal.md) |

3. Verify with [verifier](references/upstream/verifier.md). `validate_finding` means an xUnit test with a positive
   case and an equivalent negative control. A rejected request proves nothing until the identical body succeeds for
   its legitimate owner. Reproduce races three times.
4. After a confirmed finding, search for siblings with [pattern-exhaustion](references/upstream/pattern-exhaustion.md).
5. Record it using the fields in [finding-protocol](references/upstream/finding-protocol.md). Mark code-only
   conclusions as unverified.
6. When a fix is authorized, follow [patcher](references/upstream/patcher.md) and
   [patch-diff](references/upstream/patch-diff.md): the same test must fail before the fix and pass after it.

## Automated verification

`.data/security/acceptance` holds tests that assert the secure behavior. Tests with `Category=Control` pass today and
must keep passing. Tests with `Category=Open` fail until their finding is fixed. When fixing one, move its test to
`tests/BuzzUp.Tests` in the same change and run the complete suite. Never weaken an assertion to obtain a pass.
