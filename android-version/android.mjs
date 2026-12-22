import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { analyzeCommits } from "@semantic-release/commit-analyzer";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const paths = (process.env.WATCHED_PATHS ?? "").split("\n")
  .map(path => path.trim()).filter(Boolean).map(path => ":(top)" + path);
if (!paths.length) throw new Error("Provide at least one watched path");
if (git("rev-parse", "--is-shallow-repository") === "true") {
  throw new Error("Check out full history and tags with fetch-depth: 0");
}

const tags = git("tag", "--merged", "HEAD", "--sort=-version:refname", "--list", "v-android-*")
  .split("\n").filter(tag => /^v-android-\d+\.\d+\.\d+$/.test(tag));
const range = tags.length ? tags[0] + "..HEAD" : "HEAD";
const messages = git("log", "--first-parent", "--format=%B", "-z", range, "--",
  ...paths).split("\0").filter(Boolean);

if (messages.length) {
  let version = "1.0.1";
  if (tags.length) {
    const bump = await analyzeCommits({ preset: "conventionalcommits" }, {
      cwd: import.meta.dirname, logger: { log() {} }, commits: messages.map(message => ({ message })),
    });
    const [major, minor, patch] = tags[0].slice("v-android-".length).split(".").map(Number);
    if (bump === "major") version = `${major + 1}.0.0`;
    else if (bump === "minor") version = `${major}.${minor + 1}.0`;
    else version = `${major}.${minor}.${patch + 1}`;
  }
  appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\ncode=${tags.length + 2}\n`);
}
