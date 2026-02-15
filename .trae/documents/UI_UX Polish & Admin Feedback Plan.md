# UI/UX Enhancement & Admin Feedback Plan

## Executive Summary
This plan addresses the user's request to "polish" the chat interface by hiding internal AI reasoning, automating suggestions, and providing a proper Admin Feedback view. It also ensures "Jordan" is the hardcoded default context.

---

## 1. Chat Interface Polish (Frontend)
### 1.1 Hide Reasoning Tags
*   **Goal:** User should never see `<reasoning>` text, even during streaming.
*   **Implementation:**
    *   Modify `ConsultationDetails.tsx` rendering logic.
    *   Create a helper function `cleanAIResponse(text)` that regex-strips `<reasoning>.*?</reasoning>` (and partial tags) before display.
    *   Apply this cleaner to both `streamContent` and `messages.content`.

### 1.2 Auto-Send Suggestions
*   **Goal:** Single-click interaction.
*   **Implementation:**
    *   Update `onClick` handler for suggestion chips.
    *   Instead of just `setNewMessage(text)`, call a new function `handleSuggestionClick(text)` that sets state AND calls `connectToStream(text)` immediately.

### 1.3 Remove Context Selectors
*   **Goal:** "Set Jordan as default without asking."
*   **Implementation:**
    *   Remove the "Context Selector" dropdown from the UI header in `ConsultationDetails.tsx`.
    *   Ensure the backend `rag.ts` defaults to 'Jordan' (already confirmed, but we will ensure the UI doesn't override it).

## 2. Admin Feedback View (New Feature)
*   **Goal:** "Add where the admin see the feedback."
*   **Implementation:**
    *   Create new component `src/components/admin/FeedbackList.tsx`.
    *   Fetch data from the `feedback_analytics` view (created in previous migration) or raw `messages` table filtered by `feedback IS NOT NULL`.
    *   Add a new tab/section in `AdminDashboard.tsx` to display this list (User Question, AI Answer, Feedback Type, Comment).

## 3. UI/UX Refinements
*   **Rating Icons:** Replace current Lucide icons with larger, clearer SVG/Button components if needed (or style existing ones better).
*   **Visual Hierarchy:** Improve spacing around the suggestion chips and message bubbles.

## 4. Execution Roadmap
1.  **Frontend Logic:** Fix `ConsultationDetails.tsx` (Hide reasoning, Auto-send suggestions, Remove context selector).
2.  **Admin Feature:** Create `FeedbackList` component and integrate into `AdminDashboard`.
3.  **Verification:** Test the chat flow to ensure reasoning is hidden and suggestions auto-send.

I am ready to start with **Step 1: Frontend Chat Logic**. Shall I proceed?