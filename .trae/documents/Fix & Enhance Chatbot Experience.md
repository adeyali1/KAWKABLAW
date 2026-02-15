# Comprehensive Chatbot Enhancement Plan

## 1. Fix Admin Playground Error
*   **Problem:** The API returns an empty body when the RAG "Strict Mode" triggers a refusal, causing `JSON.parse` errors in the frontend.
*   **Solution:** Update `api/lib/rag.ts` to return the refusal message object explicitly instead of just `return;`.
    *   Currently: It inserts into DB and returns `undefined`.
    *   Fix: Return `{ content: refusalMessage, citation_metadata: [], role: 'assistant' }`.

## 2. Fix Chat Initialization Flow (Stop Auto-Message)
*   **Problem:** `NewConsultation.tsx` sends "Started via instant chat" as the first user message, triggering an unwanted AI response.
*   **Solution:**
    *   **Frontend:** Update `NewConsultation.tsx` to send an empty `description` or a special flag.
    *   **Backend:** Update `api/routes/consultations.ts` to **skip** creating the initial message if the description is the default "Started via instant chat" string.
    *   **Result:** The chat will open empty (0 messages), allowing the user to see the "Start Buttons" (Templates).

## 3. Context Selector & Defaults
*   **Problem:** Context defaults to "General" in the DB but flickers to "Labor" in the UI.
*   **Solution:**
    *   **Frontend:** Initialize context state in `ConsultationDetails.tsx` as `null` (loading) instead of hardcoded defaults.
    *   **Backend:** Ensure `POST /api/consultations` accepts explicit `jurisdiction` and `category` from the frontend if provided.

## 4. Enable Template Selection for Chat
*   **Problem:** Users cannot choose a "Persona" (e.g., Strict Labor Lawyer vs. Friendly Advisor).
*   **Solution:**
    *   **New UI Component:** Add a **"Select Assistant Mode"** modal/dropdown that appears *before* the first message is sent.
    *   **Integration:** When the user selects a mode, update the `consultation.prompt_config` in the database via a new API call (`PATCH /api/consultations/:id`).

## 5. "Best of the Best" Enhancements
*   **Prompt Engineering:** Update the System Prompt in `rag.ts` to be more authoritative and structured (using the "Chain of Thought" improvements from the previous phase).
*   **UI Polish:** Add a proper "Welcome" screen inside the empty chat with:
    1.  **Jurisdiction Selector** (Jordan/UAE)
    2.  **Law Selector** (Labor/Company)
    3.  **Assistant Persona Selector** (Strict/Helpful)

---

## Execution Steps
1.  **Backend Fixes:** `rag.ts` return value, `consultations.ts` initial message logic.
2.  **Frontend Logic:** `NewConsultation.tsx` cleanup.
3.  **UI Redesign:** Enhance `ConsultationDetails.tsx` to show the **Configuration Screen** when the chat is empty.

I am ready to begin **Step 1: Backend Fixes**. Shall I proceed?