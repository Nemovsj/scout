#!/usr/bin/env node
/**
 * Auto-commit watcher.
 *
 * Checks `git status` every 2 seconds. When tracked or new files change and
 * stay quiet for a few seconds, stages everything and commits it as
 * "Auto-commit: <date time>". The post-commit hook (scripts/git-hooks) pushes
 * the commit to origin.
 *
 * Ignored files (.next, node_modules, data/*.db, test output, .env.local)
 * are never committed. Nothing is committed while a merge, rebase or another
 * git command holds the index lock.
 *
 * Started at login by the macOS LaunchAgent com.scout.autocommit.
 * Log: .git/autocommit.log
 *
 * Stop it:  launchctl bootout gui/$(id -u)/com.scout.autocommit
 * Start it:  launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.scout.autocommit.plist
 */
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  openSync,
  closeSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GIT_DIR = path.join(ROOT, ".git");
const LOG = path.join(GIT_DIR, "autocommit.log");
const PID_FILE = path.join(GIT_DIR, "autocommit.pid");
const POLL_MS = 2000;
const QUIET_MS = 4000;
const MAX_LOG_BYTES = 512 * 1024;

function stamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function log(message) {
  try {
    if (existsSync(LOG) && statSync(LOG).size > MAX_LOG_BYTES) {
      const tail = readFileSync(LOG, "utf8").slice(-64 * 1024);
      writeFileSync(LOG, tail);
    }
    appendFileSync(LOG, `[${stamp()}] ${message}\n`);
  } catch {
    // Logging must never stop the watcher.
  }
}

function git(args) {
  return execFileSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

function gitBusy() {
  const blockers = [
    "index.lock",
    "MERGE_HEAD",
    "CHERRY_PICK_HEAD",
    "REVERT_HEAD",
    "BISECT_LOG",
    "rebase-merge",
    "rebase-apply",
  ];
  if (blockers.some((name) => existsSync(path.join(GIT_DIR, name)))) return true;
  try {
    return git(["ls-files", "-u"]).trim().length > 0;
  } catch {
    return true;
  }
}

function acquirePidFile() {
  if (existsSync(PID_FILE)) {
    const old = Number.parseInt(readFileSync(PID_FILE, "utf8"), 10);
    if (Number.isInteger(old) && old > 0 && old !== process.pid) {
      try {
        process.kill(old, 0);
        return false; // Another watcher is already running.
      } catch {
        // Stale pid file: take over.
      }
    }
  }
  writeFileSync(PID_FILE, String(process.pid));
  return true;
}

function releasePidFile() {
  try {
    if (existsSync(PID_FILE) && readFileSync(PID_FILE, "utf8").trim() === String(process.pid)) {
      unlinkSync(PID_FILE);
    }
  } catch {
    // Ignore cleanup errors on exit.
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function commitIfChanged(quietSince) {
  let changed;
  try {
    changed = git(["status", "--porcelain"]);
  } catch {
    return false;
  }
  if (!changed.trim()) return false;
  const quietFor = Date.now() - quietSince;
  if (quietFor < QUIET_MS) return false;
  if (gitBusy()) return false;

  try {
    git(["add", "-A"]);
    let staged = true;
    try {
      git(["diff", "--cached", "--quiet"]);
      staged = false;
    } catch {
      staged = true;
    }
    if (!staged) return true;
    const files = git(["diff", "--cached", "--name-only"]).trim().split("\n").filter(Boolean);
    const message = `Auto-commit: ${stamp()}`;
    git(["commit", "-q", "-m", message]);
    const summary = files.length > 6 ? `${files.slice(0, 6).join(", ")} +${files.length - 6} more` : files.join(", ");
    log(`committed ${git(["rev-parse", "--short", "HEAD"]).trim()} (${files.length} file${files.length === 1 ? "" : "s"}: ${summary})`);
    return true;
  } catch (error) {
    const text = String(error?.stderr || error?.message || error).trim().split("\n")[0];
    log(`commit failed: ${text}`);
    return false;
  }
}

async function main() {
  if (!existsSync(GIT_DIR)) {
    console.error("No .git folder in", ROOT);
    process.exit(1);
  }
  if (!acquirePidFile()) {
    console.log("autocommit already running");
    return;
  }

  const stop = () => {
    releasePidFile();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  process.on("SIGHUP", stop);
  process.on("exit", releasePidFile);

  // Keep the watcher's own stdout/stderr out of the LaunchAgent log.
  try {
    const fd = openSync(path.join(GIT_DIR, "autocommit-launchd.log"), "a");
    closeSync(fd);
  } catch {
    // Not important.
  }

  log(`watcher started (pid ${process.pid})`);

  let lastStatus = "";
  let changedAt = 0;

  for (;;) {
    let status = "";
    try {
      status = git(["status", "--porcelain"]);
    } catch {
      status = "";
    }

    if (status !== lastStatus) {
      lastStatus = status;
      changedAt = Date.now();
    } else if (status.trim() && Date.now() - changedAt >= QUIET_MS) {
      const committed = await commitIfChanged(changedAt);
      // Re-read status after the attempt so the next tick starts fresh.
      lastStatus = "";
      changedAt = committed ? 0 : Date.now();
    }

    await sleep(POLL_MS);
  }
}

main().catch((error) => {
  log(`watcher crashed: ${error?.message || error}`);
  releasePidFile();
  process.exit(1);
});
