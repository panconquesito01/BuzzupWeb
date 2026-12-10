---
name: buzzup-privacy-and-trust
description: Review or implement BuzzUp personal-field visibility, content eligibility, blocks, community permissions, age assurance, consent and moderation. Use when a change can expose private or restricted data; not for unrelated cosmetic changes.
---

# BuzzUp privacy and trust workflow

Read root AGENTS.md and the relevant rules in [content](../../../especificacion/04_CONTENIDO_Y_MODERACION.md), [permissions](../../../especificacion/06_DATOS_CONTRATOS_Y_PERMISOS.md) and [validation](../../../especificacion/07_SEGURIDAD_Y_VALIDACION.md).

Trace the resource through every affected surface: API DTO, server rendering, client state, feed/search projection, notifications, OG previews, WebSocket events, object storage and CDN. Review only the surfaces the change actually touches, then follow dependencies if an access leak is possible.

Keep identity declarations, identity verification, age assurance, subscription and moderator roles separate. Hidden real names must be omitted from public projections, including fallback labels and mentions. Changing verified personal information creates a new declaration/version; it does not forge a new proof.

For restricted content, combine account status, audience, membership, blocks, market, classification, valid assurance and user opt-in. A preference toggle or paid plan does not bypass eligibility. A blur or signed URL alone does not prove immediate revocation.

Exercise authorized, unauthorized and newly revoked cases with two accounts and stale state. Test changed audience, expired proof, blocked relationship, old approved revision and delayed events where relevant. Use synthetic non-explicit fixtures. Report actual guarantees and residual exposure honestly.

Do not invent legal clearance, participant evidence, vendor approval or staffed operational coverage. Keep affected production capability disabled/pending until its documented dependency is met; continue independent implementation with explicit test adapters.
