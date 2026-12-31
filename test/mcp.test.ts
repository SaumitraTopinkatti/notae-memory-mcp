import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { cleanup, tempDir } from "./helpers.ts";

function textOf(result: Awaited<ReturnType<Client["callTool"]>>): string {
	const content = result.content as
		| { type: string; text?: string }[]
		| undefined;
	return (content ?? []).map((c) => c.text ?? "").join("");
}

test(
	"MCP server over stdio: seven tools, harness provenance, errors",
	{ timeout: 30000 },
	async () => {
		const root = tempDir("mcp-memory");
		const work = tempDir("mcp-work");
		const here = path.dirname(fileURLToPath(import.meta.url));
		const serverPath = path.resolve(here, "../src/index.js");
		const env: Record<string, string> = {};
		for (const [k, v] of Object.entries(process.env)) {
			if (v !== undefined) env[k] = v;
		}
		env.OPENCODE_MEMORY_DIR = root;
		const client = new Client({ name: "notae-test-client", version: "0.0.0" });
		const transport = new StdioClientTransport({
			command: process.execPath,
			args: [serverPath],
			cwd: work,
			env,
			stderr: "pipe",
		});
		try {
			await client.connect(transport);

			const tools = await client.listTools();
			assert.deepEqual(tools.tools.map((t) => t.name).sort(), [
				"memory_delete",
				"memory_edit",
				"memory_list",
				"memory_read",
				"memory_rename",
				"memory_search",
				"memory_write",
			]);

			const write = await client.callTool({
				name: "memory_write",
				arguments: {
					name: "deploy-notes",
					content: "- deploy with pnpm",
					description: "Deploy steps",
					tags: ["deploy"],
					harness: "Codex",
				},
			});
			assert.notEqual(write.isError, true);
			assert.match(
				textOf(write),
				/^deploy-notes\.md \(version [0-9a-f]{16}\)$/,
			);

			const list = await client.callTool({
				name: "memory_list",
				arguments: { harness: "Codex" },
			});
			assert.notEqual(list.isError, true);
			const listed = JSON.parse(textOf(list)) as {
				name: string;
				description: string;
				tags: string[];
				harnesses: string[];
			}[];
			assert.equal(listed.length, 1);
			assert.equal(listed[0]?.name, "deploy-notes.md");
			assert.equal(listed[0]?.description, "Deploy steps");
			assert.deepEqual(listed[0]?.tags, ["deploy"]);
			assert.deepEqual(listed[0]?.harnesses, ["Codex"]);

			const read = await client.callTool({
				name: "memory_read",
				arguments: { names: ["deploy-notes.md"] },
			});
			const docs = JSON.parse(textOf(read)) as {
				name: string;
				content: string;
				version: string;
				harnesses: string[];
			}[];
			assert.equal(docs[0]?.name, "deploy-notes.md");
			assert.deepEqual(docs[0]?.harnesses, ["Codex"]);
			assert.match(docs[0]?.content ?? "", /harnesses: \[Codex\]/);

			const edit = await client.callTool({
				name: "memory_edit",
				arguments: {
					name: "deploy-notes.md",
					old: "- deploy with pnpm",
					new: "- deploy with pnpm --frozen-lockfile",
					if_version: docs[0]?.version,
					harness: "Claude Code",
				},
			});
			assert.notEqual(edit.isError, true);

			const read2 = await client.callTool({
				name: "memory_read",
				arguments: { names: ["deploy-notes.md"] },
			});
			const docs2 = JSON.parse(textOf(read2)) as {
				harnesses: string[];
			}[];
			assert.deepEqual(docs2[0]?.harnesses, ["Codex", "Claude Code"]);

			const search = await client.callTool({
				name: "memory_search",
				arguments: { query: "pnpm deploy" },
			});
			const hits = JSON.parse(textOf(search)) as {
				name: string;
				harnesses: string[];
				workspacePath: string;
			}[];
			assert.equal(hits[0]?.name, "deploy-notes.md");
			assert.deepEqual(hits[0]?.harnesses, ["Codex", "Claude Code"]);
			assert.equal(
				hits[0]?.workspacePath,
				fs.realpathSync(work).replace(/\\/g, "/"),
			);

			const rename = await client.callTool({
				name: "memory_rename",
				arguments: {
					old: "deploy-notes.md",
					new: "deployment-notes.md",
					harness: "opencode",
				},
			});
			assert.notEqual(rename.isError, true);
			const read3 = await client.callTool({
				name: "memory_read",
				arguments: { names: ["deployment-notes.md"] },
			});
			const docs3 = JSON.parse(textOf(read3)) as { harnesses: string[] }[];
			assert.deepEqual(docs3[0]?.harnesses, [
				"Codex",
				"Claude Code",
				"opencode",
			]);

			const missing = await client.callTool({
				name: "memory_read",
				arguments: { names: ["nope.md"] },
			});
			assert.equal(missing.isError, true);
			assert.match(textOf(missing), /^memory: not found: nope\.md/);

			const del = await client.callTool({
				name: "memory_delete",
				arguments: { name: "deployment-notes.md" },
			});
			assert.notEqual(del.isError, true);
			assert.equal(textOf(del), "deployment-notes.md");
		} finally {
			await client.close();
			cleanup(root, work);
		}
	},
);
