# Comprehensive Review & Upgrade Plan: World-Class Arabic Legal SaaS (v2)

## Executive Summary
This revised plan focuses on transforming the prototype into a **Production-Grade Legal SaaS** with a robust data architecture. Key upgrades include multi-tenancy, immutable law versioning, and a high-fidelity "Hybrid Search" engine using superior embedding models.

---

## 1. Codebase Analysis Findings (Refined)

### ✅ Strengths to Keep
*   **Hybrid Search Engine:** The existing Vector + Regex logic is a solid foundation.
*   **Security:** RLS is correctly implemented for user isolation.

### ⚠️ Critical Gaps Addressed in This Plan
*   **Data Integrity:** Moving from "Delete All" to **Upsert/Versioning** to support amendments and historical laws.
*   **Model Quality:** Upgrading from `MiniLM-L12` to `intfloat/multilingual-e5-large` for superior Arabic understanding.
*   **SaaS Architecture:** Introducing `organizations` and `law_collections` for true multi-tenancy and structured legal data.

---

## 2. Recommended Data Structure (Extended)
We will adopt a **Hierarchical & Versioned JSON Schema**. This structure supports amendments, historical queries, and safe re-ingestion.

**New JSON Schema:**
```json
{
  "metadata": {
    "jurisdiction": "Jordan",
    "law_name": "Labor Law No. 8 of 1996",
    "collection_id": "JOR-LAB-1996",
    "version_date": "2023-05-01"
  },
  "chapters": [
    {
      "number": 1,
      "title": "Definitions & General Provisions",
      "articles": [
        {
          "article_uid": "JOR-LAB-1996-CH1-ART2",
          "number": "2",
          "title": "Definitions",
          "text": "In this law...",
          "effective_from": "2023-05-01",
          "effective_to": null,
          "is_repealed": false,
          "tags": ["definitions"],
          "cross_references": ["Article 5"]
        }
      ]
    }
  ]
}
```

---

## 3. Implementation Plan

### Phase 1: Core Architecture & Schema
*   **Task 1.1: Multi-Tenancy Tables**
    *   Create `organizations` and `organization_members`.
    *   Update RLS to support organization-level access.
*   **Task 1.2: Law Versioning Tables**
    *   Create `law_collections` (e.g., "Jordan Labor Law").
    *   Create `law_versions` (e.g., "Amended 2023").
    *   Create `law_articles` (Stores text, `article_uid`, metadata).
    *   Create `article_embeddings` (Stores vectors, linked to `law_articles`).

### Phase 2: Production Data Pipeline
*   **Task 2.1: Robust Ingestion Script**
    *   Rewrite `ingest_json_law.ts` to handle the new **Hierarchical JSON**.
    *   Implement **Upsert by `article_uid`**: Update text if changed, insert if new. **Never auto-delete**.
*   **Task 2.2: Embedding Abstraction**
    *   Refactor embedding logic to support swappable providers.
    *   Default: `intfloat/multilingual-e5-large` (Local).
    *   Production Option: OpenAI `text-embedding-3-large`.

### Phase 3: Advanced NLP & Citations
*   **Task 3.1: Strict Citation Enforcement**
    *   Modify System Prompt: Answers **MUST** cite Article Number & Law Name.
    *   Fallback: If no relevant text is found, return exactly: *"لا يوجد نص قانوني صريح يدعم ذلك"*.
*   **Task 3.2: Internal Reasoning (CoT)**
    *   Implement "Chain of Thought" logic that is **hidden** from the user.
    *   Final Output: Legal Conclusion + Citations + Short Explanation only.
*   **Task 3.3: Model Upgrade**
    *   Switch active model to `intfloat/multilingual-e5-large`.

## Next Step
I am ready to begin **Phase 1: Core Architecture & Schema**. Shall I proceed with creating the new database tables?