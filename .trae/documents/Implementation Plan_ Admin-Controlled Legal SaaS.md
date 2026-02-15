# Comprehensive Implementation Plan: Arabic Legal SaaS Upgrade

## Executive Summary
This plan addresses the 5 core instructions to transform the application into a production-ready Admin-Controlled Legal SaaS. Key changes include a dynamic Prompt System, advanced Document Management, a streamlined Chat UX, and a dedicated Admin Test Environment.

---

## Phase 1: Admin Prompt System & Templates (Instructions 1 & 4)

### 1.1 Database Schema Update
*   **Modify `prompt_templates` Table:**
    *   Add `restriction_level` (enum: `light`, `medium`, `strict`).
    *   Add `citation_rule` (enum: `strict`, `loose`, `none`).
    *   Add `answer_style` (enum: `concise`, `detailed`, `professional`).
    *   Add `domain` (e.g., `Labor`, `Company`, `General`).
*   **Seed Data:** Insert default templates for Labor, Company, and General domains with varying restriction levels.

### 1.2 Backend API Updates
*   **Update `GET /api/prompts`:** Return new fields.
*   **Update `POST /api/prompts`:** Support creating/editing new fields.
*   **Update RAG Logic (`api/lib/rag.ts`):**
    *   Accept `prompt_config` (overrides) in `processConsultation`.
    *   Dynamically construct the System Prompt based on selected template fields.

### 1.3 Admin Frontend Updates
*   **Prompt Editor:** Update `AdminDashboard.tsx` to include dropdowns for Restriction Level, Citation Rules, and Domain.
*   **Template Library:** Show list of templates with "Clone" button.

---

## Phase 2: Document Upload & RAG (Instruction 2)

### 2.1 Backend Ingestion API
*   **Create `POST /api/admin/documents/upload`:**
    *   **Input:** File (PDF/Word), Jurisdiction, Law Type, Organization ID (optional).
    *   **Processing:**
        *   Use `pdf-parse` (and add `mammoth` for Word).
        *   **Non-Destructive Upsert:** Use the logic from `ingest_v2.ts` to upsert articles into `law_articles` instead of wiping data.
        *   **Chunking & Embedding:** Process in background.

### 2.2 Frontend Document Manager
*   **Admin Upload UI:** Add form in Admin Dashboard for uploading laws with metadata.
*   **Status Tracking:** Show upload progress and ingestion status (Processing/Completed).

---

## Phase 3: Chat UX Redesign (Instruction 3)

### 3.1 Streamlined Chat Flow
*   **Refactor `NewConsultation.tsx`:**
    *   **Remove Form:** Replace with a direct chat interface.
    *   **Immediate Session:** Create a "Guest" or "New" session immediately on load (or local state until first message).
*   **In-Chat Context Selector:**
    *   Add a **"Context Bar"** at the top of the chat or as a modal on first load.
    *   Fields: **Jurisdiction** (e.g., Jordan, UAE), **Law Domain** (Labor, Commercial).
    *   **Effect:** Sets the context for the session without leaving the chat.

---

## Phase 4: Admin Test Mode (Instruction 5)

### 4.1 Admin Playground Page
*   **Create `src/pages/AdminPlayground.tsx`:**
    *   **Split View Layout:**
        *   **Left:** Chat Interface.
        *   **Right:** Controls & Debug Info.
    *   **Controls:** Select Template, Override Restriction Level, Select Law.
    *   **Debug View:** Show Retrieved Chunks (Source, Score, Text) and Raw AI Response.

### 4.2 Backend Test Endpoint
*   **Create `POST /api/admin/chat/test`:**
    *   Accepts `message`, `prompt_config`, `retrieval_config`.
    *   Returns: `response`, `retrieved_documents`, `prompt_used`.
    *   Does **not** save to user history (or saves with `is_test=true`).

---

## Execution Order
1.  **Database & Seeds:** Update Schema + Insert Templates.
2.  **Backend Logic:** Update RAG & Add Test Endpoint.
3.  **Frontend Admin:** Build Playground & Prompt Editor.
4.  **Frontend User:** Redesign Chat UX & Context Selector.
5.  **Ingestion:** Finalize Admin Upload API.

I am ready to begin **Phase 1: Database & Seeds**. Shall I proceed?