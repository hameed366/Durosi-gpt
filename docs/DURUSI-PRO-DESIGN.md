# Durusi Pro — مساحة التعلم الشخصية
## Concept and design direction
Owner explicitly requested a different visual identity, layout and substance from Wajad. Working name Durusi Pro (not a trademark approval). A digital study desk, not a video catalogue. Signature: ivory paper, olive editorial rules, indexed book spines and a daily task ledger; no glass, glow, gradients, decorative spheres, identical subject tiles or competitor assets. Calm motion only for state feedback. Arabic-first; English localization is a future implementation gate.
### Semantic palette (light)
- paper #F7F5EF; surface #FFFEFA; ink #252B26; muted #575F55; rule #D4D9CD; interactive #344E3C; selected #E5EBDD; copper/text accent #85502F; inverse #FFFFFF; error #9A362C. Use semantic CSS aliases; dark variant remains to be designed and contrast-tested. Provisional letter mark only: do not replace existing approved icon or ship a new logo before approval and provenance review.
### Navigation and purpose
- اليوم: next task + today checklist + progress ledger. Primary action resume learning.
- موادي: grade and semester, searchable curriculum index; subject → unit → lesson. Primary action open a lesson.
- خطتي: dated tasks, due dates and self-scheduled study; rescheduling and completion; use real recorded progress, not fabricated recommendations.
- اختباراتي: lesson practice, unit reviews, history, feedback and optional mastery assessment. Existing bank is preserved pending curriculum validation. Do not claim AI/adaptive scoring before implementation.
- مكتبتي: filter notes, worksheets, saved lessons and authorized PDFs; metadata, licensing, downloads only when permitted.
- حسابي: profile, settings, theme, backups, privacy; role-specific teacher/administrator entry only after server authorization. No pretend cloud login.
- Lesson desk: title, learning objectives, existing media, linked worksheets, personal notes, quick practice, completion and next/previous. No paid media URL in public JSON.
- Teacher Studio: local content editing kept; future authenticated workspace with curriculum drafts, preview, publish, quizzes, assignments and authorized aggregate student progress.
- Parent account excluded by owner decision. No independent parent access to student records.
- Admin: future roles, school/grade assignments, content approvals, entitlements and audit history.
### Responsive grammar
Desktop: right-hand navigation, paper-like document layout, two-column study desk. Tablet: flexible columns. Phone: compact nav with minimum 44px touch targets; use More if needed. Test 320/390/768/1024/1440 and keyboard, RTL, reduced motion and browser contrast. No new dependencies in the concept phase.
### Roadmap
1. Design proof: independent clickable prototype, simulated data clearly marked; approve visual direction before integration.
2. Integrate into current app in a review branch: inventory and preserve every prior function, five existing themes as optional legacy skins unless owner asks otherwise; preserve durusi_v1, IDs and exports; add tests for real navigation and data compatibility.
3. Local study notes and planning with a versioned reversible schema; validated lesson practice and accessible feedback.
4. Server authentication and role enforcement; link teachers to assigned students safely; migration/backup and data privacy.
5. Teacher publishing workflow and curriculum import with provenance, preview and approval.
6. Server-enforced paid video entitlements, payment provider and secure webhook verification; no demo purchase claims.
7. Native Android/iOS builds, signed installation and commercial release after rights review and real-device validation.
### Engine and release gates
Use Hameed Math AI Engine v2.3.0 premium-frontend, brand-guardian, architecture, responsive-design, accessibility, quality-gate, visual-critic and auto-debugger instructions. Record actual skill versions and feature snapshot before and after integration. Preserve stable main; prior PR #2 remains an unmerged reference only, not the release candidate. Verify all original features, PWA, Chromium and WebKit, screenshots, Arabic/English localization where implemented, real hardware and native build. Explicit owner signoff before merge. No legal assurance: audit code/asset/font/content licenses and trademark, and compare actual screens before commercial release. The concept is not a production implementation.
