/**
 * Baseline checks for the pi coding agent. Managed by the baseline: do not edit.
 *
 * Claude Code runs the same .baseline/agent_hook.py through the hooks in .claude/settings.json:
 * - session start (SessionStart): tell the user what is not set up (Git hooks, required skills);
 * - before each user prompt (UserPromptSubmit): warn when the context is large, from pi's context usage;
 * - before edit and write (PreToolUse Edit|Write): refuse files the baseline manages;
 * - after edit and write (PostToolUse Edit|Write): lint the Markdown and the AGENTS.md block;
 * - before bash (PreToolUse Bash): the shell checks of the repo's profiles (apple, ops, device, herdr);
 * - before read, grep, find and ls (PreToolUse Read|Grep|Glob): files a profile keeps from this session (ops);
 * - after bash (PostToolUse Bash): the after-edit checks for files the command changed.
 * The after-edit hooks also give the full rules of the profile that owns the file, once per session.
 * A refusal, or a check that does not run, blocks the tool call; a problem found afterwards is added to the tool result as an error.
 *
 * Pi loads project extensions only after the user trusts the project (/trust).
 */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const EDIT_TOOLS = new Set(["edit", "write"]);
const READ_TOOLS: Record<string, string> = { read: "Read", grep: "Grep", find: "Glob", ls: "Glob" }; // Claude Code's names
const TIMEOUT_MS = 60_000;

// The file that pi itself opens for a path: it drops one leading @, and reads odd spaces, ~ and file: URLs.
const piPath = (cwd: string, path: string) => {
	const plain = path.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ").replace(/^@/, "");
	if (plain.startsWith("file://")) return fileURLToPath(plain);
	return resolve(cwd, plain.replace(/^~(?=\/|$)/, () => homedir()));
};

type HookResult = { code: number; stdout: string; stderr: string };

export default function (pi: ExtensionAPI) {
	let root: string | undefined;
	let notice = "";
	let guardsReads = false; // the secrets of the ops profile
	let session = randomUUID(); // names this session to the hook, which gives each profile's rules once

	// pi.exec() gives the child no stdin; the Bash hooks read Claude Code's JSON payload there.
	const hook = (args: string[], input?: unknown, signal?: AbortSignal) =>
		new Promise<HookResult>((done) => {
			const out = { code: -1, stdout: "", stderr: "" };
			const child = spawn("python3", ["-I", resolve(root ?? ".", ".baseline/agent_hook.py"), ...args], {
				cwd: root,
				env: { ...process.env, BASELINE_SESSION: session },
				signal,
				timeout: TIMEOUT_MS,
			});
			child.stdout.setEncoding("utf8").on("data", (chunk: string) => (out.stdout += chunk));
			child.stderr.setEncoding("utf8").on("data", (chunk: string) => (out.stderr += chunk));
			child.stdin.on("error", () => undefined); // the hook may exit before it reads
			child.on("error", () => done(out));
			child.on("close", (code) => done({ ...out, code: code ?? -1 }));
			child.stdin.end(input === undefined ? "" : JSON.stringify(input));
		});

	// Only exit code 0 lets a call through: a hook that crashed or ran out of time checked nothing.
	const before = async (args: string[], input?: unknown, signal?: AbortSignal) => {
		const out = await hook(args, input, signal);
		if (out.code === 0) return undefined;
		return { block: true, reason: out.stderr.trim() || `Baseline: the ${args[0]} check did not finish.` };
	};

	const bashInput = (input: unknown, cwd: string) => {
		const command = (input as { command?: unknown } | undefined)?.command;
		return typeof command === "string" ? { tool_name: "Bash", tool_input: { command }, cwd } : undefined;
	};

	// The input of read, grep, find and ls in the form that Claude Code sends.
	const readInput = (tool: string, input: unknown, cwd: string) => {
		const { path, pattern, glob } = (input ?? {}) as { path?: unknown; pattern?: unknown; glob?: unknown };
		const place = typeof path === "string" && path ? piPath(cwd, path) : cwd;
		const tool_input = tool === "read" ? { file_path: place } : { path: place, pattern, glob };
		return { tool_name: READ_TOOLS[tool], tool_input, cwd };
	};

	const editedPath = (input: unknown, cwd: string) => {
		const path = (input as { path?: unknown } | undefined)?.path;
		return typeof path === "string" && path ? piPath(cwd, path) : undefined;
	};

	pi.on("session_start", async (_event, ctx) => {
		const top = await pi.exec("git", ["rev-parse", "--show-toplevel"], { cwd: ctx.cwd, timeout: TIMEOUT_MS });
		const dir = top.code === 0 ? top.stdout.trim() : ctx.cwd;
		// Without the hook, python3 would exit 2 and every call would look refused.
		root = existsSync(resolve(dir, ".baseline/agent_hook.py")) ? dir : undefined;
		if (!root) return;
		session = randomUUID();
		try {
			guardsReads = readFileSync(resolve(root, ".claude/settings.json"), "utf8").includes("agent_hook.py pre-read");
		} catch {
			guardsReads = false;
		}
		const out = await hook(["session-start", "--agent", "pi"]);
		notice = out.code === 0 ? out.stdout.trim() : "";
		if (notice && ctx.hasUI) ctx.ui.notify(notice, "warning");
	});

	// The summary drops the rules this session was given, so a new name brings them again.
	pi.on("session_compact", async () => {
		session = randomUUID();
	});

	// The session-start notice reaches the model once, with the first prompt; the context warning with each.
	pi.on("before_agent_start", async (event, ctx) => {
		if (!root || event.messageType !== "user") return undefined;
		const parts = notice ? [notice] : [];
		notice = "";
		const tokens = ctx.getContextUsage()?.tokens;
		if (tokens != null) {
			const out = await hook(["prompt", "--tokens", String(Math.round(tokens))], undefined, ctx.signal);
			try {
				const warning = out.code === 0 && out.stdout.trim() ? JSON.parse(out.stdout) : undefined;
				const context = warning?.hookSpecificOutput?.additionalContext;
				if (typeof context === "string" && context) parts.push(context);
				if (typeof warning?.systemMessage === "string" && ctx.hasUI) ctx.ui.notify(warning.systemMessage, "warning");
			} catch {
				// not JSON: no warning
			}
		}
		if (!parts.length) return undefined;
		return { message: { customType: "baseline", content: parts.join("\n"), display: false } };
	});

	pi.on("tool_call", async (event, ctx) => {
		if (!root) return undefined;
		if (event.toolName === "bash") {
			const input = bashInput(event.input, ctx.cwd);
			return input ? before(["pre-bash"], input, ctx.signal) : undefined;
		}
		if (READ_TOOLS[event.toolName])
			return guardsReads ? before(["pre-read"], readInput(event.toolName, event.input, ctx.cwd), ctx.signal) : undefined;
		if (!EDIT_TOOLS.has(event.toolName)) return undefined;
		const path = editedPath(event.input, ctx.cwd);
		if (!path) return undefined;
		return before(["pre-edit", path], undefined, ctx.signal);
	});

	// A failed edit changed nothing. A command that exits non-zero (pi reports it as an error) may have changed
	// files, and post-bash judges them with the command that wrote them, so it runs after every completed call.
	pi.on("tool_result", async (event, ctx) => {
		if (!root) return undefined;
		let out: HookResult;
		let what: string;
		if (event.toolName === "bash") {
			const input = bashInput(event.input, ctx.cwd);
			if (!input) return undefined;
			out = await hook(["post-bash"], input, ctx.signal);
			what = "command";
		} else if (EDIT_TOOLS.has(event.toolName) && !event.isError) {
			const path = editedPath(event.input, ctx.cwd);
			if (!path) return undefined;
			out = await hook(["post-edit", path], undefined, ctx.signal);
			what = "edit";
		} else {
			return undefined;
		}
		if (out.code === 0) {
			try {
				const rules = out.stdout.trim() ? JSON.parse(out.stdout)?.hookSpecificOutput?.additionalContext : undefined;
				if (typeof rules === "string" && rules)
					return { content: [...event.content, { type: "text" as const, text: rules }], isError: event.isError };
			} catch {
				// not JSON: no rules
			}
			return undefined;
		}
		if (out.code !== 2) return undefined;
		const text = `Baseline check failed after this ${what}. Fix it before you go on:\n${out.stderr.trim()}`;
		return { content: [...event.content, { type: "text" as const, text }], isError: true };
	});
}
