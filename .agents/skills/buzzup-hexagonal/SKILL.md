---
name: buzzup-hexagonal
description: Implement or review BuzzUp backend use cases, module boundaries, persistence and API contracts against the project's hexagonal specification. Use for changes that cross Domain, Application or adapters; not for standalone copy or styling edits.
---

# BuzzUp hexagonal workflow

Read root AGENTS.md, then [architecture](../../../especificacion/05_ARQUITECTURA_HEXAGONAL.md) and the relevant part of [contracts](../../../especificacion/06_DATOS_CONTRATOS_Y_PERMISOS.md).

1. Name the use case, owning module and business invariant. Check actual project dependencies and versions before choosing framework APIs.
2. Keep invariants in Domain/Application. Define only ports needed by this use case; implement external behavior in adapters. Use existing boundaries when possible.
3. Specify ownership, audience, classification and account/entitlement checks. If the change touches content eligibility or personal data, also read the privacy-and-trust skill.
4. Define transaction, concurrency, retry and side-effect semantics. Persist durable effects with the business change; do not claim distributed exactly-once.
5. Implement the vertical path with explicit DTOs and stable error codes. Do not expose storage/EF models or add a generic abstraction without a concrete need.
6. Validate relevant domain behavior, negative permissions and PostgreSQL integration. Confirm project references do not introduce framework dependencies into Domain.

Report the behavior and evidence. A fake adapter is valid for local development only when its status is explicit and production rejects that configuration. Do not resolve pending business choices by silently choosing a vendor or policy.
