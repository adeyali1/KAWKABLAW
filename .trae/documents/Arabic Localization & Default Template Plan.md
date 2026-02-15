# World-Class LawBot: Arabic & Default Logic Update Plan

## Executive Summary
This plan ensures the entire "Structured Legal Assistant" experience is **natively Arabic** and **defaulted** for all users. It addresses the user's report that the old English instructions were still active and that the UI was not localized.

---

## 1. Backend: Enforce Arabic & Default Logic
### 1.1 Update Structured Prompt Engine (`api/lib/prompts/structuredLegal.ts`)
*   **Goal:** Force the AI to output in Arabic even if the prompt logic is defined in English.
*   **Action:**
    *   Inject `LANGUAGE RULE: Your final response MUST be in professional Legal Arabic (اللغة العربية القانونية).`
    *   Update the 6-step workflow instructions to explicitly mention Arabic output for headings and content.

### 1.2 Set Default Behavior (`api/lib/rag.ts`)
*   **Goal:** Make "Structured Legal Assistant" the default mode if no template is selected.
*   **Action:**
    *   Change fallback logic: `const behaviorMode = config.behavior_mode || 'structured_legal';`
    *   Ensure the default `prompt_config` object has sensible defaults (Jurisdiction: "Ask User", Tone: "Professional").

## 2. Frontend: Arabic Localization (UI/UX)
### 2.1 Localize Thinking Process (`src/components/ThinkingProcess.tsx`)
*   **Goal:** User sees "Checking Laws..." in Arabic during the wait time.
*   **Translations:**
    *   "Analyzing Jurisdiction..." → "جاري تحليل الاختصاص القضائي..."
    *   "Searching Legal Precedents..." → "البحث في السوابق القانونية..."
    *   "Structuring Advice..." → "صياغة الاستشارة القانونية..."
    *   "Drafting Response..." → "كتابة الرد النهائي..."

### 2.2 Localize Smart Suggestions (`src/pages/ConsultationDetails.tsx`)
*   **Goal:** All suggested chips must be in Arabic.
*   **Translations:**
    *   "What are my rights..." → "ما هي حقوقي في حال الفصل التعسفي؟"
    *   "Explain Article 55..." → "اشرح المادة 55 من قانون العمل"
    *   "Draft a demand letter..." → "صغ لي خطاب مطالبة بالأجور"
    *   Contextual: "I am in Jordan" → "أنا في الأردن", "It happened today" → "حدث ذلك اليوم".

## 3. Execution Order
1.  **Backend Prompts:** Update `structuredLegal.ts` to enforce Arabic.
2.  **Backend RAG:** Update default behavior to `structured_legal`.
3.  **Frontend Components:** Translate `ThinkingProcess.tsx` and `ConsultationDetails.tsx`.
4.  **Verification:** Restart server and verify a new chat starts in Arabic automatically.

I am ready to execute this plan immediately.