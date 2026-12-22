import { appendFileSync } from "node:fs";
import { readHistory } from "./history.mjs";

const paths = (process.env.WATCHED_PATHS ?? "").split("\n")
  .map(path => path.trim()).filter(Boolean).map(path => ":(top)" + path);
if (!paths.length) throw new Error("Provide at least one watched path");
const { tags, messages } = readHistory(paths);

if (messages.length) {
  let version = "1.0.1";
  if (tags.length) {
    const { analyzeCommits } = await import("@semantic-release/commit-analyzer");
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
