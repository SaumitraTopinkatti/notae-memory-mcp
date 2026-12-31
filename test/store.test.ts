import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import test from "node:test";
import { canonicalize, workspacePathFor } from "../src/lib/scope.ts";
import {
	deleteMemory,
	editMemory,
	listMemories,
	readMemories,
	renameMemory,
	writeMemory,
} from "../src/lib/store.ts";
import { cleanup, tempDir } from "./helpers.ts";

function setup(): { root: string; canonical: string; done: () => void } {
	const root = tempDir("store-memory");
	const ws = tempDir("store-ws");
	process.env.OPENCODE_MEMORY_DIR = root;
	const canonical = canonicalize(ws);
	return {
		root,
		canonical,
		done: () => cleanup(root, ws),
	};
}

test("write/read/list round-trip records harness provenance", () => {
	const { canonical, done } = setup();
	try {
		const doc = writeMemory(canonical, "Deploy Notes", "- use pnpm", {
			description: "Deploy steps",
			tags: ["deploy"],
			harness: "Codex",
		});
		assert.equal(doc.name, "deploy-notes.md");
		assert.deepEqual(doc.harnesses, ["Codex"]);
		assert.match(doc.content, /^---\nname: deploy-notes\.md\n/);
		assert.match(doc.content, /harnesses: \[Codex\]/);

		const list = listMemories(canonical);
		assert.equal(list.length, 1);
		assert.equal(list[0]?.name, "deploy-notes.md");
		assert.equal(list[0]?.description, "Deploy steps");
		assert.deepEqual(list[0]?.tags, ["deploy"]);
		assert.deepEqual(list[0]?.harnesses, ["Codex"]);

		const docs = readMemories(canonical, ["deploy-notes.md"]);
		assert.equal(docs.length, 1);
		assert.equal(docs[0]?.version, doc.version);
		assert.deepEqual(docs[0]?.harnesses, ["Codex"]);
		assert.equal(docs[0]?.content, doc.content);
	} finally {
		done();
	}
});

test("edit and rename add harnesses and preserve plugin fields", () => {
	const { canonical, done } = setup();
	try {
		const { dir } = workspacePathFor(canonical);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, ".workspace.json"),
			JSON.stringify({ canonicalPath: canonical, hash: "x" }),
		);
		const pluginFile = [
			"---",
			"name: legacy-notes.md",
			"description: Legacy notes",
			"tags: [legacy]",
			"aliases: [old-notes]",
			"sessions: [ses_123]",
			"updated: 2026-11-15",
			"---",
			"",
			"- old bullet",
			"",
		].join("\n");
		fs.writeFileSync(path.join(dir, "legacy-notes.md"), pluginFile);

		const listed = listMemories(canonical);
		assert.deepEqual(listed[0]?.harnesses, []);

		const edited = editMemory(
			canonical,
			"legacy-notes.md",
			"- old bullet",
			"- new bullet",
			{ harness: "Codex" },
		);
		assert.equal(edited.version.length, 16);
		assert.deepEqual(edited.harnesses, ["Codex"]);
		assert.match(edited.content, /sessions: \[ses_123\]/);
		assert.match(edited.content, /aliases: \[old-notes\]/);
		assert.match(edited.content, /harnesses: \[Codex\]/);
		assert.match(edited.content, /- new bullet/);

		renameMemory(canonical, "legacy-notes.md", "renamed-notes.md", {
			harness: "Claude Code",
		});
		const renamed = readMemories(canonical, ["renamed-notes.md"])[0];
		assert.ok(renamed);
		assert.match(renamed.content, /aliases: \[old-notes, legacy-notes\]/);
		assert.match(renamed.content, /sessions: \[ses_123\]/);
		assert.match(renamed.content, /harnesses: \[Codex, Claude Code\]/);
		assert.equal(fs.existsSync(path.join(dir, "legacy-notes.md")), false);
	} finally {
		done();
	}
});

test("if_version conflicts are rejected; delete removes the file", () => {
	const { canonical, done } = setup();
	try {
		const doc = writeMemory(canonical, "notes", "- a", {});
		assert.deepEqual(doc.harnesses, []);
		assert.throws(
			() =>
				writeMemory(canonical, "notes", "- b", {
					if_version: "deadbeefdeadbeef",
				}),
			/version conflict/,
		);
		assert.throws(
			() =>
				editMemory(canonical, "notes.md", "- a", "- b", {
					if_version: "deadbeefdeadbeef",
				}),
			/version conflict/,
		);
		const doc2 = writeMemory(canonical, "notes", "- b", {
			if_version: doc.version,
		});
		assert.throws(
			() => deleteMemory(canonical, "notes.md", { if_version: doc.version }),
			/version conflict/,
		);
		assert.deepEqual(
			deleteMemory(canonical, "notes.md", {
				if_version: doc2.version,
			}),
			{ deleted: "notes.md" },
		);
		assert.equal(listMemories(canonical).length, 0);
	} finally {
		done();
	}
});

test("secret scrubber and size cap refuse writes", () => {
	const { canonical, done } = setup();
	try {
		assert.throws(
			() => writeMemory(canonical, "leaky", `token ghp_${"a".repeat(30)}`, {}),
			/refused write — looks like a GitHub token/,
		);
		assert.throws(
			() => writeMemory(canonical, "big", "x".repeat(5000), {}),
			/exceeds 4096 bytes/,
		);
	} finally {
		done();
	}
});

test("harness list dedupes, caps at 20 entries and drops the oldest", () => {
	const { canonical, done } = setup();
	try {
		let last = writeMemory(canonical, "notes", "- a", {
			harness: "  Claude   Code  ",
		});
		assert.deepEqual(last.harnesses, ["Claude Code"]);
		last = writeMemory(canonical, "notes", "- a", { harness: "claude code" });
		assert.deepEqual(last.harnesses, ["Claude Code"]);
		for (let i = 1; i <= 25; i++) {
			last = writeMemory(canonical, "notes", "- a", { harness: `h${i}` });
		}
		assert.equal(last.harnesses.length, 20);
		assert.equal(last.harnesses[0], "h6");
		assert.equal(last.harnesses[19], "h25");
	} finally {
		done();
	}
});

test("read-only tools never create workspace files or directories", () => {
	const { root, canonical, done } = setup();
	try {
		assert.deepEqual(listMemories(canonical), []);
		assert.throws(() => readMemories(canonical, ["x.md"]), /not found: x\.md/);
		assert.equal(fs.existsSync(path.join(root, "workspaces")), false);
	} finally {
		done();
	}
});
