import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const apps = [
  {
    paths: [
      "app/src/main/", "app/src/release/", "app/build.gradle.kts", "app/*.pro", "gradle/",
      "gradle.properties", "gradlew", "build.gradle.kts", "settings.gradle.kts",
    ],
    initial: "app/build.gradle.kts",
    ignored: "app/src/test/Test.kt",
    maintenance: "app/rules.pro",
    feature: "app/src/main/AndroidManifest.xml",
  },
  {
    paths: ["android/", "server/internal/bsc/"],
    initial: "android/build.gradle.kts",
    ignored: "server/internal/api/server.go",
    maintenance: "android/build.gradle.kts",
    feature: "server/internal/bsc/decoder.cc",
  },
];

for (const app of apps) {
  test(app.initial, t => exerciseHistory(t, app));
}

function exerciseHistory(t, app) {
  const cwd = mkdtempSync(join(tmpdir(), "android-version-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd });
  git("init", "-q");
  git("config", "user.name", "CI");
  git("config", "user.email", "ci@example.com");
  const commit = (path, subject) => {
    mkdirSync(join(cwd, path, ".."), { recursive: true });
    writeFileSync(join(cwd, path), subject);
    git("add", path);
    git("commit", "-qm", subject);
  };
  const plan = (paths = app.paths.join("\r\n"), repo = cwd) => {
    const output = join(cwd, "output");
    writeFileSync(output, "");
    execFileSync(process.execPath, [fileURLToPath(new URL("./android.mjs", import.meta.url))],
      { cwd: repo, stdio: "pipe", env: { ...process.env, WATCHED_PATHS: paths, GITHUB_OUTPUT: output } });
    return readFileSync(output, "utf8");
  };
  commit(app.initial, "feat: initial app");
  assert.throws(() => plan(" \n "), /at least one watched path/);
  assert.equal(plan(), "version=1.0.1\ncode=2\n");
  git("tag", "v-android-1.0.1");
  commit(app.ignored, "feat!: replace unrelated code");
  git("tag", "v9.0.0");
  git("tag", "v-android-9.0.0-beta");
  assert.equal(plan(), "");
  commit(app.maintenance, "chore(deps): upgrade SDK");
  commit("README.md", "docs!: rewrite README");
  assert.equal(plan(), "version=1.0.2\ncode=3\n");
  commit(app.feature, "feat: add reminders");
  assert.equal(plan(), "version=1.1.0\ncode=3\n");
  git("tag", "v-android-1.1.0");
  git("switch", "-qc", "side");
  commit(app.initial, "feat!: unrelated branch");
  git("tag", "v-android-8.0.0");
  git("switch", "-q", "-");
  commit(app.initial, "feat(android)!: change storage");
  assert.equal(plan(), "version=2.0.0\ncode=4\n");
  git("clone", "-q", "--depth=1", "file://" + cwd, "shallow");
  assert.throws(() => plan("android/", join(cwd, "shallow")), /fetch-depth/);
}
