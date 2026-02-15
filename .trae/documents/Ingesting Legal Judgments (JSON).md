I will proceed with a comprehensive transformation of the website to a modern Arabic RTL design.

### 1. Configuration & Technical Foundation

* **HTML Structure:** Update `index.html` to set `lang="ar"` and `dir="rtl"`.

* **Typography:** Integrate the **'Cairo'** or **'Tajawal'** Arabic font family from Google Fonts into `index.html` and configure `tailwind.config.js` to use it as the default sans-serif font.

* **Global Styles:** Ensure global CSS applies the RTL direction and new font family.

### 2. UI/UX RTL Transformation

* **Layout & Navigation (`Layout.tsx`):**

  * The Flexbox layout will automatically mirror with `dir="rtl"` (Sidebar will move to the right).

  * **Action:** Update spacing classes (convert `mr-` to `ml-` or use logical properties like `ms-`) to ensure icons and text align correctly.

  * **Action:** Flip absolute positioning (e.g., `left-0` -> `right-0`) for mobile menus and overlays.

* **Components:**

  * **Forms:** Ensure input fields (Login, Register, New Consultation) align text to the right.

  * **Icons:** Verify directional icons (arrows, chevrons) are flipped or replaced with RTL-aware versions.

### 3. Localization & Translation

I will translate the entire UI into professional Arabic (Legal domain tone):

* **Navigation:** "Dashboard" -> "لوحة التحكم", "Start New Chat" -> "استشارة جديدة".

* **Auth Pages:** Login/Register forms, labels, and error messages.

* **Consultation Flow:** "New Consultation" form fields, "Consultation Details" chat interface labels.

* **Admin Dashboard:** Stats, tables, and management tools.

* **Logo:** Replace "LegalMind AI" text with "المستشار القانوني" (The Legal Advisor) or "LegalMind AI" in Arabic typography.

### 4. Implementation Steps

1. **Modify Configs:** `index.html` and `tailwind.config.js`.
2. **Refactor Layout:** Apply RTL fixes and translations to `src/components/Layout.tsx`.
3. **Refactor Auth:** Update `src/pages/Login.tsx` and `src/pages/Register.tsx`.
4. **Refactor Main Pages:** Update `Dashboard.tsx`, `Home.tsx`, `NewConsultation.tsx`.
5. **Refactor Admin:** Update `AdminDashboard.tsx` and related components.

### 5. Quality Assurance

* Verify that the layout flows naturally from right to left.

* Ensure the Arabic font renders legibly at all weights.

* Check that no English text remains in key user flows.

