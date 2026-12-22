import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

function check(title, expected) {
  const result = spawnSync("python3", ["conventional-pr-title/title.py"], {
    env: { ...process.env, TITLE: title }, encoding: "utf8",
  });
  assert.equal(result.status, expected, JSON.stringify(title) + result.stderr);
  if (expected) assert.match(result.stderr, /Use a Conventional Commit/);
}

test("accepts the eleven types, scopes, breaking markers and literal shell text", () => {
  for (const type of "build chore ci docs feat fix perf refactor revert style test".split(" ")) {
    check(type + ": update", 0);
  }
  check("fix!: migrate", 0);
  check("feat(app/ui)!: $(exit 1) `false` 'quoted'", 0);
  check("chore(deps): update node", 0);
});

test("rejects malformed titles", () => {
  for (const title of ["", "Feat: x", "feature: x", "fix(): x", "fix( ): x", "fix(a b): x",
    "fix(a\tb): x", "fix((a)): x", "fix!!: x", "fix:x", "fix: ", "fix:  x", "fix: x\ny"]) {
    check(title, 1);
  }
});
