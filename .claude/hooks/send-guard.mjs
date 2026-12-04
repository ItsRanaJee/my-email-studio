// PreToolUse guard for the Resend MCP tools.
// Reads the tool call as JSON on stdin. Exit 2 blocks the call; exit 0 allows it.
// Who may receive practice mail is decided by `mailroom guard` (one tested copy
// of the rule: only @example.com and @resend.dev).
import { spawnSync } from "node:child_process";

const ALWAYS_BLOCKED = [
  "send-broadcast",
  "create-automation",
  "send-inbox-draft",
  "send-new-inbox-email",
];

function block(reason) {
  console.error(`Send guard blocked this call: ${reason}`);
  process.exit(2);
}

let raw = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) raw += chunk;

let call;
try {
  call = JSON.parse(raw);
} catch {
  block("could not read the tool call, so it was stopped to be safe.");
}

// Tool names look like mcp__resend__send-email
const tool = String(call?.tool_name ?? "").split("__").pop();

if (ALWAYS_BLOCKED.includes(tool)) {
  block(`${tool} is always blocked because it can reach whole lists of people.`);
}

const result = spawnSync("mailroom", ["guard"], { input: raw, encoding: "utf8" });
if (result.status !== 0) {
  block(result.stderr?.trim() || "mailroom guard could not run, so it was stopped to be safe.");
}

process.exit(0);
