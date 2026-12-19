![E-commerce Automations](profile-cover.svg)

# n8n E-commerce Automations

[![Offline workflow tests](https://github.com/elidadutra187/n8n-ecommerce-automations/actions/workflows/contracts.yml/badge.svg?branch=main)](https://github.com/elidadutra187/n8n-ecommerce-automations/actions/workflows/contracts.yml)


Eleven self-contained JSON workflows for reviewing fictional commerce events.
They run manually, validate inputs and produce an explicit `dry_run` action plan.
They do not send messages, update inventory, write to an ERP or charge customers.

The earlier WhatsApp example combined an unauthenticated webhook, a hardcoded
recipient, raw order forwarding and saved execution payloads. It has been
replaced by the offline consent-aware contract below. Historical exports are
obsolete and must not be activated.

| Domain | Workflow | Result |
|---|---|---|
| Orders | [orders-review](workflows/orders-review.json) | Fulfillment review for paid orders |
| WhatsApp | [whatsapp-order-alert](workflows/whatsapp-order-alert.json) | Approved-template review or contact suppression |
| Inventory | [low-stock-review](workflows/low-stock-review.json) | Low-stock review, stale-version rejection |
| CRM | [crm-review](workflows/crm-review.json) | Qualification with current consent and opt-out |
| Catalog | [catalog-review](workflows/catalog-review.json) | SKU-based catalog projection |
| ERP | [erp-review](workflows/erp-review.json) | Validated line-item export plan |
| Marketplace | [marketplace-review](workflows/marketplace-review.json) | Versioned listing projection |
| SEO | [seo-review](workflows/seo-review.json) | Plain-text draft validation; no AI API calls |
| Support | [support-review](workflows/support-review.json) | Human queue assignment without message-body forwarding |
| Reports | [reports-review](workflows/reports-review.json) | Daily totals and undefined ROAS for zero spend |
| Errors | [errors-review](workflows/errors-review.json) | Reconcile timeout outcomes before retrying |

## Explore safely

Start with [order review](workflows/orders-review.json), [catalog review](workflows/catalog-review.json) or [error reconciliation](workflows/errors-review.json); inspect [expected output actions](examples/manifest.json). The workflows are manually triggered, offline review plans rather than production connectors. See [the independent commerce demos](https://elidadutra187.github.io/eluna-lab-showcase/demos/) for adjacent examples.

**Verification evidence** (18 December 2026): [Offline workflow contracts — passed in verified run](https://github.com/elidadutra187/n8n-ecommerce-automations/actions/runs/46425859038). This links a completed historical check, not a promise of current or production test coverage. [Current workflow runs](https://github.com/elidadutra187/n8n-ecommerce-automations/actions).

## Run and inspect

1. In n8n, import a workflow JSON using **Import from File**.
2. Keep it inactive. Run **Manual Trigger**; inspect the fictional event and plan.
3. Edit the fictional event to test a refused input or opt-out.

JSON uses built-in Manual Trigger v1 and JavaScript Code v2 nodes. The repository
tests execute the exported Code-node JavaScript and check graph references;
they do not replace import verification in your deployed n8n version. No hosted
n8n account or production provider integration was used for this validation.

```bash
node --test tests/*.test.cjs
node scripts/generate.cjs
git diff --exit-code -- workflows examples/manifest.json
```

The source of all embedded transformations is [src/transform.cjs](src/transform.cjs).
Regenerate exports after changing it. [The fixture manifest](examples/manifest.json)
contains expected outputs' actions. No package install is required for the tests.

## Integration boundary

```mermaid
flowchart LR
  A[Manual fictional event] --> B[Validate tenant, identity and version]
  B --> C[Domain-specific projection]
  C --> D[Dry-run review plan]
  D -. future approved adapter .-> E[Authenticated provider API]
```

To build an actual integration, replace the sample input with an authenticated
provider adapter and keep the dry-run review until a sandbox is verified.
Derive the tenant from the authenticated installation; never trust a caller's
`tenant_id` as authorization. Verify webhook signatures over raw bytes, check
provider replay rules and map stable provider event IDs into the envelope.

Configure secrets in n8n Credentials, outside exports. Define API base URLs
in instance configuration with an allowlist; do not accept destination URLs
from event payloads. Scope credentials per provider/account. Validate current
consent and opt-out immediately before any eventual message send.

`idempotency_key` scopes an event to a tenant and domain. **Deduplication here
is batch-local only.** Before adding side effects, persist a unique key with an
atomic insert, track intent/outcome, and reconcile unknown provider outcomes.
Use the existing application store where possible; do not create a polling
database or recurring idle job. Do not claim exactly-once delivery.

Project only required fields. The exports disable saving successful, failed and
manual execution payloads. Review instance retention and execution permissions
before introducing real data. Error plans accept codes, never raw provider
messages, authorization headers or full customer records. Read latest saved
product versions from an authenticated tenant cache before accepting updates;
these fixtures do not query a database or enforce cross-process ordering.

For a production error workflow, connect n8n's Error Trigger separately and
project a sanitized event into the error contract. Do not replay payment,
message or inventory writes blindly after a timeout.

## Limits and references

These are tested transformation/review workflows, **not production-certified
connectors** for Nuvemshop, Yampi, Shopify, WhatsApp or an ERP. Provider-specific
authorization, retry policies and sandbox tests remain adapter work. No API
cost, hosting plan or recurring task is enabled by importing these files.

- [n8n import/export documentation](https://github.com/n8n-io/n8n-docs/blob/main/docs/build/manage-workflows/export-and-import.md)
- [Official error-handling guidance](https://github.com/n8n-io/skills/blob/main/skills/n8n-error-handling-official/references/ERROR_WORKFLOWS.md)
- [Security policy](SECURITY.md) · [MIT license](LICENSE)
