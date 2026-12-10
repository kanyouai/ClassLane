# ClassLane by KanyouAI — pilot verification

## Starting point

Checkout `main` at `fe5d233`, tracking `origin/main`. The prior commit scoped assistants by subject and retired Support Agent sign-in. Existing untracked local files were left in place. This review used the checkout and the previously documented deployed integrations. It did not query live pupil records.

### Routes, roles and storage before the change

- Administrator routes are unprefixed (`/dashboard`, `/classes`, `/students`, `/tutors`, `/parents`, `/settings`). The other areas use `/tutor`, `/student`, `/parent`, and `/assistant`. Support Agent sign-in was already retired.
- Auth.js credentials create signed JWT sessions. A Next.js proxy handles role-based routing and server actions have their own access checks. The baseline lacked a database check on session revocation after a JWT had been issued.
- PostgreSQL used `User`, the role profiles, `Class`, `Enrollment`, `ParentStudent`, `ClassAssistant`, `Material`, `Mark`, and supporting tables. It had no schedule, attendance, or assessment publication state.
- The existing Vercel deployment uses Next.js, Neon PostgreSQL and private Vercel Blob. Local material storage uses the filesystem. Anthropic integration and the AI flag were present. Payments are recorded in PostgreSQL and there is no payment gateway. One database represents one academy.

| Feature | Baseline status | Finding |
| --- | --- | --- |
| Role invitations | Partial | Admin, tutor and student account forms issued temporary passwords. Guardians self-registered and linked via code plus name. |
| Class, tutor assignment and enrollment | Partial | Class creation worked through the browser in the previous update. Enrollment wrote real rows, but tutor-side enrollment did not validate class ownership. |
| Session scheduling and upcoming classes | Missing | Class records had no meeting dates or upcoming session query. |
| Attendance | Missing | No roster workflow or attendance data. |
| Materials and recordings | Partial | Upload and download paths are real. Prior local test covered scoped files. Guardian material access and withdrawn enrollment access needed tightening, and hosted recordings were unverified for this pilot. |
| Assessment results | Partial | Real marks were immediately visible and draft/publication control was missing. Ranking read a broader class dataset. |
| Student Today and progress | Partial | Class and marks pages used real records. No upcoming sessions or attendance. |
| Guardian progress and revocation | Partial | Read routes checked links, but self-linking used guessable school identifiers and stale login tokens could outlive access changes. |
| Fee records | Partial | Existing admin entry and CSV export are implemented. Manual fee recording is out of the core release test. |
| Support | Works end to end for the tested administrator flow | Previous local browser test covered reassignment and replies to historical tickets. Out of scope in pilot navigation. |
| AI | Deferred placeholder by default | The route has an optional live Anthropic integration, with a coming-soon screen when disabled. No AI service was called in this pilot. |
| Analytics and ranking | Partial | Legacy tables and aggregates use database data. They were removed from the core navigation and rank views are outside pilot verification. |

## Release checks

The baseline `npm run build` succeeded. There was no configured `test` script. Baseline source lint found 2 errors and 3 warnings. The two errors were render-time clock use on the old guardian dashboard and synchronous state updates in the sidebar effect.

The new implementation first addressed invite-only guardian links, role checks and session revocation, then added scheduling and attendance, then draft publication and learner views. Attendance, sessions and grades use forced Postgres row-level security. Policies derive account role and scope from the authenticated actor in a transaction. Materials use server-side class authorization and database enrollment predicates. No academy identifier or tenancy mechanism was added.

| Check | Result |
| --- | --- |
| `npm run lint` | Pass, exit 0. |
| `npm run typecheck` | Pass, exit 0. |
| `npm run build` | Pass, 53 pages generated. Next.js reported an existing workspace-root warning due to an ancestor lockfile. |
| `npm run db:migrate` | Fresh local migrations passed. Legacy baseline upgrade also passed after explicitly marking the baseline applied. |
| Recovery exercise | Copied a migrated fictional Postgres database to an isolated snapshot database, then verified the original score and UTC publication time and that policy checks remained active. Hosted database and material-store recovery must be drilled on the intended pilot host. |
| `npm run test:pilot` | Pass, exit 0. Local Chrome exercised the production build against synthetic PostgreSQL data. |

The browser run covered role-specific invitations and first-password changes, class and session creation, enrollment, guardian linking, attendance edits surviving refresh, and byte-for-byte worksheet and audio downloads. A guardian and an unenrolled student received HTTP 403 for the restricted download. A 390 px student viewport showed the results without full-page horizontal overflow.

The student and guardian views hid an unpublished result. The tutor edited and published it, then the intended student saw it after refresh and a new sign-in. Switching account, student and class IDs gave no additional access. SQL checks confirmed default denial without an actor, denial of another tutor's grades, and denial of a guardian's access to a different student's marks and attendance. Unlinking and suspension revoked access in an existing browser session. Reactivation required a fresh sign-in. A password reset also invalidated the active session and required the user to change the replacement temporary password.

## Release decision

Go for a supervised, single-academy rehearsal with fictional data. Real student data is gated on a hosted private-storage test, a paired database and files recovery drill, and operator sign-off on legacy links, account revocation and retention.

## ClassLane timetable and onboarding update

The 10 December 2026 local verification used independent fictional demo and browser-test schemas. The existing demo schema upgraded in place, and a fresh synthetic schema applied all four migrations before seeding.

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Exit 0. |
| `npm run test:classlane` | Exit 0, 3 tests. Malaysian local time, daylight-saving recurrence and invalid clock times, and quoted CSV with duplicate and invalid rows passed. |
| `npm run build` | Exit 0, 54 pages generated. Next.js reported the existing workspace-root warning. |
| `npm run test:pilot` | Exit 0. Scheduled eight weekly sessions, rejected a tutor overlap, moved one and then a set of following lessons, and retained a cancelled session. Verified linked guardian notices, in-app reminders, attendance follow-up, admin CSV preview/import, and filtered balance export with a guardian denied. Prior role, materials, publishing, account isolation and revocation checks also passed. |
| Local demo | Four-role sign-in and a 390 px guardian viewport passed. The administrator opened the fee balance view and downloaded its export. |

## ClassLane branding and release verification

The expanded Chrome suite passed on a fresh fictional schema in loopback PostgreSQL, with all four migrations applied and a runtime account subject to row-level security. An earlier run against a reused test schema timed out because earlier runs filled the limited upcoming-session list. Run this suite on a fresh schema for each release check.

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Exit 0. |
| `npm run test:classlane` | Exit 0, three tests passed. |
| `npm run build` | The production build under test succeeded with 55 pages generated. Next.js reported the existing ancestor-lockfile warning. |
| `npm run db:migrate` and `npm run db:seed` | All four migrations applied and the fictional Maple Academy seed loaded. |
| `npm run test:pilot` | Exit 0. The core workflow, publication and role isolation cases passed. The suite also verified mobile sign-in, logo and icon assets, manual fee payments and balances, assistant subject changes, retired Support account denial, ticket replies and ownership, and the disabled AI state. |

The local run used filesystem storage and in-app reminders. Hosted private blob storage, live AI and provider recovery on the intended pilot host were outside this run. The supervised fictional-data rehearsal remains the release target.

## Hosted ClassLane demo and academy branding

The [live demo](https://classlane-demo.vercel.app/demo) uses fictional Maple Academy data in a separate Vercel project, with its own Neon database and private Blob store. The public page shows a read-only preview of one fictional student's timetable, attendance, and published results. Administrative sign-in uses a separate account.

| Check | Hosted result |
| --- | --- |
| Vercel CLI deployment | Ready. The public demo returned HTTP 200 and fit a 390 px viewport. |
| Sign-in and branding | Admin, tutor, student, second student, and guardian signed in. The administrator uploaded a logo, set colours, and restored defaults. An invalid image preserved the entered fields. The tutor could not open the branding settings. |
| Attendance and results | Attendance changes persisted. A draft stayed hidden before publishing. The published score appeared for the student and linked guardian, and the guardian could not open the second student's profile. |
| Private material storage | A tutor uploaded a worksheet to the demo Blob store. The enrolled student downloaded matching bytes, and the guardian received HTTP 403. |

The hosted recovery drill and academy operator sign-off are still required before a pilot uses real records.
