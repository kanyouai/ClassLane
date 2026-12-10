import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { chromium } from "playwright-core";

const dbUrl = new URL(process.env.DATABASE_URL ?? "about:blank");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(dbUrl.hostname));
assert.equal(dbUrl.pathname, "/spark_campus_pilot", "Use the isolated demo database.");
assert.ok(process.env.AUTH_SECRET, "Set an isolated AUTH_SECRET.");
process.env.DATABASE_URL_UNPOOLED = process.env.DATABASE_URL;
process.env.BLOB_READ_WRITE_TOKEN = "";
process.env.BLOB_STORE_ID = "";
process.env.NEXT_PUBLIC_AI_ENABLED = "false";
const project = process.cwd();
const scratch = await mkdtemp(path.join(tmpdir(), "spark-campus-browser-"));
process.chdir(scratch);
let handle;
const server = createServer((req, res) => handle(req, res));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const baseURL = `http://127.0.0.1:${port}`;
process.env.AUTH_URL = baseURL;
const { default: next } = await import("next");
const app = next({ dev: false, dir: project, hostname: "127.0.0.1", port, quiet: true, httpServer: server });
const db = new PrismaClient();
let browser;
const suffix = String(Date.now());
const demoPassword = "CampusDemo-Only-2026!";
const newPassword = "Fictional-Account-2026!";
const pageErrors = [];

async function page(mobile = false) {
  const context = await browser.newContext({ baseURL, ...(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1, hasTouch: true } : {}) });
  const tab = await context.newPage();
  tab.on("pageerror", (error) => pageErrors.push(error.message));
  return tab;
}

async function go(tab, url, waitUntil = "networkidle") {
  const response = await tab.goto(url, { waitUntil });
  assert.equal(response.status(), 200, url);
}

async function ready(tab, control) {
  await control.waitFor();
  const element = await control.elementHandle();
  await tab.waitForFunction((node) => Object.keys(node).some((key) => key.startsWith("__reactFiber$")), element);
  await element.dispose();
}

async function login(tab, email, password, destination) {
  await go(tab, "/login");
  await tab.getByLabel("Email", { exact: true }).fill(email);
  await tab.getByLabel("Password", { exact: true }).fill(password);
  await tab.getByRole("button", { name: "Sign in" }).click();
  await tab.waitForURL("**" + destination);
}

async function invite(admin, route, button, name, email, subject) {
  await go(admin, route);
  const submit = admin.getByRole("button", { name: button, exact: true });
  await ready(admin, submit);
  await admin.getByLabel("Full name", { exact: true }).fill(name);
  await admin.getByLabel("Email", { exact: true }).fill(email);
  if (subject) await admin.getByRole("checkbox", { name: subject, exact: true }).check();
  const posted = admin.waitForResponse((response) => response.request().method() === "POST");
  await submit.click();
  const response = await posted;
  const success = admin.getByText(/Temporary password:/);
  try {
    await success.waitFor({ timeout: 12_000 });
  } catch (error) {
    const body = await response.text().catch(() => "");
    console.error("Invitation response status", response.status(),
      "client action", Boolean(response.request().headers()["next-action"]),
      "contains temporary-password feedback", body.includes("Temporary password:"));
    throw error;
  }
  return (await success.textContent()).match(/Temporary password: (\w+)/)[1];
}

async function activate(tab, email, temporary, destination) {
  await login(tab, email, temporary, "/change-password");
  await tab.getByLabel("Current password", { exact: true }).fill(temporary);
  await tab.getByLabel("New password", { exact: true }).fill(newPassword);
  await tab.getByLabel("Confirm new password", { exact: true }).fill(newPassword);
  await tab.getByRole("button", { name: "Update password" }).click();
  await tab.waitForURL("**" + destination);
}

async function asActor(id, action) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('spark.actor_id', ${String(id)}, true)`;
    return action(tx);
  });
}

async function createClass(admin, name, tutorId, subject = "Mathematics") {
  await go(admin, "/classes");
  await admin.getByLabel("Class name").fill(name);
  await admin.getByLabel("Subject", { exact: true }).fill(subject);
  await admin.getByLabel("Tutor", { exact: true }).selectOption(String(tutorId));
  await admin.getByRole("button", { name: "Create class" }).click();
  await admin.getByText("Class created.", { exact: true }).waitFor();
  return db.class.findFirstOrThrow({ where: { name } });
}

async function enroll(admin, classId, studentId) {
  await go(admin, "/classes/" + classId);
  await admin.getByLabel("Student", { exact: true }).selectOption(String(studentId));
  await admin.getByRole("button", { name: /^Enroll/ }).click();
  await admin.getByText("Student enrolled.", { exact: true }).waitFor();
}

function localTime(date, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZone,
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

async function settingsZone(admin, zone) {
  await go(admin, "/settings");
  await admin.getByLabel("Academy time zone").fill(zone);
  await admin.getByRole("button", { name: "Save time zone" }).click();
  await admin.getByText("Academy time zone saved.", { exact: true }).waitFor();
}

async function schedule(admin, classId, title, offset, { zone = "UTC", weeks = 1, message } = {}) {
  await go(admin, "/classes/" + classId + "?tab=sessions");
  const starts = offset instanceof Date ? offset : new Date(Date.now() + offset * 60_000);
  const ends = new Date(starts.getTime() + 30 * 60_000);
  const form = admin.getByRole("heading", { name: "Schedule a session" }).locator("xpath=following-sibling::form");
  await form.getByLabel("Session title").fill(title);
  await form.getByLabel("Starts at (local time)").fill(localTime(starts, zone));
  await form.getByLabel("Ends at (local time)").fill(localTime(ends, zone));
  await form.getByLabel("Location").fill("Fictional studio");
  await form.getByLabel("Number of weekly lessons").fill(String(weeks));
  await admin.getByRole("button", { name: "Schedule session" }).click();
  await admin.getByText(message ?? (weeks === 1 ? "Session scheduled." : `${weeks} weekly sessions scheduled.`)).waitFor();
}

async function saveDraft(tutor, classId, student, title, score) {
  await go(tutor, "/tutor/classes/" + classId + "?tab=marks");
  const form = tutor.getByRole("heading", { name: "New assessment result" }).locator("xpath=following-sibling::form");
  await form.getByLabel("Student", { exact: true }).selectOption(String(student.id));
  await form.getByLabel("Assessment title").fill(title);
  await form.getByLabel("Score", { exact: true }).fill(String(score));
  await form.getByRole("button", { name: "Save draft" }).click();
  await tutor.getByRole("row").filter({ hasText: title }).getByText("Draft", { exact: true }).waitFor();
}

async function share(tutor, classId, type, title, payload) {
  await go(tutor, "/tutor/classes/" + classId + "?tab=" + (type === "FILE" ? "files" : "recordings"));
  await tutor.getByLabel("Title", { exact: true }).fill(title);
  await tutor.getByLabel(type === "FILE" ? "File" : "Recording file", { exact: true }).setInputFiles(payload);
  await tutor.getByRole("button", { name: /^Upload$/ }).click();
  const anchor = tutor.getByRole("link", { name: title, exact: true });
  await anchor.waitFor();
  return anchor.getAttribute("href");
}

function silentRecording() {
  const samples = 800;
  const data = Buffer.alloc(44 + samples * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(8000, 24);
  data.writeUInt32LE(16000, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples * 2, 40);
  return data;
}

try {
  await app.prepare();
  handle = app.getRequestHandler();
  browser = await chromium.launch(process.argv[2] ? { executablePath: process.argv[2] } : { channel: "chrome" });
  const admin = await page();
  const tutor = await page();
  const student = await page(true);
  const otherStudent = await page();
  const guardian = await page();
  const otherTutor = await page();
  const newStudent = await page();
  const guest = await page(true);
  await go(guest, "/");
  assert.match(await guest.title(), /ClassLane by KanyouAI/);
  const logo = guest.locator('img[src="/brand/classlane-mark.png"]');
  assert.ok(await logo.evaluate((image) => image.complete && image.naturalWidth > 0));
  for (const rel of ["icon", "apple-touch-icon"]) {
    const href = await guest.locator(`link[rel="${rel}"]`).getAttribute("href");
    const response = await guest.request.get(href);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["content-type"], /^image\/png/);
  }
  await guest.getByRole("link", { name: "Sign in", exact: true }).click();
  await guest.waitForURL("**/login");
  await guest.getByRole("heading", { name: "Sign in", exact: true }).waitFor();
  await go(guest, "/dashboard");
  assert.equal(new URL(guest.url()).pathname, "/login");
  assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  console.log("PASS mobile homepage, sign-in, brand assets and unauthenticated dashboard redirect");

  const adminUser = await db.user.findUniqueOrThrow({ where: { email: "maya.admin@maple.test" } });
  const ari = await db.student.findUniqueOrThrow({ where: { studentCode: "MAPLE-001" } });
  const nia = await db.student.findUniqueOrThrow({ where: { studentCode: "MAPLE-002" } });
  await login(admin, adminUser.email, demoPassword, "/dashboard");
  await admin.getByText("ClassLane", { exact: false }).first().waitFor();
  await settingsZone(admin, "UTC");

  await admin.getByLabel("Academy name").fill("Maple Learning Studio");
  await admin.getByLabel("Primary colour").fill("#174795");
  await admin.getByLabel("Accent colour").fill("#f1c86b");
  const logoInput = admin.getByLabel("Academy logo");
  await logoInput.setInputFiles({ name: "invalid.png", mimeType: "image/png", buffer: Buffer.from("invalid image") });
  await admin.getByRole("button", { name: "Save branding", exact: true }).click();
  await admin.getByText("This image couldn't be opened.", { exact: false }).waitFor();
  assert.equal(await admin.getByLabel("Academy name").inputValue(), "Maple Learning Studio");
  assert.equal(await admin.getByLabel("Primary colour").inputValue(), "#174795");
  assert.equal(await admin.getByLabel("Accent colour").inputValue(), "#f1c86b");
  await logoInput.setInputFiles(path.join(project, "public/brand/classlane-mark.png"));
  await admin.getByRole("button", { name: "Save branding", exact: true }).click();
  await admin.getByText("Academy branding saved.", { exact: true }).waitFor();
  await go(guest, "/login");
  await guest.getByText("Maple Learning Studio", { exact: true }).waitFor();
  assert.match(await guest.title(), /Maple Learning Studio/);
  const customLogo = guest.locator('img[src^="/brand/academy-logo?v="]');
  const customLogoUrl = await customLogo.getAttribute("src");
  const customLogoResponse = await guest.request.get(customLogoUrl);
  assert.equal(customLogoResponse.status(), 200);
  assert.equal(customLogoResponse.headers()["content-type"], "image/png");
  assert.equal(await guest.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim()), "#174795");
  await guest.emulateMedia({ colorScheme: "dark" });
  assert.notEqual(await guest.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim()), "#174795");
  await admin.reload({ waitUntil: "networkidle" });
  assert.equal(await admin.getByLabel("Academy name").inputValue(), "Maple Learning Studio");
  await admin.getByRole("button", { name: "Restore ClassLane defaults", exact: true }).click();
  await admin.getByText("ClassLane branding restored.", { exact: true }).waitFor();
  await go(guest, "/");
  await guest.locator('img[src="/brand/classlane-mark.png"]').waitFor();
  assert.equal((await guest.request.get(customLogoUrl)).status(), 404);
  console.log("PASS academy branding validates uploads, persists across requests, adapts to dark mode and restores defaults");

  const tutorEmail = "lead-" + suffix + "@maple.test";
  const tutorPassword = await invite(admin, "/tutors", "Invite tutor", "Lead Tutor " + suffix, tutorEmail);
  await activate(tutor, tutorEmail, tutorPassword, "/tutor/dashboard");
  await go(tutor, "/settings");
  await tutor.waitForURL("**/tutor/dashboard");
  assert.equal(await tutor.getByLabel("Academy name").count(), 0);
  const tutorUser = await db.user.findUniqueOrThrow({ where: { email: tutorEmail }, include: { tutorProfile: true } });
  await login(student, "ari.student@maple.test", demoPassword, "/student/dashboard");
  await student.getByRole("heading", { name: "Today", exact: true }).waitFor();
  const menu = student.getByRole("button", { name: "Open menu" });
  await ready(student, menu);
  await menu.click();
  for (const tab of [admin, tutor, student]) {
    const nav = tab.getByRole("navigation", { name: "Main navigation" });
    await nav.waitFor();
    assert.equal(await nav.getByRole("link", { name: /\b(AI|Tickets|Rankings|Payments)\b/ }).count(), 0);
  }
  await student.getByRole("button", { name: "Close menu" }).click();
  const originalSession = await asActor(ari.userId, (tx) => tx.classSession.findFirst({
    where: { title: "Introduction to linear equations", endsAt: { gt: new Date() } },
  }));
  if (originalSession) await student.getByRole("link", { name: originalSession.title }).waitFor();
  await login(otherStudent, "nia.student@maple.test", demoPassword, "/student/dashboard");

  const guardianName = "Fictional Guardian " + suffix;
  const guardianEmail = "guardian-" + suffix + "@maple.test";
  const guardianPassword = await invite(admin, "/parents", "Invite guardian", guardianName, guardianEmail);
  await activate(guardian, guardianEmail, guardianPassword, "/parent/progress");
  await guardian.getByText("No children linked").waitFor();
  await go(guardian, "/parent/payments");
  await guardian.waitForURL("**/parent/progress");
  await go(admin, "/parents");
  await ready(admin, admin.getByLabel("Student to link to " + guardianName));
  await admin.getByLabel("Student to link to " + guardianName).selectOption(String(ari.id));
  const guardianCard = admin.getByRole("region", { name: guardianName });
  const linkResponse = admin.waitForResponse((response) => response.request().method() === "POST" && response.ok());
  await guardianCard.getByRole("button", { name: "Link student" }).click();
  await linkResponse;
  await admin.reload();
  await guardianCard.getByRole("button", { name: "Unlink Ari Finch" }).waitFor();
  const guardianUser = await db.user.findUniqueOrThrow({ where: { email: guardianEmail } });

  const otherTutorEmail = "tutor-" + suffix + "@maple.test";
  const otherTutorPassword = await invite(admin, "/tutors", "Invite tutor", "Fictional Tutor " + suffix, otherTutorEmail);
  await activate(otherTutor, otherTutorEmail, otherTutorPassword, "/tutor/dashboard");
  const otherTutorUser = await db.user.findUniqueOrThrow({ where: { email: otherTutorEmail }, include: { tutorProfile: true } });

  const studentEmail = "student-" + suffix + "@maple.test";
  const temp = await invite(admin, "/students/new", "Create student", "Fictional Student " + suffix, studentEmail);
  await activate(newStudent, studentEmail, temp, "/student/dashboard");

  const cls = await createClass(admin, "Fictional Algebra " + suffix, tutorUser.tutorProfile.id);
  const unrelated = await createClass(admin, "Fictional Geometry " + suffix, otherTutorUser.tutorProfile.id, "Geometry " + suffix);
  await enroll(admin, cls.id, ari.id);
  await enroll(admin, cls.id, nia.id);
  await enroll(admin, unrelated.id, nia.id);
  await schedule(admin, cls.id, "Attendance practice " + suffix, -50);
  await schedule(admin, cls.id, "Incomplete attendance " + suffix, -110);
  await schedule(admin, cls.id, "Next algebra session " + suffix, 90);
  await schedule(admin, unrelated.id, "Unrelated session " + suffix, 100);
  await go(student, "/student/dashboard");
  await student.getByRole("link", { name: "Next algebra session " + suffix }).waitFor();
  assert.equal(await student.getByText("Unrelated session " + suffix).count(), 0);
  console.log("PASS admin invited all learner/staff roles, assigned a tutor, enrolled students, scheduled sessions, and linked a guardian");

  // The synthetic attendance lessons were scheduled retrospectively for the test.
  await db.enrollment.updateMany({
    where: { classId: cls.id },
    data: { enrolledAt: new Date(Date.now() - 3 * 60 * 60_000) },
  });

  await go(tutor, "/tutor/classes/" + cls.id + "?tab=sessions");
  const sessionPanel = tutor.locator("details").filter({ hasText: "Attendance practice " + suffix });
  await sessionPanel.locator(":scope > summary").click();
  await sessionPanel.getByLabel("Ari Finch").selectOption("PRESENT");
  await sessionPanel.getByLabel("Nia Hart").selectOption("ABSENT");
  await sessionPanel.getByRole("button", { name: "Save attendance" }).click();
  await sessionPanel.getByText("Attendance saved.", { exact: true }).waitFor();
  await tutor.reload();
  await sessionPanel.locator(":scope > summary").click();
  assert.equal(await sessionPanel.getByLabel("Ari Finch").inputValue(), "PRESENT");
  assert.equal(await sessionPanel.getByLabel("Nia Hart").inputValue(), "ABSENT");
  await go(otherTutor, "/tutor/classes/" + cls.id + "?tab=sessions");
  await otherTutor.getByText("You don't have access to this class", { exact: true }).waitFor();
  await go(guardian, "/parent/progress/" + ari.id);
  const guardianAttendance = guardian.getByRole("row").filter({ hasText: "Attendance practice " + suffix });
  await guardianAttendance.getByText("present", { exact: true }).waitFor();
  assert.equal(await guardian.getByText("absent", { exact: true }).count(), 0);
  await go(otherStudent, "/student/dashboard");
  await otherStudent.getByRole("row").filter({ hasText: "Attendance practice " + suffix }).getByText("absent", { exact: true }).waitFor();
  console.log("PASS tutor attendance persisted and each learner and guardian saw only their own or linked attendance");

  await go(tutor, "/tutor/dashboard");
  await tutor.getByRole("link", { name: "Incomplete attendance " + suffix }).waitFor();
  const missed = tutor.getByRole("link", { name: "Attendance practice " + suffix }).locator("xpath=ancestor::div[2]");
  const followUpSaved = tutor.waitForResponse((response) => response.request().method() === "POST" && response.ok());
  await missed.getByRole("button", { name: "Mark followed up: Nia Hart" }).click();
  await followUpSaved;
  await go(tutor, "/tutor/dashboard");
  assert.equal(await tutor.getByRole("link", { name: "Attendance practice " + suffix }).count(), 0);
  assert.equal(await asActor(tutorUser.id, (tx) => tx.attendance.count({
    where: { classId: cls.id, studentId: nia.id, status: "ABSENT", followedUpAt: { not: null } },
  })), 1);
  await go(guardian, "/parent/progress");
  await guardian.getByRole("button", { name: "Enable reminders" }).click();
  await guardian.getByText("Reminder · within 24 hours", { exact: true }).first().waitFor();
  await go(guardian, "/parent/progress/" + ari.id + "/" + unrelated.id);
  await guardian.getByText("You don’t have access to this class", { exact: true }).waitFor();
  await settingsZone(admin, "Asia/Kuala_Lumpur");
  const zone = "Asia/Kuala_Lumpur";
  const weeklyTitle = "Weekly algebra " + suffix;
  const starts = new Date(Date.now() + 4 * 60 * 60_000);
  await schedule(admin, cls.id, weeklyTitle, starts, { zone, weeks: 8 });
  const getSeries = () => asActor(adminUser.id, (tx) => tx.classSession.findMany({
    where: { classId: cls.id, title: weeklyTitle }, orderBy: { startsAt: "asc" },
  }));
  const original = await getSeries();
  assert.equal(original.length, 8);
  assert.ok(original[0].seriesId);
  assert.ok(original.every((slot) => slot.seriesId === original[0].seriesId));
  const overlapClass = await createClass(admin, "Overlap check " + suffix, tutorUser.tutorProfile.id);
  await schedule(admin, overlapClass.id, "Conflicting lesson " + suffix, starts, { zone, message: /already has a lesson/ });
  assert.equal(await asActor(adminUser.id, (tx) => tx.classSession.count({ where: { classId: overlapClass.id } })), 0);

  async function move(slot, minutes, following) {
    await go(admin, "/classes/" + cls.id + "?tab=sessions&session=" + slot.id);
    const session = admin.locator("#session-" + slot.id);
    const edit = session.locator("details").filter({ hasText: "Reschedule lesson" });
    await edit.locator("summary").click();
    await edit.getByLabel("Starts at (local time)").fill(localTime(new Date(slot.startsAt.getTime() + minutes * 60_000), zone));
    await edit.getByLabel("Ends at (local time)").fill(localTime(new Date(slot.endsAt.getTime() + minutes * 60_000), zone));
    if (following) await edit.getByLabel("Apply change to").selectOption("following");
    await edit.getByRole("button", { name: "Save schedule change" }).click();
    await edit.getByText(following ? "7 sessions rescheduled." : "Session rescheduled.", { exact: true }).waitFor();
  }
  await move(original[0], 40, false);
  const movedOnce = await getSeries();
  assert.equal(movedOnce[0].startsAt.getTime(), original[0].startsAt.getTime() + 40 * 60_000);
  assert.deepEqual(movedOnce.slice(1).map(({ startsAt }) => startsAt), original.slice(1).map(({ startsAt }) => startsAt));
  await move(movedOnce[1], 15, true);
  const movedFollowing = await getSeries();
  assert.equal(movedFollowing[0].startsAt.getTime(), movedOnce[0].startsAt.getTime());
  movedFollowing.slice(1).forEach((slot, i) => assert.equal(slot.startsAt.getTime(), movedOnce[i + 1].startsAt.getTime() + 15 * 60_000));
  await go(admin, "/classes/" + cls.id + "?tab=sessions&session=" + movedFollowing[2].id);
  const cancelled = admin.locator("#session-" + movedFollowing[2].id);
  await cancelled.getByText("Cancel lesson", { exact: true }).click();
  await cancelled.getByRole("button", { name: "Confirm cancellation" }).click();
  await cancelled.getByText("Cancelled", { exact: true }).waitFor();
  assert.equal((await getSeries()).filter((slot) => slot.cancelledAt).length, 1);

  await go(guardian, "/parent/progress/" + ari.id + "/" + cls.id);
  await guardian.getByText("Cancelled", { exact: true }).waitFor();
  await guardian.getByRole("button", { name: "Notifications" }).click();
  await guardian.getByText("Lesson rescheduled", { exact: true }).first().waitFor();
  await guardian.getByText("Lesson cancelled", { exact: true }).waitFor();
  assert.equal(await asActor(guardianUser.id, (tx) => tx.classSession.count({ where: { classId: unrelated.id } })), 0);
  console.log("PASS eight local-time lessons, tutor conflict rejection, single and following edits, cancellation, scoped notices, reminders and actioned attendance follow-up");

  await go(admin, "/students/import");
  const csvEmail = "csv-" + suffix + "@maple.test";
  const csvBytes = Buffer.from(`name,email,fee_amount\n"Row, Preview",${csvEmail},120\nDuplicate,${csvEmail.toUpperCase()},0\nExisting,ari.student@maple.test,0\nInvalid,bad,0\n`);
  await admin.getByLabel("Student CSV").setInputFiles({ name: "maple.csv", mimeType: "text/csv", buffer: csvBytes });
  await admin.getByRole("button", { name: "Preview students" }).click();
  await admin.getByText("1 ready · 3 to skip", { exact: true }).waitFor();
  assert.equal(await db.user.count({ where: { email: csvEmail } }), 0);
  await admin.getByRole("button", { name: "Import 1 student", exact: true }).click();
  await admin.getByText("1 student accounts created.", { exact: true }).waitFor();
  assert.equal(await db.user.count({ where: { email: csvEmail, role: "STUDENT", mustChangePassword: true } }), 1);
  const importedStudent = await db.student.findFirstOrThrow({ where: { user: { email: csvEmail } } });
  assert.equal(importedStudent.feeAmount, 120);
  await go(admin, "/payments?status=OUTSTANDING", "domcontentloaded");
  const feeRow = admin.getByRole("row").filter({ hasText: importedStudent.studentCode });
  await feeRow.waitFor();
  assert.match(await feeRow.textContent(), /Row, Preview/);
  const exportLink = await admin.getByRole("link", { name: "Export CSV" }).getAttribute("href");
  const feeCsv = await admin.request.get(exportLink);
  assert.equal(feeCsv.status(), 200);
  assert.match(await feeCsv.text(), new RegExp(csvEmail));
  assert.equal((await guardian.request.get(exportLink)).status(), 403);
  console.log("PASS admin-only CSV preview, duplicate and invalid row skips, account import, outstanding fees and matching CSV export");

  await feeRow.getByRole("link", { name: "Manage" }).click();
  for (const [amount, method, status] of [[40, "CASH", "PARTIAL"], [80, "TRANSFER", "PAID"]]) {
    await admin.getByLabel("Amount", { exact: true }).fill(String(amount));
    await admin.getByLabel("Method", { exact: true }).selectOption(method);
    await admin.getByRole("button", { name: "Record payment", exact: true }).click();
    await admin.getByText("Payment recorded.", { exact: true }).waitFor();
    await go(admin, "/payments?status=" + status, "domcontentloaded");
    await feeRow.getByText(status, { exact: true }).waitFor();
    await feeRow.getByRole("link", { name: "Manage" }).click();
  }
  const feePayments = await db.payment.findMany({ where: { studentId: importedStudent.id }, orderBy: { id: "asc" } });
  assert.deepEqual(feePayments.map(({ amount, method }) => [amount, method]), [[40, "CASH"], [80, "TRANSFER"]]);
  console.log("PASS manual fee records persisted and moved an account from unpaid to partial to paid");

  const worksheet = "Fictional worksheet " + suffix;
  const worksheetBytes = Buffer.from("Solve 2x = 10.");
  const file = await share(tutor, cls.id, "FILE", worksheet, { name: "worksheet.txt", mimeType: "text/plain", buffer: worksheetBytes });
  const recording = "Fictional recording " + suffix;
  const wav = silentRecording();
  const media = await share(tutor, cls.id, "RECORDING", recording, { name: "recording.wav", mimeType: "audio/wav", buffer: wav });
  await go(student, "/student/classes/" + cls.id);
  await student.getByRole("link", { name: worksheet }).waitFor();
  assert.deepEqual(await (await student.request.get(file)).body(), worksheetBytes);
  await go(student, "/student/classes/" + cls.id + "?tab=recordings");
  await student.getByRole("link", { name: recording }).waitFor();
  const downloaded = await student.request.get(media);
  assert.equal(downloaded.status(), 200);
  assert.deepEqual(await downloaded.body(), wav);
  assert.equal((await guardian.request.get(file)).status(), 403);
  assert.equal((await newStudent.request.get(file)).status(), 403);
  console.log("PASS tutor uploaded a worksheet and audio recording; enrolled student received exact bytes and guardian/non-enrollee received 403");

  const report = "Ari assessment " + suffix;
  const privateReport = "Nia assessment " + suffix;
  await saveDraft(tutor, cls.id, ari, report, 72);
  await saveDraft(tutor, cls.id, nia, privateReport, 91);
  await go(student, "/student/marks");
  assert.equal(await student.getByText(report, { exact: true }).count(), 0);
  await go(guardian, "/parent/progress/" + ari.id + "/" + cls.id);
  assert.equal(await guardian.getByText(report, { exact: true }).count(), 0);
  assert.equal(await asActor(guardianUser.id, (tx) => tx.mark.count({ where: { classId: cls.id } })), 0);
  assert.equal(await asActor(otherTutorUser.id, (tx) => tx.mark.count({ where: { classId: cls.id } })), 0);

  const draftRow = tutor.getByRole("row").filter({ hasText: report });
  await draftRow.getByText("Edit draft", { exact: true }).click();
  await draftRow.getByLabel("Score", { exact: true }).fill("78");
  await draftRow.getByRole("button", { name: "Save draft" }).click();
  await draftRow.getByText("78/100", { exact: true }).waitFor();
  for (const title of [report, privateReport]) {
    const row = tutor.getByRole("row").filter({ hasText: title });
    await row.getByRole("button", { name: "Publish result" }).click();
    await row.getByText("Published", { exact: true }).waitFor();
  }
  await student.reload();
  await student.getByRole("row").filter({ hasText: report }).getByText("78/100", { exact: true }).waitFor();
  assert.equal(await student.getByText(privateReport, { exact: true }).count(), 0);
  await guardian.reload();
  await guardian.getByText(report, { exact: true }).waitFor();
  assert.equal(await guardian.getByText(privateReport, { exact: true }).count(), 0);
  assert.equal(await asActor(guardianUser.id, (tx) => tx.mark.count({ where: { classId: cls.id, studentId: nia.id } })), 0);
  assert.equal(await asActor(guardianUser.id, (tx) => tx.attendance.count({ where: { classId: cls.id, studentId: nia.id } })), 0);
  assert.equal(await db.mark.count({ where: { classId: cls.id } }), 0, "The database denies reads without actor context.");
  await go(guardian, "/parent/progress/" + nia.id);
  await guardian.getByText("You don’t have access to this student", { exact: true }).waitFor();
  await go(guardian, "/parent/progress/" + ari.id + "/" + unrelated.id);
  await guardian.getByText("You don’t have access to this class", { exact: true }).waitFor();
  await go(guardian, "/parent/progress/" + ari.id + "?accountId=" + adminUser.id);
  await guardian.getByText(report, { exact: true }).waitFor();
  assert.equal(await guardian.getByText(privateReport, { exact: true }).count(), 0);
  await go(otherStudent, "/parent/progress/" + ari.id);
  await otherStudent.waitForURL("**/student/dashboard");
  assert.equal(await otherStudent.getByText(report, { exact: true }).count(), 0);
  await go(student, "/student/classes/" + unrelated.id);
  await student.getByText("You're not enrolled in this class", { exact: true }).waitFor();
  await go(student, "/student/marks?studentId=" + nia.id);
  await student.getByText(report, { exact: true }).waitFor();
  assert.equal(await student.getByText(privateReport, { exact: true }).count(), 0);
  assert.equal(await student.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const returningStudent = await page();
  await login(returningStudent, "ari.student@maple.test", demoPassword, "/student/dashboard");
  await returningStudent.getByText(report, { exact: true }).waitFor();
  console.log("PASS draft hidden in browser and SQL, edit and publish persisted, ID changes denied, and student results survived a new sign-in");

  await go(admin, "/parents");
  await guardianCard.getByRole("button", { name: "Unlink Ari Finch" }).click();
  await guardianCard.getByRole("button", { name: "Unlink Ari Finch" }).waitFor({ state: "detached" });
  await go(guardian, "/parent/progress/" + ari.id);
  await guardian.getByText("You don’t have access to this student", { exact: true }).waitFor();
  assert.equal(await asActor(guardianUser.id, (tx) => tx.mark.count({ where: { classId: cls.id } })), 0);
  await go(admin, "/settings");
  await admin.getByRole("button", { name: "Suspend " + guardianName }).click();
  await admin.getByRole("button", { name: "Reactivate " + guardianName }).waitFor();
  await go(guardian, "/parent/progress");
  await guardian.waitForURL("**/login");
  await admin.getByRole("button", { name: "Reactivate " + guardianName }).click();
  await admin.getByRole("button", { name: "Suspend " + guardianName }).waitFor();
  await go(guardian, "/parent/progress");
  await guardian.waitForURL("**/login");
  await login(guardian, guardianEmail, newPassword, "/parent/progress");
  await guardian.getByText("No children linked").waitFor();
  const account = admin.getByText(guardianName, { exact: true }).locator("xpath=ancestor::li[1]");
  await account.getByText("Password reset", { exact: true }).click();
  await account.getByRole("button", { name: "Issue temporary password" }).click();
  const resetNotice = account.getByText(/Temporary password:/);
  await resetNotice.waitFor();
  const replacement = (await resetNotice.textContent()).match(/Temporary password: (\w+)/)[1];
  await go(guardian, "/parent/progress");
  await guardian.waitForURL("**/login");
  await activate(guardian, guardianEmail, replacement, "/parent/progress");
  console.log("PASS unlink and suspension revoked active access; reactivation required a new sign-in; no browser JavaScript errors");

  const assistant = await page();
  const assistantEmail = "assistant-" + suffix + "@maple.test";
  const assistantName = "Fictional Assistant " + suffix;
  const assistantPassword = await invite(admin, "/tutors?tab=assistants", "Create assistant", assistantName, assistantEmail, cls.subject);
  await activate(assistant, assistantEmail, assistantPassword, "/assistant/dashboard");
  await go(assistant, "/assistant/classes");
  await assistant.getByRole("link", { name: new RegExp(cls.name) }).waitFor();
  assert.equal(await assistant.getByText(unrelated.name, { exact: true }).count(), 0);
  await go(assistant, "/assistant/classes/" + unrelated.id);
  await assistant.getByText("You don't have access to this class", { exact: true }).waitFor();
  await go(admin, "/tutors?tab=assistants");
  await admin.getByRole("row").filter({ hasText: assistantEmail }).getByRole("link", { name: "Edit access" }).click();
  const saveAssistant = admin.getByRole("button", { name: "Save access", exact: true });
  await ready(admin, saveAssistant);
  const previousSubject = admin.getByRole("checkbox", { name: cls.subject, exact: true });
  const nextSubject = admin.getByRole("checkbox", { name: unrelated.subject, exact: true });
  await previousSubject.uncheck();
  await nextSubject.check();
  assert.equal(await previousSubject.isChecked(), false);
  assert.equal(await nextSubject.isChecked(), true);
  await saveAssistant.click();
  await admin.getByText("Assistant access updated.", { exact: true }).waitFor();
  const updatedAssistant = await db.assistant.findFirstOrThrow({ where: { user: { email: assistantEmail } } });
  assert.deepEqual(updatedAssistant.subjects, [unrelated.subject]);
  await go(assistant, "/assistant/classes/" + cls.id);
  await assistant.getByText("You don't have access to this class", { exact: true }).waitFor();
  await go(assistant, "/assistant/classes/" + unrelated.id);
  await assistant.getByRole("heading", { name: unrelated.name, exact: true }).waitFor();

  const retiredAgentEmail = "retired-support-" + suffix + "@maple.test";
  await db.user.create({
    data: { email: retiredAgentEmail, name: "Fictional Former Support Agent", role: "SUPPORT", passwordHash: adminUser.passwordHash },
  });
  await go(guest, "/login");
  await guest.getByLabel("Email", { exact: true }).fill(retiredAgentEmail);
  await guest.getByLabel("Password", { exact: true }).fill(demoPassword);
  await guest.getByRole("button", { name: "Sign in", exact: true }).click();
  await guest.getByText("Invalid email or password.", { exact: true }).waitFor();
  console.log("PASS assistant subject access and revocation; retired support account cannot sign in");

  await go(student, "/student/ai");
  await student.getByRole("heading", { name: "ClassLane AI is on its way" }).waitFor();
  assert.equal((await student.request.post("/api/ai/chat", { data: {} })).status(), 503);
  await go(student, "/student/support");
  const subject = "Fictional support request " + suffix;
  await student.getByLabel("Subject", { exact: true }).fill(subject);
  await student.getByLabel("Describe the issue").fill("This is a synthetic support request.");
  await student.getByRole("button", { name: "Open ticket", exact: true }).click();
  await student.getByRole("heading", { name: subject, exact: true }).waitFor();
  const ticket = await db.supportTicket.findFirstOrThrow({ where: { subject, createdById: ari.userId } });
  await go(admin, "/tickets/" + ticket.id);
  const reply = "The fictional support request was reviewed.";
  await admin.getByPlaceholder("Write a reply...").fill(reply);
  await admin.getByRole("button", { name: "Reply", exact: true }).click();
  await admin.getByText(reply, { exact: true }).waitFor();
  await go(student, "/student/support/" + ticket.id);
  await student.getByText(reply, { exact: true }).waitFor();
  await go(otherStudent, "/student/support/" + ticket.id);
  await otherStudent.getByText("You don't have access to this ticket", { exact: true }).waitFor();
  assert.deepEqual(pageErrors, []);
  console.log("PASS hidden support opens and replies to tickets with owner isolation; disabled AI stays offline");
} catch (error) {
  console.error(error);
  if (pageErrors.length) console.error("Browser page errors:", pageErrors);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await db.$disconnect();
  await new Promise((resolve) => server.close(resolve));
  await app.close();
  process.chdir(project);
  const resolved = path.resolve(scratch);
  if (path.dirname(resolved) === path.resolve(tmpdir()) && path.basename(resolved).startsWith("spark-campus-browser-")) {
    await rm(resolved, { recursive: true, force: true });
  }
}
