<img src="public/brand/classlane-mark.png" alt="" width="56" height="56">

# ClassLane by KanyouAI

**School management software for tutoring centres and small academies.** ClassLane connects class scheduling, student attendance, lesson materials, and assessment results in one place. A centre can plan a term, keep tutors on the same timetable, and give families a private view of student progress.

**[Try the live demo](https://classlane-demo.vercel.app/demo)** to see fictional Maple Academy's timetable, attendance, and published results without signing in.

[How it works](#how-it-works) · [Run locally](#run-locally) · [Self-host for a university](docs/self-hosting.md) · [Architecture](#architecture) · [Tests](#tests)

## How it works

![Four ClassLane screens from fictional Maple Academy showing class scheduling, tutor attendance, the student Today page, and guardian progress](docs/assets/classlane-walkthrough.gif)

| Role | What they do |
| --- | --- |
| **Administrator** | Invite staff and families, preview and import a student CSV, assign tutors, enroll students, link guardians, and schedule individual or recurring lessons. Track outstanding fees when needed. |
| **Tutor** | Open assigned classes, record attendance, track absences that need follow-up, share lesson materials and recordings, and save assessment drafts before publishing results. |
| **Student** | Open **Today** for upcoming classes and reminders. Open class materials, attendance history, and their own published results. |
| **Guardian** | Open **Child Progress** to see upcoming classes, attendance, and published results for each linked child. |

An administrator schedules a lesson and enrolls a student. The tutor records attendance and publishes an assessment when it’s ready. The student sees the result on **Today**, and their linked guardian can review it in **Child Progress**.

### Add your academy's brand

Go to **Settings → Academy branding** as an administrator. Enter your academy's name, choose a primary colour and an accent colour, and upload a static PNG, JPEG, or WebP logo up to 2 MB. Save to apply it to sign-in and the app navigation. **Restore ClassLane defaults** brings back the original logo and colours.

## Run locally

Use Node.js 20.9 or newer, npm, and PostgreSQL. The example below uses Docker to start PostgreSQL on loopback and gives the app a separate runtime login so database access policies are exercised.

### 1. Clone and install

```sh
git clone https://github.com/kanyouai/ClassLane.git
cd ClassLane
npm ci
```

### 2. Start the demo database

```sh
docker run --name classlane-postgres -e POSTGRES_PASSWORD=classlane-local -e POSTGRES_DB=spark_campus_pilot -p 127.0.0.1:5432:5432 -d postgres:16
docker exec classlane-postgres pg_isready -h 127.0.0.1 -U postgres -d spark_campus_pilot
docker exec classlane-postgres psql -v ON_ERROR_STOP=1 -U postgres -d spark_campus_pilot -c "CREATE ROLE classlane_app LOGIN PASSWORD 'classlane-app-local';"
```

Wait for `pg_isready` to report that PostgreSQL accepts connections before creating the login.

### 3. Configure, migrate, and seed

Create `.env` in the project root with the following demo configuration. Generate an independent `AUTH_SECRET` with `node -p "require('node:crypto').randomBytes(32).toString('base64')"` and paste the result into the file.

```dotenv
DATABASE_URL="postgresql://classlane_app:classlane-app-local@127.0.0.1:5432/spark_campus_pilot"
DATABASE_URL_UNPOOLED="postgresql://postgres:classlane-local@127.0.0.1:5432/spark_campus_pilot"
AUTH_SECRET="<paste your generated secret>"
NEXT_PUBLIC_AI_ENABLED="false"
```

Apply the migrations with the direct connection, grant runtime access to the new tables, and load fictional Maple Academy.

```sh
npm run db:migrate
docker exec classlane-postgres psql -v ON_ERROR_STOP=1 -U postgres -d spark_campus_pilot -c "GRANT USAGE ON SCHEMA public TO classlane_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO classlane_app; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO classlane_app;"
npm run db:seed
npm run dev
```

Open [ClassLane on localhost](http://localhost:3000). These fictional accounts use the demo password `CampusDemo-Only-2026!`.

| Try as | Sign-in email |
| --- | --- |
| Maya, administrator | `maya.admin@maple.test` |
| Samir, tutor | `samir.tutor@maple.test` |
| Ari, student | `ari.student@maple.test` |
| Jules, Ari’s guardian | `jules.guardian@maple.test` |
| Nia, a second student for access checks | `nia.student@maple.test` |

For your university's own instance, follow the [self-hosting guide](docs/self-hosting.md). It covers a clean database, the first admin account, an HTTPS domain, storage, and your university's branding. See the [pilot operator guide](docs/pilot-operator.md) for staging and recovery checks.

## Architecture

```mermaid
flowchart LR
  user["Admin · Tutor · Student · Guardian"] --> pages["Next.js App Router"]
  pages --> auth["Auth.js session and role checks"]
  pages --> server["Server Actions and Route Handlers"]
  auth --> server
  server --> prisma["Prisma"]
  prisma --> db["PostgreSQL · role and record policies"]
  server --> access["Authorized material downloads"]
  access --> disk["Local uploads"]
  access --> blob["Private Vercel Blob on hosted deployments"]
```

ClassLane uses a single academy per deployment. The server checks the current account and role. For sessions, attendance, and results, PostgreSQL row-level policies restrict records by class assignment, enrollment, or guardian link. Material downloads use server-side authorization.

| Directory | What to find |
| --- | --- |
| [`src/app`](src/app) | Role pages, authentication routes, and file APIs |
| [`src/components/campus`](src/components/campus) | Scheduling, attendance, reminders, and progress views |
| [`src/lib`](src/lib) | Authentication, class and learner permissions, server actions, and data access |
| [`prisma`](prisma) | PostgreSQL schema, migrations, and demo seed |
| [`tests`](tests) | Browser workflows and unit tests |

## Tests

```sh
npm run lint
npm run typecheck
npm run test:classlane
npm run build
npm run test:pilot
```

The browser suite uses Chrome and a freshly migrated and seeded loopback database or schema. It creates fictional records during the run. Use a separate schema from your interactive demo. The [verification report](docs/pilot-verification.md) lists the cases exercised and the remaining checks for hosted pilots.

## Pilot roadmap

1. **Rehearse locally.** Follow the [demo sequence](docs/pilot-operator.md#demo-sequence) with the four roles. Try moving a lesson, marking attendance, and publishing one result.
2. **Verify the pilot host.** Test private upload and download access, account revocation, and paired database and file recovery in isolated staging.
3. **Review with one academy.** Confirm operator responsibilities, access reviews, and retention periods before adding real student data.
