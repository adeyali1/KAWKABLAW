# World-Class LawBot Implementation Plan (Refined)

## Executive Summary
This plan transforms the current prototype into a premium SaaS product by upgrading the **UX to be "legal-grade"** (clean, trustworthy, multi-stage thinking) and the **Admin experience to be "zero-ambiguity"** (versioned templates, deep feedback loops). It now includes a core **"Structured Legal Assistant"** behavior engine and **Adaptive UX** suggestions.

---

## 1. Core Logic: "Structured Legal Assistant" Engine
*   **Goal:** Enforce professional legal workflow automatically, removing the burden from Admins.
*   **Implementation:**
    *   Create a reusable **System Prompt Module** (`api/lib/prompts/structuredLegal.ts`).
    *   **Logic Flow (Enforced):**
        1.  **Empathy & Control:** Acknowledge situation professionally.
        2.  **Disclaimer:** Mandatory preamble.
        3.  **Intake Phase:** If jurisdiction/facts are missing, ASK first (do not guess).
        4.  **Immediate Safety:** Warn against signing waivers/destroying evidence.
        5.  **High-Level Rights:** Only provided after facts are confirmed.
        6.  **Actionable Next Steps:** "Draft Letter", "Evaluate Case".
    *   **Admin UI:** Admins simply select "Behavior: Structured Legal Assistant" and configure variables (Jurisdiction, Tone, Role Name) without writing the complex prompt logic.

## 2. Adaptive UX: Smart Suggestions 2.0
*   **Goal:** Suggestions that *react* to user behavior and context, not just static lists.
*   **Logic:**
    *   **Intent-Based:** If user asks about "termination", suggest "Calculate End of Service" or "Draft Objection Letter".
    *   **Feedback-Loop:** If user previously clicked "Too Generic", the next suggestion will be "Explain step-by-step with examples".
    *   **State-Aware:** If in "Intake Phase" (missing jurisdiction), suggest "I am in Jordan" or "I am in UAE".

## 3. Database & Schema Upgrades
*   **Goal:** Support complex feedback and template versioning.
*   **Action:**
    *   Add `version` and `parent_id` to `prompt_templates`.
    *   Add `feedback_category` and `feedback_text` to `messages`.
    *   Add `behavior_mode` column to `prompt_templates` (e.g., 'custom', 'structured_legal').

## 4. Premium User UX (Frontend)
### 4.1 Multi-Stage Thinking Animation
*   **Goal:** Build trust by showing the AI's "thought process".
*   **Component:** `ThinkingProcess.tsx`
    *   **States:** "Analyzing Jurisdiction" → "Searching Precedents" → "Structuring Advice" → "Drafting".
    *   **Tech:** Framer Motion (or CSS animations) for smooth transitions.

### 4.2 Deep Feedback Loop
*   **Goal:** Capture *why* an answer was bad.
*   **UI:** When user clicks 👎 (Thumbs Down):
    *   Open a small modal/popover.
    *   **Options:** "Inaccurate", "Wrong Jurisdiction", "Too Generic".
    *   **Text:** Optional explanation field.

## 5. Execution Roadmap

1.  **Schema Migration:** Add versioning, feedback fields, and behavior mode.
2.  **Structured Engine:** Implement the `structuredLegal` prompt generator in Backend.
3.  **Feedback System:** Implement Backend API + Frontend Modal.
4.  **Adaptive UX:** Implement "Thinking" animation and Smart Suggestions logic.
5.  **Admin Upgrade:** Update Dashboard to select "Structured Legal Assistant" mode.

I will start with **Step 1: Schema Migration & Structured Engine**. Shall I proceed?