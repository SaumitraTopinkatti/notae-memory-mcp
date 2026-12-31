import { fileURLToPath } from "node:url";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import {
	knownWorkspaces,
	type ResolvedWorkspace,
	resolveWorkspace,
} from "./lib/scope.ts";
import { searchWorkspaces } from "./lib/search.ts";
import {
	deleteMemory,
	editMemory,
	listMemories,
	readMemories,
	renameMemory,
	writeMemory,
} from "./lib/store.ts";

function ok(text: string): CallToolResult {
	return { content: [{ type: "text", text }] };
}

function fail(err: unknown): CallToolResult {
	const raw = err instanceof Error ? err.message : String(err);
	const text = raw.startsWith("memory:") ? raw : `memory: ${raw}`;
	return { isError: true, content: [{ type: "text", text }] };
}

const HARNESS_ARG = z
	.string()
	.optional()
	.describe(
		'Optional harness nickname for provenance (e.g. "Codex", "Claude Code", "opencode"); recorded on writes',
	);

const WORKSPACE_ARG = z
	.string()
	.optional()
	.describe(
		"Optional absolute folder path to use as the workspace (or ~); overrides client roots and the default home directory",
	);

async function resolveToolWorkspace(
	server: McpServer,
	workspace?: string,
): Promise<ResolvedWorkspace> {
	if (workspace !== undefined) return resolveWorkspace({ workspace });
	const roots: string[] = [];
	try {
		const caps = server.server.getClientCapabilities();
		if (caps?.roots) {
			const res = await server.server.listRoots(undefined, {
				timeout: 2000,
			});
			for (const root of res.roots ?? []) {
				try {
					if (root.uri.startsWith("file://"))
						roots.push(fileURLToPath(root.uri));
				} catch {
					/* malformed root URI: ignore */
				}
			}
		}
	} catch {
		/* roots unsupported or timed out: fall back to the home directory */
	}
	return resolveWorkspace({ roots });
}

export function registerTools(server: McpServer): void {
	server.registerTool(
		"memory_list",
		{
			title: "List memories",
			description:
				"List memory files (names + one-line descriptions only) for the current workspace. Call first to see what exists.",
			inputSchema: {
				scope: z
					.enum(["workspace", "all"])
					.optional()
					.describe(
						'"workspace" (default) or "all" (current + other workspace counts)',
					),
				limit: z
					.number()
					.int()
					.min(1)
					.max(500)
					.optional()
					.describe("Max entries (default 50)"),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
			annotations: { readOnlyHint: true, idempotentHint: true },
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const items = listMemories(ws.canonical, args.limit ?? 50);
				if (args.scope === "all") {
					const others = knownWorkspaces()
						.filter((k) => k.canonical !== ws.canonical)
						.slice(0, 20);
					return ok(
						JSON.stringify({
							workspace: items,
							otherWorkspaces: others.map((o) => o.canonical),
						}),
					);
				}
				return ok(JSON.stringify(items));
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_read",
		{
			title: "Read memories",
			description:
				"Read one or more memory files by name (batch). Returns full content + version for later edits + harness provenance.",
			inputSchema: {
				names: z
					.array(z.string())
					.describe('File names, e.g. ["qa-deploy-notes.md"]'),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
			annotations: { readOnlyHint: true, idempotentHint: true },
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const docs = readMemories(ws.canonical, args.names);
				return ok(JSON.stringify(docs));
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_write",
		{
			title: "Write memory",
			description:
				"Create a new memory or fully rewrite one. Keep body compact bullets ≤4KB. Name is sanitized to kebab-case .md.",
			inputSchema: {
				name: z
					.string()
					.describe('Topic name, e.g. "qa-deployment-edge-extension"'),
				content: z
					.string()
					.describe("Markdown body: compact bullets only, no chat logs"),
				description: z
					.string()
					.optional()
					.describe("One-line description for listings"),
				tags: z
					.array(z.string())
					.optional()
					.describe("Tags, e.g. [qa, deploy]"),
				if_version: z
					.string()
					.optional()
					.describe("Optimistic concurrency token from memory_read"),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
			annotations: { idempotentHint: false },
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const doc = writeMemory(ws.canonical, args.name, args.content, {
					description: args.description,
					tags: args.tags,
					if_version: args.if_version,
					harness: args.harness,
				});
				return ok(`${doc.name} (version ${doc.version})`);
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_edit",
		{
			title: "Edit memory",
			description:
				"Exact string replacement inside a memory file (preferred for in-place updates).",
			inputSchema: {
				name: z.string(),
				old: z.string().describe("Exact existing text to replace"),
				new: z.string().describe("Replacement text"),
				if_version: z.string().optional(),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const doc = editMemory(ws.canonical, args.name, args.old, args.new, {
					if_version: args.if_version,
					harness: args.harness,
				});
				return ok(`${doc.name} (version ${doc.version})`);
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_rename",
		{
			title: "Rename memory",
			description:
				"Rename a memory when the session topic broadened (new name must subsume old). Old name moves to aliases.",
			inputSchema: {
				old: z.string(),
				new: z.string(),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const r = renameMemory(ws.canonical, args.old, args.new, {
					harness: args.harness,
				});
				return ok(`${r.old} → ${r.new}`);
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_delete",
		{
			title: "Delete memory",
			description: "Delete a memory file.",
			inputSchema: {
				name: z.string(),
				if_version: z.string().optional(),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
			annotations: { destructiveHint: true },
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const r = deleteMemory(ws.canonical, args.name, {
					if_version: args.if_version,
				});
				return ok(r.deleted);
			} catch (err) {
				return fail(err);
			}
		},
	);

	server.registerTool(
		"memory_search",
		{
			title: "Search memories",
			description:
				"Cross-workspace search over all memories (current workspace boosted). Use to recall things written elsewhere.",
			inputSchema: {
				query: z.string(),
				scope: z
					.enum(["all", "workspace"])
					.optional()
					.describe('"all" (default) or "workspace"'),
				k: z
					.number()
					.int()
					.min(1)
					.max(20)
					.optional()
					.describe("Max hits (default 5, max 20)"),
				harness: HARNESS_ARG,
				workspace: WORKSPACE_ARG,
			},
			annotations: { readOnlyHint: true, idempotentHint: true },
		},
		async (args) => {
			try {
				const ws = await resolveToolWorkspace(server, args.workspace);
				const hits = searchWorkspaces(args.query, {
					currentCanonical: ws.canonical,
					currentKey: ws.key,
					scope: args.scope === "workspace" ? "workspace" : "all",
					k: args.k ?? 5,
				});
				return ok(JSON.stringify(hits));
			} catch (err) {
				return fail(err);
			}
		},
	);
}
