// PostToolUse hook for Write and Edit: when the file is an email under
// campaigns/, run `mailroom check` on it. Exit 2 shows Claude the problems.
import { spawnSync } from "node:child_process";

let raw = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) raw += chunk;

let path;
try {
  path = String(JSON.parse(raw).tool_input?.file_path ?? "");
} catch {
  console.error("Email check: could not read the tool call, so the file was not checked.");
  process.exit(2);
}

// This line decides that a file is an email: campaigns/**/emails/*.md
const isEmail = /(^|\/)campaigns\/(.+\/)?emails\/[^/]+\.md$/i.test(path.replaceAll("\\", "/"));
if (!isEmail) process.exit(0);

const result = spawnSync("mailroom", ["check", path], { encoding: "utf8" });
if (result.status !== 0) {
  const found = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  console.error(
    `Mailroom found problems in ${path}:\n${found || "mailroom check could not run."}\n` +
      "Fix them, or ask me before keeping the email as it is."
  );
  process.exit(2);
}
process.exit(0);
