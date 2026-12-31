import assert from "node:assert/strict";
import test from "node:test";
import { canonicalize, keyForCanonical } from "../src/lib/scope.ts";
import { searchWorkspaces } from "../src/lib/search.ts";
import { writeMemory } from "../src/lib/store.ts";
import { cleanup, tempDir } from "./helpers.ts";

test("cross-workspace search returns hits with harness provenance", () => {
	const root = tempDir("search-memory");
	const wsA = tempDir("search-a");
	const wsB = tempDir("search-b");
	const prev = process.env.OPENCODE_MEMORY_DIR;
	try {
		process.env.OPENCODE_MEMORY_DIR = root;
		const canonA = canonicalize(wsA);
		const canonB = canonicalize(wsB);
		writeMemory(
			canonA,
			"postgres-migration",
			"- use pg_dump for postgres migration",
			{
				description: "Postgres migration checklist",
				tags: ["db"],
				harness: "Codex",
			},
		);
		writeMemory(canonB, "db-notes", "- postgres migration rollback notes", {
			description: "Database rollback",
			harness: "Claude Code",
		});

		const keyA = keyForCanonical(canonA).key;
		const hits = searchWorkspaces("postgres migration", {
			currentCanonical: canonA,
			currentKey: keyA,
		});
		assert.equal(hits.length, 2);
		const top = hits[0];
		assert.ok(top);
		assert.equal(top.name, "postgres-migration.md");
		assert.equal(top.workspacePath, canonA);
		assert.deepEqual(top.harnesses, ["Codex"]);
		const other = hits.find((h) => h.name === "db-notes.md");
		assert.ok(other);
		assert.deepEqual(other.harnesses, ["Claude Code"]);
		assert.equal(other.workspacePath, canonB);
		assert.ok(top.score > other.score);

		const scoped = searchWorkspaces("postgres migration", {
			currentCanonical: canonA,
			currentKey: keyA,
			scope: "workspace",
		});
		assert.equal(scoped.length, 1);
		assert.equal(scoped[0]?.workspacePath, canonA);

		assert.deepEqual(searchWorkspaces("zzzznotfound"), []);
		assert.deepEqual(searchWorkspaces("a"), []);
	} finally {
		if (prev === undefined) delete process.env.OPENCODE_MEMORY_DIR;
		else process.env.OPENCODE_MEMORY_DIR = prev;
		cleanup(root, wsA, wsB);
	}
});
