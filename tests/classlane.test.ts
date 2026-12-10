import assert from "node:assert/strict";
import test from "node:test";
import { campusInstant, campusWallTime, campusWallTimestamp, validCampusTimeZone, WEEK_MS } from "../src/lib/campus-time";
import { readStudentCsv } from "../src/lib/student-csv";

test("academy time conversion preserves Malaysian local lesson times", () => {
  const wall = campusWallTimestamp("2026-12-11T16:30");
  assert.ok(wall);
  const lesson = campusInstant(wall, "Asia/Kuala_Lumpur");
  assert.equal(lesson?.toISOString(), "2026-12-11T08:30:00.000Z");
  assert.equal(campusWallTime(lesson!, "Asia/Kuala_Lumpur"), "2026-12-11T16:30");
  assert.equal(validCampusTimeZone("Asia/Kuala_Lumpur"), true);
  assert.equal(validCampusTimeZone("Yesterday/Noon"), false);
  assert.equal(campusWallTimestamp("2026-02-30T16:30"), null);
});

test("weekly recurrence keeps local time through a daylight-saving change", () => {
  const wall = campusWallTimestamp("2026-03-05T17:30")!;
  assert.equal(campusInstant(wall, "America/New_York")?.toISOString(), "2026-03-05T22:30:00.000Z");
  assert.equal(campusInstant(wall + WEEK_MS, "America/New_York")?.toISOString(), "2026-03-12T21:30:00.000Z");
  assert.equal(campusInstant(campusWallTimestamp("2026-03-08T02:30")!, "America/New_York"), null);
  assert.equal(campusInstant(campusWallTimestamp("2026-11-01T01:30")!, "America/New_York"), null);
});

test("CSV honours BOM, comma quoting and escaped quotes and flags invalid rows", () => {
  const rows = readStudentCsv('\uFEFFname,email,fee_amount\r\n"Vale, ""Tutor""",person@maple.test,30\r\nSame,PERSON@maple.test,0\r\nWrong,bad,0\r\n');
  assert.equal(rows[0].student?.name, 'Vale, "Tutor"');
  assert.equal(rows[0].student?.feeAmount, 30);
  assert.match(rows[1].error ?? "", /Duplicate/);
  assert.match(rows[2].error ?? "", /valid email/);
  assert.throws(() => readStudentCsv('name,email\n"unclosed,person@maple.test'), /left open/);
});
