import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function git(cwd, env) {
  return (...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" }).trim();
}

function fetchHistory(cwd, env, sha, token) {
  const url = process.env.ANDROID_HISTORY_URL;
  const auth = {};
  if (token) {
    if (url !== `https://github.com/${process.env.GITHUB_REPOSITORY}.git` ||
        !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\.git$/.test(url)) {
      throw new Error("Expected a GitHub repository URL");
    }
    const basic = Buffer.from(`x-access-token:${token}`).toString("base64");
    auth.GIT_CONFIG_COUNT = "1";
    auth.GIT_CONFIG_KEY_0 = `http.${url}.extraheader`;
    auth.GIT_CONFIG_VALUE_0 = `Authorization: Basic ${basic}`;
  }
  git(cwd, { ...env, ...auth })("-c", "http.followRedirects=false", "fetch",
    "--quiet", "--no-tags", "--update-shallow", "--filter=blob:none", "--", url,
    `${sha}:refs/heads/plan`, "refs/tags/v-android-*:refs/tags/v-android-*");
}

export function readHistory(paths) {
  const token = process.env.ANDROID_HISTORY_TOKEN;
  delete process.env.ANDROID_HISTORY_TOKEN;
  const caller = git(process.cwd(), process.env);
  if (caller("rev-parse", "--is-shallow-repository") === "false") return readChanges(caller, paths);

  const sha = caller("rev-parse", "--verify", "HEAD^{commit}");
  const cwd = mkdtempSync(join(tmpdir(), "android-history-"));
  const env = {
    PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null", GIT_TERMINAL_PROMPT: "0", GIT_NO_LAZY_FETCH: "1",
  };
  const isolated = git(cwd, env);
  try {
    const format = caller("rev-parse", "--show-object-format");
    isolated("init", "--bare", "-b", "plan", `--object-format=${format}`);
    fetchHistory(cwd, env, sha, token);
    if (isolated("rev-parse", "--is-shallow-repository") !== "false" ||
        isolated("rev-parse", "HEAD") !== sha) throw new Error("Incomplete history");
    return readChanges(isolated, paths);
  } catch {
    throw new Error(`Cannot retrieve complete Android history and tags for ${sha}. Check contents: read and repository access.`);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function readChanges(git, paths) {
  const tags = git("tag", "--merged", "HEAD", "--sort=-version:refname", "--list", "v-android-*")
    .split("\n").filter(tag => /^v-android-\d+\.\d+\.\d+$/.test(tag));
  const range = tags.length ? tags[0] + "..HEAD" : "HEAD";
  const messages = git("log", "--first-parent", "--format=%B", "-z", range, "--",
    ...paths).split("\0").filter(Boolean);
  return { tags, messages };
}
