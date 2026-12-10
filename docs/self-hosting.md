# Self-host ClassLane for a university

Use your own PostgreSQL database and one ClassLane deployment for your university or programme. You can set the display name, logo and colour palette in the admin interface. A separate instance can use different branding and data.

## 1. Get the code

Fork the [ClassLane repository](https://github.com/kanyouai/ClassLane) if you want to make and maintain code changes. A direct clone works for a deployment customised entirely through settings.

```sh
git clone https://github.com/kanyouai/ClassLane.git
cd ClassLane
npm ci
```

Use Node.js 20.9 or newer, npm, PostgreSQL, and an HTTPS domain for the hosted app.

## 2. Prepare a clean database

Create a dedicated PostgreSQL database, for example `classlane_university`. Use a schema owner to run migrations and a separate login for the application. Connect as the owner to create the runtime role and set its password using your provider or `psql`.

```sql
CREATE ROLE classlane_app LOGIN;
GRANT CONNECT ON DATABASE classlane_university TO classlane_app;
```

Set `CLASSLANE_OWNER_URL` to the direct owner connection in a secure operator terminal. Use it for the migration command only. Prisma uses `DATABASE_URL_UNPOOLED` for schema changes.

```sh
DATABASE_URL="$CLASSLANE_OWNER_URL" DATABASE_URL_UNPOOLED="$CLASSLANE_OWNER_URL" npm run db:migrate
```

In the new database, grant the runtime login access to the application's schema, tables and sequences. Repeat these grants when a release adds tables or sequences. PostgreSQL row-level security must apply to the runtime login. Use a login without superuser privileges, table ownership, or `BYPASSRLS`.

```sql
GRANT USAGE ON SCHEMA public TO classlane_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO classlane_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO classlane_app;
```

## 3. Configure and start ClassLane

Use these config names in your host's secrets manager or a private `.env` file. For the web app, both database connection strings should belong to the runtime login. Supply the owner connection separately when running migrations.

| Config | Value |
| --- | --- |
| `DATABASE_URL` | Runtime PostgreSQL connection string. Use the pooled URL if your provider offers one. |
| `DATABASE_URL_UNPOOLED` | Direct connection string for the same runtime login. |
| `AUTH_SECRET` | Independent secret generated with `node -p "require('node:crypto').randomBytes(32).toString('base64')"`. |
| `AUTH_URL` | Your university's HTTPS ClassLane address. |
| `NEXT_PUBLIC_AI_ENABLED` | Set to `false` for the pilot. |
| `CLASSLANE_PUBLIC_DEMO` | Leave unset for a university deployment. |

On a Node server, give the service account write access to a persistent `uploads/` directory in the app's working directory. Run one app instance when using local uploads. On Vercel, connect a private Vercel Blob store with `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID`.

Create the first administrator with the university's email address from a private operator terminal. Copy the temporary password into your institution's approved password manager. The command creates an account only when the database has no users. Use this command for a new university database and reserve the fictional seed for the demo.

```sh
npm run db:bootstrap-admin -- --name "University Admin" --email admin@university.example
npm run build
npm run start -- --hostname 127.0.0.1
```

Point your HTTPS reverse proxy at the Node process. On a managed host, use `npm run build` as the build command and the host's Next.js runtime. Run the migration and bootstrap commands from an operator terminal connected to that deployment's database.

## 4. Apply your university branding

1. Sign in with the temporary administrator password and choose a new password.
2. Open **Settings → Academy branding**. Enter the university or programme name, choose the primary and accent colours, and upload a static PNG, JPEG or WebP logo up to 2 MB.
3. Select **Save branding**. Check the result on the sign-in page and in the app navigation. **Restore ClassLane defaults** clears those customisations.
4. Set the university's time zone in **Settings** before scheduling sessions.

Branding settings are stored in PostgreSQL and carry over when you deploy a new version against the same database. To change the default theme or wordmark in your fork, start with [`src/app/globals.css`](../src/app/globals.css) and [`src/components/brand/logo.tsx`](../src/components/brand/logo.tsx).

Run the [pilot walkthrough and recovery checks](pilot-operator.md) with fictional accounts on an isolated staging instance before adding university records.
