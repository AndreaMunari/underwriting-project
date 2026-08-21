# LendFlow — Private Credit Underwriting Workspace

## 1. What I built

LendFlow is a time-boxed underwriting workspace for a private-credit deal team. It demonstrates a connected happy path for a synthetic Atlas Logistics unitranche: review the pipeline, select a deal, model a floating-rate security, capture diligence risks and evidence, then generate an editable IC memo draft.

The core product idea is a shared **deal record**. The selected deal remains visible across the workflow. The IC snapshot surfaces the recommendation, hold size, leverage, yield and downside headroom. The structure view calculates debt service centrally. The diligence view records a risk, mitigant and source reference. The memo uses the same deal-scoped risks rather than a separate set of notes.

## 2. Architecture

The prototype is a React/TypeScript SPA using TanStack Query for API state. An Express API provides the underwriting endpoints; an OpenAPI specification generates the client types/hooks, and Zod validates request payloads at the API boundary.

```text
React workspace
  -> generated TypeScript API client
  -> Express API + Zod validation
       -> pricing / amortisation service
       -> memo-drafting adapter
       -> PostgreSQL + object storage (production target)
```

The calculation stays server-side so all consumers use the same rate-floor, spread and amortisation logic. In production, the API would be stateless behind authentication; PostgreSQL would be the system of record; source files would be stored in object storage; and document extraction would write page-level evidence records. A memo-drafting adapter would receive only authorised, approved deal facts and evidence, return citations, and never approve or distribute an IC memo autonomously.

## 3. Data model

The intended relational model is deliberately small and normalised around `Deal`.

```text
Deal 1---* Security 1---* Scenario
Deal 1---* Risk 1---* Evidence *---1 Document
Deal 1---* IcMemo 1---* MemoVersion
Deal 1---* WorkflowEvent
Deal *---* User (via DealAssignment)
```

| Entity | Key fields | Relationships and rules |
|---|---|---|
| `Deal` | `id`, `name`, `borrower_id`, `sponsor_id`, `currency`, `requested_amount`, `stage`, `owner_id` | Root aggregate. `stage` is constrained to the underwriting lifecycle; currency and amount are always stored together. |
| `Security` | `id`, `deal_id`, `rank`, `principal`, `benchmark`, `floor_bps`, `spread_bps`, `maturity_date`, `amortisation_type` | A deal may have multiple tranches. `rank` is unique per deal; monetary values are decimals, never floating-point database columns. |
| `Scenario` | `id`, `security_id`, `name`, `ebitda_delta_pct`, `benchmark_bps`, `leverage`, `interest_coverage`, `covenant_headroom` | Stores base/downside inputs and calculated outputs separately, so a result is reproducible. One active base scenario per security. |
| `Risk` | `id`, `deal_id`, `category`, `severity`, `description`, `mitigant`, `status`, `owner_id` | The prototype already carries `dealId`; production would enforce its foreign key. A risk is not deleted after circulation; its status changes and is audited. |
| `Document` / `Evidence` | `document_id`, checksum, storage key; `evidence_id`, `risk_id`, page, section, excerpt, extraction confidence | Documents are immutable versions. Evidence links a specific risk to a verifiable location in a document. |
| `IcMemo` / `MemoVersion` | `memo_id`, `deal_id`, status; `version_id`, source snapshot, body, reviewer, created_at | Generated text is a draft version, retaining the exact input/evidence snapshot that produced it. |
| `WorkflowEvent` | `id`, `deal_id`, actor, event_type, before_json, after_json, created_at | Append-only audit trail for stage moves, key term changes, assignments and approvals. |

`Borrower`, `Sponsor` and `User` would be reusable reference entities; `DealAssignment` supplies many-to-many permissions. Foreign keys, tenant/fund identifiers and row-level authorization would prevent a user from accessing another fund's deals. API responses should be scoped by fund and deal, not filtered only in the browser.

## 4. Tradeoffs and prototype boundaries

This is intentionally a handful-of-hours prototype. Counterparties, terms, documents, metrics and references are synthetic. The deployed demo uses in-memory arrays, so state resets on API restart; the database package represents the production direction, not a completed persistence layer. The evidence trace is simulated rather than extracted from uploaded documents.

The memo endpoint is deterministic placeholder logic, not a live LLM or retrieval system. Authentication, fund-level permissions, document uploads, full covenant modelling, memo approvals, exports and the append-only audit table are omitted. The UI labels these boundaries explicitly. Credit judgment and IC approval remain human responsibilities.

## 5. With two more days

I would first persist the model above and add stage-change `WorkflowEvent`s plus fund-scoped role-based access. Next, I would implement document upload, checksum/versioning, page-level extraction and risk-to-evidence links. Finally, I would add scenario inputs backed by the financial model, covenant/liquidity sensitivities, memo version/reviewer workflow, and a controlled retrieval-and-drafting adapter with citations, permission checks and evaluation tests.
