# EduBridge — Private Teacher–Student Learning & Tuition Management Platform

A complete, Dark-Mode-only, offline-first **Progressive Web App (PWA)** built for private online tuition between a **Teacher in India (`Asia/Kolkata`)** and a **Class 6 Student at The Indian High School (IHS), Dubai (`Asia/Dubai`)**, architected to expand to multiple students later.

> **Offline Prototype Notice:** This Phase 1 build runs 100% locally in the browser using **IndexedDB** with zero paid APIs or mandatory backend servers. Local demo login profiles demonstrate role separation and are distinct from production server-enforced authentication planned for Phase 2.

---

## Key Features Implemented (All 22 Modules)

1. **Role-Separated Dashboards (Teacher & Student):** Role-specific cards, quick actions, pending verifications, today's Google Meet banner, and tablet-friendly touch controls for the student.
2. **School Updates (IHS Dubai):** Upload circulars, exam notices, timetables, and syllabus PDFs/images with teacher acknowledgement status.
3. **Digital Textbook Library:** `Subject → Chapter → Individual Pages` workflow with camera capture or image upload, automatic page numbering, reordering, replace/delete, full-screen zoom viewer, and chapter completion tracking.
4. **Lesson Notes:** `Subject → Chapter → Notes` with multi-file PDF/image uploads, publish toggle, edit/delete, and chapter completion.
5. **Revision Library:** Dedicated quick-search cards for formulas, definitions, important questions, key concepts, summaries, and exam sheets.
6. **Daily Homework:** Full assignment lifecycle (`Assigned`, `In Progress`, `Submitted`, `Under Review`, `Approved`, `Rejected`, `Late`) with multi-photo answer sheet uploads, marks, feedback, mandatory rejection explanations, and student resubmission.
7. **Weekly Sunday Assessments:** Weekly test question papers, student answer uploads, marks evaluation, and permanent score history.
8. **Examination Model Papers:** Organized by exam (`PT1`, `PT2`, `Half-Yearly Examination`, `PT3`, `Annual Examination`, or custom) and subject.
9. **Mock Tests:** Supports `Live Google Meet`, `Homework`, and `Scheduled` mock examinations with answer uploads and scoring.
10. **Class Summary:** Manual upload of daily Google Meet / Gemini summaries, topics discussed, important questions, and concepts to revisit.
11. **5-Point Reward System & Daily Quiz Eligibility:** Homework (0–2) + Attentiveness & Discipline (0–2) + Participation (0–1) = 5 points. **Strict rule:** `>= 4/5` unlocks the Daily Quiz; `< 4/5` keeps the quiz locked.
12. **Daily Quiz Centre:** External quiz links (Blooket/Booklet/Quizizz) strictly gated by teacher assignment and the `4/5` reward rule.
13. **Google Meet Classroom:** Prominent Join Class button, scheduling, editing/replacing links, and cancellation.
14. **Chat & Doubt Discussion:** Topic-tagged messaging with attachments, read receipts, and dual timestamps.
15. **Presentation Library:** PDF and sandboxed HTML previews (`<iframe sandbox="">` with strict CSP). Private teacher-only decks are filtered out from student queries.
16. **Timetable & Class Schedule:** Weekly calendar view; teacher-only editing and cancellation.
17. **Student Performance & Marks:** Centralized marks table + 5 visual analytics (Subject-wise, Assessment-wise, Weekly, Monthly, Improvement/Decline trend).
18. **Student Progress & Class Performance:** Daily class logs, 1–5 ratings, and private teacher remarks hidden from the student.
19. **Overall Academic Report:** Real-time calculations across Daily, Weekly, Monthly, Exam-Wise, Yearly, and Overall Cumulative ranges with downloadable PDF export.
20. **Notification Centre:** Role-filtered in-app notifications with unread counts.
21. **Timestamps & Activity Logs:** UTC storage displayed in **Dubai (`Asia/Dubai`)** for the student and **both India (`Asia/Kolkata`) + Dubai (`Asia/Dubai`)** for the teacher; immutable teacher-only audit trail.
22. **Private Fee Management (Teacher-Only):** Monthly fee ledger (`Paid`, `Partially Paid`, `Pending`, `Overdue`) with downloadable PDF statements, strictly blocked from student accounts.

---

## 1. Installing Dependencies

Requires **Node.js 18+** (tested on Node v24.18.0).

```bash
npm install
```

> **Windows PowerShell note:** If PowerShell script execution policy blocks `npm`, run `npm.cmd install` instead of `npm install`.

---

## 2. Running the Application Locally

### Development Mode
```bash
npm run dev
```
*(or `npm.cmd run dev` in Windows PowerShell)*  
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Production Build & Preview (Recommended for Testing PWA Offline Mode)
```bash
npm run build
npm run preview
```

---

## 3. Accessing Teacher Mode & Student Mode

On launch, the **Demo Login Screen** offers two profiles:
- **Teacher Demo Profile:** Full administrative access, India (`IST`) + Dubai (`GST`) dual timestamps, grading/approval controls, private remarks, activity logs, and private fee management.
- **Student Demo Profile (IHS Dubai):** Tablet-optimized touch UI with Dubai time (`GST`) and restricted permissions enforced in `src/services/permissions.ts` and `src/services/dataService.ts`.

You can also switch between Teacher and Student roles anytime using the **Switch to Student / Teacher** button in the top bar or sidebar.

---

## 4. Installing the PWA

1. Build and serve via `npm run preview` (or deploy over HTTPS).
2. Open in **Google Chrome** or **Microsoft Edge** (laptop, Android tablet, or mobile) or **Safari on iPadOS**.
3. Click the **Install VidyaBridge** icon in the browser address bar (or **Share → Add to Home Screen** on iPad).
4. `public/manifest.webmanifest` and `public/sw.js` cache the app shell for offline launch with `public/offline.html` fallback.

---

## 5. Where Local Data Is Stored

- **Primary Database & File Storage:** Browser **IndexedDB** database named `edubridge_db` (26 object stores including `files`, `enrichmentLectures`, and `studentProfiles`).
- **Session Role Flag:** `sessionStorage` / `localStorage` key `edubridge_demo_role` (stores only `'teacher'` or `'student'`, never large files).
- **Auto-Refresh & Live Clock:** Auto-refreshes every 15 seconds, on tab focus, and across open tabs via `BroadcastChannel`, with 1-second ticking IST & Dubai clocks.
- **Persistence:** All uploaded files, marks, homework, messages, enrichment lectures, and profile records persist across page refreshes and browser restarts.

---

## 6. Backing Up & Restoring Data

1. Open **Backup & Settings** from the sidebar.
2. Click **Export Full Backup (.json)** to download a portable JSON archive containing all 24 IndexedDB stores and all uploaded binary files (base64-encoded).
3. To restore on the same or another browser, click **Restore from Backup**, select the `.json` file, and confirm.
4. Teachers can also click **Reset Demo Data** to restore the initial `[DEMO]` dataset.

---

## 7. Preparing for Future GitHub Deployment & Phase 2 Online Sync

Because `vite.config.ts` uses `base: './'`, the static production bundle in `dist/` can be deployed directly to **GitHub Pages**, **Cloudflare Pages**, **Netlify**, or **Vercel**:

```bash
git init
git add .
git commit -m "Initial VidyaBridge Phase 1 offline PWA"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

For Phase 2 multi-device sync, implement `CloudSyncAdapter` in `src/services/syncAdapter.ts` with Supabase/Firebase authentication, server-side RBAC policies, cloud object storage for `files`, WebSocket chat, and Web Push notifications in `public/sw.js`.
