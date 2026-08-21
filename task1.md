# Task 1: AI Tool for Private Equity Memos and Risk Identification

## 1. Three specific questions I would ask the client

### Question 1: Existing workflow and system of record

> When you say "talk to your existing systems", what workflow do you want to improve: reading documents from a system of record, enriching existing deal records, or writing AI-generated findings back into the investment workflow?

### Question 2: Document source and access

> Where do the investment memos and due diligence documents live today (e.g. SharePoint, a virtual data room, another internal repository...) and would the tool need read-only access or automated ingestion when new documents are added?

### Question 3: Access boundaries and information barriers

> Are there deals, strategies, or documents that certain teams must not be able to access or use for AI analysis, even when they are stored in the same repository?

---

## 2. Demo I would build in 24 hours

I would build a focused prototype around a **single new investment deal**.

The end-to-end workflow would be:

```text
Upload investment memo PDF
        ↓
Document parsing and AI analysis
        ↓
Generate a concise deal summary + 3–5 key risks
        ↓
Show supporting evidence and source page for each risk
        ↓
Investment professional reviews/edits the findings
        ↓
Export a structured risk summary
```

The UI would provide a side-by-side view of the memo analysis:

- **Left:** executive summary and the most important identified risks, each with a severity level.
- **Right:** the supporting evidence, including the source document, page number, and relevant excerpt or highlighted section.

For example:

> **High customer concentration**  
> Top three customers represent 47% of revenue.  
> **Source:** Customer Concentration Analysis, p. 12

The important part of the demo is that every material AI-generated risk is **traceable to source evidence**. The user can review the findings before exporting them.

The prototype would use one synthetic investment memo and synthetic company data so that the entire workflow can be demonstrated without access to client systems.

---

## 3. Two things I would mock

### 1. Client document repository / integration layer

I would not build a real SharePoint, virtual data room, or other client-system integration in 24 hours. Instead, I would expose a simple internal adapter that provides documents to the application using the same kind of interface a real integration would use.

In production, this adapter could be implemented against the client's actual document repository.

### 2. CRM / deal-record write-back

I would mock the final step of writing the extracted risks back into the client's deal workflow.

For example, the demo could provide an **"Update Deal"** action that displays the simulated API payload that would be sent to the client's CRM or risk registry.

This demonstrates how the prototype could integrate with an existing system without requiring a real client connection.

---

## 4. One thing I would explicitly ignore

### Historical portfolio backfill

I would explicitly ignore ingesting and indexing the client's historical portfolio, such as ten years of previous investment memos.

The demo should focus on the **zero-to-one workflow for a new deal**: ingest one document, identify meaningful risks, provide evidence, and make the results reviewable by an investment professional.

Historical backfill would be a separate project once the core workflow and accuracy had been validated.

---

## 5. Key technical / product risk

### Unsupported or hallucinated risk identification

The key product risk is that the AI may surface a risk that is incorrect, exaggerated, or not adequately supported by the source material.

In an investment workflow, this can be more damaging than a normal chatbot hallucination because users may rely on the output when making investment decisions.

I would therefore make **traceability a core product requirement**: every generated risk should include supporting evidence and a source reference, and the UI should clearly distinguish extracted facts from AI-generated interpretation.

---

## How I would evolve the prototype toward production

With more time, I would strengthen the document and retrieval architecture rather than immediately expanding the UI.

For example, I would introduce stronger document and deal scoping, document metadata, layout-aware parsing, and retrieval that is explicitly constrained to the relevant deal and source documents. This would reduce the risk of retrieving similar sections from unrelated deals or documents and would make source attribution more reliable.
