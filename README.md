Qorliq CV Builder
A full-stack CV builder built with Next.js. Users can create professional CVs, import an existing CV, choose a template, edit their details with a live preview, and download their CV in PDF or Word format.

The application includes authentication, Stripe payments, subscription management, and a personal dashboard.
Features
CV Creation & Editing
- Professional Templates: Choose from multiple CV layouts.
- Upload Existing CV: Import PDF, DOC, DOCX, or TXT files to extract information and populate the editor.
- Step-by-Step Editor: Add personal details, summary, experience, education, skills, languages, certifications, projects, and more.
- Live Preview: Preview changes while editing.
- PDF & Word Downloads: Export completed CVs.
- Responsive Layout: Create and manage CVs on mobile, tablet, and desktop.
User Dashboard
- My CVs: View and manage saved CVs.
- Download History: Track CV download activity.
- Account Settings: Manage personal account details.
- Billing Details: Update billing contact information and address.
- Plan Management: View current plan status and access expiry.
- Cancellation: Cancel paid access and return to the free account state.
Authentication & Payments
- Secure Login: Sign in with Google or email and password.
- User-Specific Records: Users can access only their own saved CVs.
- Stripe Integration: Support for one-time payments and recurring subscriptions.
- Payment Verification: Verify payments and process subscription updates through Stripe webhooks.
- Access Control: Restrict paid features according to the user's plan and access status.
Tech Stack
Area	Technologies
Frontend	Next.js, React, Tailwind CSS
Backend	Next.js API Routes
Database	MongoDB, Mongoose
Authentication	NextAuth.js, bcryptjs
Payments	Stripe
CV Extraction	pdf2json, Mammoth, word-extractor, Tesseract.js


Development Challenges & Solutions
CV Data Extraction
Challenge: Uploaded CVs use different layouts, headings, and date formats.

Approach: Extract text using format-specific libraries and apply parsing rules to identify contact details, experience, education, and other sections. Users can review and correct imported information in the editor.
Authentication & Data Ownership
Challenge: Keep each user's CVs and account information private.

Approach: Identify the logged-in user through the server session and scope database queries to their user ID.
Payment & Subscription Synchronization
Challenge: Keep application access consistent with payment and subscription status.

Approach: Use Stripe verification endpoints and webhooks to update plan details, payment status, and access dates.
Responsive Editing & Preview
Challenge: Display an A4 CV preview clearly alongside the editor on smaller screens.

Approach: Use responsive layouts and separate editing and preview views on mobile.
Billing & Cancellation
Challenge: Allow users to update billing information and cancel paid access.

Approach: Use authenticated APIs to update billing fields, cancel recurring Stripe subscriptions, and reset CV access fields to their default values.
Getting Started
Clone the repository:
git clone https://github.com/QandeelFaryad/qorliqcv.git
cd qorliqcv

Install dependencies:
npm install

Create a .env.local file and configure the environment variables used by the project, including MongoDB, NextAuth, Google authentication, and Stripe credentials.

Password reset emails use Gmail SMTP via Nodemailer. Configure these server-only variables in `.env.local` and in your production hosting environment:

```env
SMTP_USER=your-gmail-address@gmail.com
SMTP_APP_PASSWORD=your-16-character-google-app-password
SMTP_FROM=QORLIQ CV <your-gmail-address@gmail.com>
```

Create an App Password in your Google Account (2-Step Verification must be enabled); do not use your regular Gmail password. `SMTP_FROM` is optional and defaults to `SMTP_USER`. The reset link uses `NEXTAUTH_URL` (or `NEXT_PUBLIC_SITE_URL` if unset), which must be the public HTTPS origin in production. Reset tokens expire after 15 minutes and are stored only as SHA-256 hashes. The rate-limit collection uses a MongoDB TTL index on `expiresAt`; ensure the index is deployed in production.

Start the development server:
npm run dev

Open http://localhost:3000.
Production Build
npm run build
npm start

Repository
Qorliq CV Builder on GitHub
# CV Page UI/UX Redesign & Enhancement

Redesign and improve the existing CV page to make it clean, modern, user-friendly, fully responsive, and aligned with international UI/UX and industry standards. The entire page should feel polished, professional, and visually consistent with the rest of the application.

## 1. Preserve Existing Logic & Architecture
- Carefully analyze the existing codebase before making any changes.
- Preserve all existing business logic, API integrations, API hierarchy, request/response structures, and functionality.
- Follow the existing API design patterns, architectural hierarchy, coding conventions, and component structure.
- Do not break, remove, or unnecessarily refactor existing functionality.
- Reuse existing components, utilities, hooks, and services wherever possible.
- Focus primarily on UI/UX improvements while keeping the existing logic intact.

## 2. Modern & Professional CV UI
- Completely improve the current CV page design.
- Replace the existing CV presentation inside boxes/cards with a more professional, elegant, and industry-standard layout.
- Make CV items visually clean, well-organized, and easy to scan.
- Avoid unnecessary cards, boxed layouts, excessive borders, and clutter.
- Use proper typography, spacing, alignment, visual hierarchy, and responsive layouts.
- Follow modern international SaaS dashboard design standards.
- Ensure the design feels intuitive, premium, accessible, and user-friendly.

## 3. Full-Page Motion & Animations
Use modern, smooth, and subtle animations throughout the CV page with an appropriate motion library (prefer the one already installed in the project).

Implement animations such as:
- Smooth page entrance and transitions.
- Subtle CV item reveal animations.
- Smooth hover and interaction effects.
- Animated dropdown menus.
- Smooth modal transitions.
- Animated notification transitions.
- Responsive animation behavior across desktop and mobile.

Animations must feel premium and intentional, not distracting or excessive. Respect reduced-motion accessibility preferences.

## 4. Desktop Actions
On desktop, display the Edit and Download actions clearly and conveniently for each CV, following a clean industry-standard design.

- Keep Edit and Download easily accessible.
- Avoid cluttering the interface.
- Use appropriate icons, tooltips, spacing, and visual hierarchy.

## 5. Mobile Actions
On mobile devices, hide the direct Edit and Download action buttons.

Instead:
- Show a three-dot (⋮) menu for each CV.
- When the user clicks the three-dot menu, display a smooth, accessible action menu containing:
  - Edit
  - Download
  - Delete

The menu must be optimized for touch interactions, mobile screen sizes, and usability.

## 6. Delete Confirmation Modal
When the user clicks Delete, do not delete the CV immediately.

Instead, display a confirmation popup/modal with a professional design and smooth animation.

### Desktop behavior:
- Show the confirmation modal smoothly from the center of the screen.
- Add a subtle backdrop overlay.
- Use a smooth scale/fade entrance animation.
- Keep the modal visually polished and consistent with the application's design system.

### Mobile behavior:
- Show the confirmation modal as a bottom sheet.
- It should smoothly slide up from the bottom of the screen.
- Include appropriate spacing, touch-friendly buttons, and responsive sizing.
- Ensure the bottom sheet is accessible and works properly on mobile.

### Confirmation functionality:
- Clearly communicate that the user is about to delete the CV.
- Include Cancel and Confirm Delete actions.
- When the user clicks Cancel, close the popup smoothly without deleting anything.
- Only delete the CV when the user explicitly clicks Confirm Delete (or the confirmation equivalent).
- Connect the deletion action to the existing API and preserve its current logic.
- Prevent accidental or duplicate deletion requests.
- Handle API failures gracefully.

## 7. Notifications & Error Handling
Implement polished notification/toast messages for success, error, and relevant status feedback.

- Notifications should smoothly enter from the top of the screen.
- Use a clean, professional toast notification design.
- Include appropriate icons, typography, colors, and spacing.
- Automatically dismiss notifications when appropriate.
- Ensure notifications are responsive and accessible.

Examples:
- CV deleted successfully.
- Failed to delete CV.
- Download started.
- Something went wrong. Please try again.

Use the existing notification system if one is already implemented. Do not unnecessarily create a duplicate notification system.

## 8. Responsive & Accessibility Standards
- Ensure the page works perfectly across desktop, tablet, and mobile.
- Maintain consistent spacing and alignment across screen sizes.
- Use accessible buttons, keyboard navigation, focus management, and appropriate ARIA attributes.
- Ensure dropdowns and modals work with keyboard and screen readers.
- Respect reduced-motion preferences.

## 9. Implementation Requirements
- Inspect the existing page and related components before implementation.
- Understand the current API flow and deletion/download/edit logic.
- Implement the redesign within the existing architecture.
- Do not use mock data or dummy functionality.
- Do not break existing API integrations.
- Avoid unnecessary dependencies.
- Ensure the implementation is clean, reusable, maintainable, and production-ready.
- Test the existing functionality after implementation.

**Goal:** Deliver a fully redesigned, animated, responsive, and professional CV page that follows international UI/UX standards while preserving the existing business logic, API design hierarchy, and functionality. The design should look polished on desktop and mobile, with intuitive CV management actions and smooth confirmation and notification animations.