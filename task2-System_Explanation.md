# Private Credit Underwriting Workspace

## 1. What I built

"LendFlow" is a time-boxed underwriting workspace for a private-credit deal team. It demonstrates a connected "happy path" for a synthetic Atlas Logistics unitranche: review the pipeline, select a deal, model a floating-rate security, capture diligence risks, mitigants and synthetic source references, then generate an editable IC memo draft.

The core idea is a shared **deal record**. The selected deal remains visible across the workflow, so underwriting assumptions, risks and the final memo stay connected; the evidence trace is represented with synthetic UI data. The IC snapshot surfaces the recommendation, hold size, leverage, yield and downside headroom. The structure view lets the team see how financing terms affect debt service and downside headroom. The diligence view records risks, mitigants and source references. The memo uses the same deal-scoped risks rather than a separate set of notes.

The goal is to give a deal team a single workspace that reduces manual re-entry and makes the final credit recommendation easier to review.

## 2. Architecture

The prototype is a React/TypeScript SPA with an Express API. It uses synthetic in-memory data; PostgreSQL and object storage represent the production direction.
The API uses Zod for request validation and exposes the underwriting operations used by the UI.

```text
Prototype

React / TypeScript
        |
        v
Express API + Zod validation
        |
        +--> pricing / amortisation logic
        +--> deterministic memo-drafting placeholder
        +--> in-memory synthetic data

Production direction

React
  |
  v
API
  +--> underwriting / calculation services
  +--> memo drafting / retrieval
  +--> PostgreSQL (system of record)
  +--> object storage for source documents
```

The calculation stays server-side so all consumers use the same rate-floor, spread and amortisation logic. In production, the API would be stateless behind authentication; PostgreSQL would become the system of record; source files would be stored in object storage; and document extraction would write page-level evidence records. A memo-drafting adapter would receive only authorised, approved deal facts and evidence, return citations, and never approve or distribute an IC memo autonomously.

## 3. Data model

The intended relational model is deliberately small and centred on `Deal`.

```text
Proposed production model

Deal 1---* Security 1---* Scenario

Deal 1---* Risk 1---* Evidence *---1 Document

Deal 1---* IcMemo 1---* MemoVersion

Deal 1---* WorkflowEvent

Deal *---* User (via DealAssignment)
```

| Entity | Key fields | Relationships and rules |
|---|---|---|
| `Deal` | `id`, `name`, `borrower_id`, `sponsor_id`, `currency`, `requested_amount`, `stage`, `owner_id` | Root aggregate. `stage` follows the underwriting lifecycle; currency and amount are stored together. |
| `Security` | `id`, `deal_id`, `rank`, `principal`, `benchmark`, `floor_bps`, `spread_bps`, `maturity_date`, `amortisation_type` | A deal may have multiple tranches. `rank` is unique per deal; monetary values are decimals rather than floating-point database columns. |
| `Scenario` | `id`, `security_id`, `name`, `ebitda_delta_pct`, `benchmark_bps`, `leverage`, `interest_coverage`, `covenant_headroom` | Proposed production entity for storing scenario inputs and calculated outputs separately so results are reproducible. The current UI shows illustrative base/downside values rather than persisting or calculating scenario records. |
| `Risk` | `id`, `deal_id`, `category`, `severity`, `description`, `mitigant`, `status`, `owner_id` | Risks are deal-scoped. In production, status changes would be audited rather than deleting circulated risks. |
| `Document` / `Evidence` | `document_id`, checksum, storage key; `evidence_id`, `risk_id`, page, section, excerpt, extraction confidence | Proposed production entities. Documents would be immutable versions, and evidence would link a specific risk to a verifiable location in a source document. The current demo uses risk reference strings and hardcoded synthetic evidence-trace rows instead. |
| `IcMemo` / `MemoVersion` | `memo_id`, `deal_id`, status; `version_id`, source snapshot, body, reviewer, created_at | Proposed production entities for persisted memo drafts and versions. The current demo generates an in-memory memo response and does not retain versions or source snapshots. |
| `WorkflowEvent` | `id`, `deal_id`, actor, event_type, before_json, after_json, created_at | Append-only audit trail for stage moves, key term changes, assignments and approvals. |

`Borrower`, `Sponsor` and `User` would be reusable reference entities; `DealAssignment` would support team membership and permissions. In production, fund/tenant scope and authorization would be enforced at the API and data layers rather than only in the browser.

## 4. Tradeoffs and prototype boundaries

This is intentionally a handful-of-hours prototype. Counterparties, terms, documents, metrics and references are synthetic. The demo uses in-memory data, so state resets on API restart; PostgreSQL is the production direction rather than a completed persistence layer. The evidence trace is simulated and hardcoded in the UI rather than extracted from uploaded documents. The base/downside scenario display is also illustrative; the current API calculates amortisation but does not persist or calculate scenario outputs such as leverage or covenant headroom.

### Implemented

- Deal workflow and navigation
- Security / structure calculations
- Due diligence risk and mitigant capture
- Deal-scoped IC memo UI
- End-to-end "happy path" using synthetic data and synthetic source references

### Mocked

- Document extraction and page-level evidence
- AI memo generation / retrieval
- Persistent storage
- External client systems and integrations

### Intentionally ignored

- Production authentication and full authorisation model
- Full covenant engine
- Document upload pipeline
- Memo approval and distribution workflow
- Production audit infrastructure

The memo endpoint is deterministic placeholder logic rather than a live LLM or retrieval system. The UI makes these boundaries explicit. Credit judgment and IC approval remain human responsibilities.

## 5. What I would do with two more days

I would prioritise the next work in two steps.

**First, make the workflow production-ready:** persist the model in PostgreSQL, add fund-scoped role-based access, and record stage changes and key term updates as workflow events.

**Second, make the document/AI workflow real:** add document upload and versioning, page-level extraction, risk-to-evidence links, and a controlled retrieval-and-drafting adapter with citations and permission checks. I would also add evaluation tests for extraction and memo generation before allowing generated content into an IC workflow.

More advanced covenant and liquidity sensitivities would follow once the core data and document workflow were reliable.
