---
name: buzzup-release-readiness
description: Assess a requested BuzzUp release, feature launch or readiness review using acceptance evidence, deployment configuration and operational gates. Use for release/readiness tasks, not every minor edit and not as permission to deploy.
---

# BuzzUp release readiness

Read root AGENTS.md, [validation](../../../especificacion/07_SEGURIDAD_Y_VALIDACION.md), [operations](../../../especificacion/08_SUSCRIPCIONES_Y_OPERACION.md) and the relevant epic in [delivery](../../../especificacion/09_ENTREGAS_Y_BACKLOG.md).

Scope the feature, environments, enabled markets/categories and user journeys. Separate evidence already observed from checks still required. Run the checks appropriate to the change; do not repeat unrelated expensive suites after a documentation edit.

For a public launch, verify real persistence, permission tests, provider configuration, observability, migrations, rollback/recovery and support ownership. For adult categories include valid age/participant/consent processes, protected delivery, withdrawal and moderation coverage. For billing include compatible provider acceptance, signed idempotent events, reconciliation and entitlement degradation.

Verify ES/EN, keyboard, mobile, reduced motion and failure states in actual UI when available. Clearly distinguish screenshots of mocks from a functioning integrated journey.

Return a concise readiness result with completed evidence, blocking dependencies, owner/action and limits. Do not equate compiling with being operationally ready. Do not deploy, publish, create paid infrastructure or change production data solely because this skill was invoked.
