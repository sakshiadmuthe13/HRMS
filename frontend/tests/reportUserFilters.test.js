import assert from "node:assert/strict";
import test from "node:test";
import {
  matchesReportCategory,
  reportRoleLabel,
  reportTypeForUser,
} from "../src/utils/reportUserFilters.js";

test("Team Lead category includes current and legacy Team Leads", () => {
  const users = [
    { role: "team_lead", position: "Frontend Developer" },
    { role: "leader", position: "Team Lead" },
    { role: "employee", position: "Team Lead" },
    { role: "tech_lead", position: "Backend Developer" },
  ];

  assert.deepEqual(users.filter((user) => matchesReportCategory(user, "team-lead")), users.slice(0, 3));
  assert.equal(reportRoleLabel(users[1]), "Team Lead");
});

test("Tech Lead category includes current role and legacy Tech Lead designation", () => {
  const users = [
    { role: "tech_lead", position: "Backend Developer" },
    { role: "leader", position: "Tech Lead" },
    { role: "team_lead", position: "Frontend Developer" },
  ];

  assert.deepEqual(users.filter((user) => matchesReportCategory(user, "tech-lead")), users.slice(0, 2));
  assert.equal(reportRoleLabel(users[1]), "Tech Lead");
  assert.equal(reportTypeForUser(users[0]), "tech-lead");
});

test("BA category includes BA and Business Analyst position spellings", () => {
  const users = [
    { role: "employee", position: "BA" },
    { role: "employee", position: " business analyst " },
    { role: "team_lead", position: "BA" },
  ];

  assert.deepEqual(users.filter((user) => matchesReportCategory(user, "ba")), users.slice(0, 2));
  assert.equal(reportTypeForUser(users[1]), "ba");
});
