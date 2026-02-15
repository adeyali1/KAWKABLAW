# Comprehensive Upgrade Plan: Law Chatbot

## Executive Summary
This plan addresses the critical performance, UX, and code quality issues identified in the audit. The primary focus is eliminating chat latency via streaming, refactoring the UI into reusable components, and hardening the Admin Template System.

---

## 1. Performance Optimization (High Priority)

### 1.1 Implement Chat Streaming (SSE)
*   **Goal:** Replace 5-second polling with real-time token streaming.
*   **Backend:**
    *   Create `GET /api/consultations/:id/stream` endpoint using Server-Sent Events (SSE).
    *   Refactor `api/lib/rag.ts` to support `stream: true` (requires updating `generateCompletion` wrapper).
    *   Stream chunks as `data: { token: "..." }` events.
*   **Frontend:**
    *   Update `ConsultationDetails.tsx` to use `EventSource` for real-time updates.
    *   Implement a "streaming cursor" effect for better UX.

### 1.2 Parallelize RAG Pipeline
*   **Goal:** Reduce server processing time.
*   **Action:** Modify `processConsultation` in `api/lib/rag.ts` to run Vector Search and Keyword Search (Regex/Text Boost) in parallel using `Promise.all`.

---

## 2. UI/UX & Code Quality (High Priority)

### 2.1 Component Refactoring
*   **Goal:** Eliminate code duplication and ensure consistency.
*   **Action:** Create the following reusable components in `src/components/ui/`:
    *   `Button.tsx`: Variants (primary, secondary, danger, ghost).
    *   `Input.tsx` & `Select.tsx`: Standardized form controls.
    *   `Modal.tsx`: Generic modal wrapper.
    *   `MessageBubble.tsx`: Encapsulates user/AI message styling, citations, and feedback buttons.
    *   `Badge.tsx`: For status indicators (e.g., "Active", "Strict Mode").

### 2.2 Chat UX Enhancements
*   **Goal:** Make the chat feel modern and responsive.
*   **Action:**
    *   **Auto-Scroll:** Improve `scrollToBottom` logic to handle streaming content gracefully.
    *   **Message Grouping:** Group consecutive messages from the same sender visually.
    *   **Loading States:** Replace simple spinners with "Skeleton Loaders" or "Thinking..." indicators.

---

## 3. Admin Template System Upgrade

### 3.1 Advanced Template Editor
*   **Goal:** Improve usability and safety.
*   **Action:**
    *   **Preview Mode:** Add a "Live Preview" button in the editor that opens a mini-chat using the current draft config.
    *   **Validation:** Add client-side validation (e.g., preventing "Strict" mode with "None" citation rules).
    *   **Versioning:** Add a `version` column to `prompt_templates` to track changes (Phase 2, but prepare schema now).

### 3.2 Atomic Activation
*   **Goal:** Prevent race conditions.
*   **Backend:** Create a specific RPC or Transaction endpoint `/api/prompts/:id/activate` that atomically sets `is_active=true` for one ID and `false` for all others in the same domain.

---

## 4. Code Quality & Testing

### 4.1 Error Handling Standardization
*   **Action:** Create a centralized `AppError` class and middleware in the backend to handle 400/403/500 errors consistently with JSON responses.

### 4.2 Type Safety
*   **Action:** Create shared Types definitions (e.g., `types/index.ts`) for `Message`, `Consultation`, `PromptTemplate` to be used by both Frontend and Backend (if possible, or duplicated cleanly).

---

## Execution Order
1.  **Refactor Components:** Build the UI library foundation first.
2.  **Streaming Implementation:** Upgrade the Chat Core (Backend + Frontend).
3.  **Admin Upgrades:** Enhance the Template System and Activation logic.
4.  **Polish:** Apply new components to existing pages (`AdminDashboard`, `ConsultationDetails`).

I am ready to begin **Phase 1: Refactor Components**. Shall I proceed?