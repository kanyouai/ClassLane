# ClassLane by KanyouAI — pilot operator guide

## Start with fictional data

Use a private, single-academy deployment or a local process. For the bundled seed and browser suite, create an empty PostgreSQL database named `spark_campus_pilot` on loopback. Set the three required variables before running any commands. Use a login with schema permissions for migrations and a runtime login with ordinary DML grants on the application's tables and sequences. The runtime login must be subject to PostgreSQL row-level security. The app rejects scoped operations when the connection bypasses those policies.

| Configuration name | Use |
| --- | --- |
| `DATABASE_URL` | Required runtime PostgreSQL connection. |
| `DATABASE_URL_UNPOOLED` | Required direct PostgreSQL connection for migrations. Local setups can use the same connection for both database variables. |
| `AUTH_SECRET` | Required independent Auth.js signing secret. |
| `AUTH_URL`, `AUTH_TRUST_HOST` | Auth.js URL and trusted proxy configuration when required by the host. Confirm the exact public origin on hosted staging. |
| `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID` | Existing private storage configuration for hosted uploads. Leave unset locally. |
| `NEXT_PUBLIC_AI_ENABLED`, `ANTHROPIC_API_KEY` | Existing optional AI settings. Keep AI disabled for the pilot. |
| `CLASSLANE_PUBLIC_DEMO` | Optional read-only student preview for a deployment with fictional Maple Academy data. Leave unset for an academy. |

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open the local app and sign in. Seed credentials are for this fictional database only. All five accounts use the same fictional password, `CampusDemo-Only-2026!`. Start any environment that may receive real records with an empty database, fresh credentials, and manually provisioned initial administrator through your approved setup. Keep demo databases separate.

| Pilot role | Fictional sign-in |
| --- | --- |
| Administrator | `maya.admin@maple.test` |
| Tutor | `samir.tutor@maple.test` |
| Student linked to guardian | `ari.student@maple.test` |
| Other student | `nia.student@maple.test` |
| Guardian | `jules.guardian@maple.test` |

## Demo sequence

In **Settings → Academy branding**, an administrator can set the academy name, logo, primary colour, and accent colour. The app adjusts colours for legibility in light and dark mode. **Restore ClassLane defaults** clears the custom brand.

1. Sign in as Maya. In **Settings**, set your academy's time zone. Open **Classes**, create a class with Samir assigned, then enroll both students. In **Sessions**, schedule eight weekly lessons in one action. Reschedule one using **This lesson only**, and verify the others keep their original time. Cancel an upcoming lesson and confirm it stays in the timetable marked as cancelled. Schedule a past lesson to practise attendance.
2. Under **Guardians**, invite a guardian and link Ari after verifying the relationship through the academy. Tutor, student, and administrator invitations use their respective admin screens. Deliver the temporary password privately. The recipient chooses a new password at first sign-in.
3. Sign in as Samir. Open the class's **Sessions** tab, record Ari as Present and Nia as Absent, then save. On **Teaching**, check **Attendance follow-up** for the completed lesson. Mark the absence as followed up after contacting the family through the academy's approved channel. Under **Files** or **Recordings**, share a fictional item. Under **Results**, save an assessment draft.
4. Sign in as Ari. **Today** shows upcoming sessions, attendance and published results. Open the class and download the shared item. Check that the assessment is absent while it is a draft. Publish it as Samir and refresh as Ari.
5. Sign in as Jules. **Child Progress** includes each linked child's next lessons, latest attendance and latest result. Confirm that the moved and cancelled lessons appear correctly and that schedule-change notices are visible in the notification menu. Optionally enable an in-app reminder for a lesson within the next 24 hours. Confirm that Nia's ID, an unrelated class ID, and a direct material URL reveal no protected content. Try unlinking Ari or suspending Jules with the guardian still signed in. The next request must lose access. Use **Settings** to reactivate or issue a replacement temporary password. Reactivation requires a fresh sign-in.
6. From **Students → Import CSV**, preview a sample file before creating student accounts. Check duplicate and rejected rows, then import the eligible entries. From **Settings → Optional fee records**, filter outstanding balances and export the filtered CSV as an administrator.
7. Run `npm run test:classlane` and `npm run build`, then point `DATABASE_URL` at a freshly migrated and seeded test database or schema on loopback for `npm run test:pilot`. Use a separate schema from any interactive demo. The browser suite creates student accounts, classes, sessions and other fictional records, so earlier runs can change what appears on the dashboards. It starts a temporary loopback app, uses installed Chrome, and stores uploads in a temporary directory. To use a different installed Chromium, supply its executable path after `npm run test:pilot --`.

Use this sample CSV to try the import preview.

```csv
name,email,grade,phone,fee_amount
"Bea Linden",bea.student@maple.test,Year 8,,120
"Cass River",cass.student@maple.test,Year 8,,0
```

The header requires `name` and `email`. The importer accepts up to 60 data rows and 96 KB per file. It checks duplicate email addresses against the file and the existing roster. It issues temporary credentials after import and does not auto-enroll the new students. Share the credentials privately.

### Data and access policy

- Only administrators schedule and enroll. Tutors record attendance and publish results for their assigned classes. Published results are immutable through the pilot UI. For a correction, record and label a corrected result and follow the academy's review process.
- Weekly series follow the selected IANA academy time zone across daylight-saving changes. Changing the academy time zone changes how existing sessions display. The stored instants are preserved. Ambiguous or nonexistent local clock times must be moved to a different time. Only future sessions can be rescheduled or cancelled, and overlaps for the class or its assigned tutor are rejected.
- Attendance opens at the scheduled start. An unmarked student has no attendance record. Attendance follow-up covers completed sessions within the last 14 days. Completed enrollments retain progress access, and withdrawing a student removes classroom access. Account suspension, password resets, and guardian unlinking revoke access on the next request. Previously downloaded files are outside application control.
- A guardian sees upcoming classes for active enrollments and attendance and published results for active linked students. Student code and name do not create access. Existing guardian links were preserved, so an operator must verify each imported link before opening a pilot to real people. The pilot uses in-app notices and opt-in dashboard reminders.
- Default setup has one academy and the four core roles. Assistant data and assigned-class access are preserved. The previously retired Support role stays retired. Fee records are manual admin entries. No payment processor is used.

## Migrate and recover

For a brand-new database, `npm run db:migrate` applies the migration history. For an **isolated clone** of the existing pre-pilot schema, compare its structure with the baseline migration and take a snapshot first. If it already matches that baseline, record the baseline once, then apply the pending migrations.

```sh
npx prisma migrate resolve --applied 20261205000000_spark_baseline
npm run db:migrate
npx prisma migrate status
```

The Campus migration runs in a transaction, keeps existing results visible with their original release time, and adds policy and integrity constraints. Use migration commands for Campus. `prisma db push` does not install the SQL policies.

Before a release, pause writes and capture a PostgreSQL snapshot plus a matching backup or versioned copy of private blobs or `uploads/`. Use the hosting provider's snapshot/restore facility or a logical dump that can read **all** protected rows. A runtime login under forced RLS is unsuitable for a complete dump. Use a separate approved backup account and encrypted storage.

For a self-managed PostgreSQL backup, use PostgreSQL client tools compatible with the server. Set the standard connection parameters in the operator shell without echoing them.

```sh
pg_dump --format=custom --file=campus-before-release.dump
pg_restore --exit-on-error --dbname=campus_restore campus-before-release.dump
```

Restore to an empty isolated database with compatible roles and privileges. Restore the matching material store, configure an isolated app against the restored database, check migrations and file references, and repeat the role smoke tests. If rollback is required, stop writes, preserve a snapshot of the post-release state, and restore the pre-release database and storage together with the matching app release. Reverting app code alone against a newer database is unsafe because old routes do not supply the policy context or know about draft publication.

## Before adding real student data

- Name an operator and a backup operator. Verify access for every invited account and guardian link, including removal from a current browser session. Review legacy guardian links and suspend obsolete accounts.
- Use academy-approved retention periods for attendance, assessments, logs, uploaded recordings, and backups. Assign who handles access, corrections, deletion and expired-backup disposal. The pilot has no automated retention or deletion workflow. Rehearse a manual process in staging and maintain a restricted audit record.
- Review consent and safeguarding for recordings. Use private storage, check download denial and a restore on the actual pilot host, and agree who can upload. Test the academy's largest expected file in staging. Approve an alternative if its browser or storage limit is too low.
- On an isolated copy, restore both database and files, re-run the four-role smoke test, and verify PostgreSQL policies under the actual runtime login. Monitor hosting and authentication errors without exporting personal data into logs or third-party systems.

## Measure the rehearsal

Time an administrator creating eight weekly lessons and moving one, first in their current process and then in ClassLane. Verify the revised time with the tutor and a linked guardian. During the pilot, tally schedule questions separately from payment questions each week. Compare the first two weeks with the centre's usual volume before adding another reminder channel.
