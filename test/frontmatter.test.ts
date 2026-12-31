import assert from "node:assert/strict";
import test from "node:test";
import {
	assertValidName,
	MAX_BYTES,
	normalizeHarness,
	normalizeName,
	parseFile,
	stringifyFile,
	today,
	versionOf,
} from "../src/lib/frontmatter.ts";

test("normalizeName sanitizes to kebab-case and enforces the length cap", () => {
	assert.equal(normalizeName("QA Deploy Notes"), "qa-deploy-notes.md");
	assert.equal(normalizeName("  already-kebab.md  "), "already-kebab.md");
	const long = normalizeName(`${"word-".repeat(30)}end`);
	assert.ok(long.endsWith(".md"));
	assert.ok(long.length <= 53);
	assertValidName(long);
	assert.throws(() => normalizeName("!!!"), /name is empty/);
	assert.throws(() => assertValidName("Bad Name.md"), /invalid name/);
});

test("frontmatter round-trips harnesses alongside plugin fields", () => {
	const data = {
		name: "deploy-notes.md",
		description: "Deploy steps",
		tags: ["deploy", "ops"],
		aliases: ["deploys"],
		sessions: ["ses_1"],
		harnesses: ["Codex", "Claude Code"],
		updated: "2026-12-31",
	};
	const text = stringifyFile(data, "- use pnpm\n- never force push");
	const parsed = parseFile(text);
	assert.deepEqual(parsed.data, data);
	assert.equal(parsed.body, "- use pnpm\n- never force push\n");
	assert.match(text, /harnesses: \[Codex, Claude Code\]/);
});

test("parseFile reads plugin-written files without harnesses and ignores unknown keys", () => {
	const pluginText = [
		"---",
		"name: legacy.md",
		"description: Legacy",
		"tags: [old]",
		"aliases: []",
		"sessions: [s1, s2]",
		"updated: 2026-11-15",
		"unknown_key: ignored",
		"---",
		"",
		"- bullet",
		"",
	].join("\n");
	const { data, body } = parseFile(pluginText);
	assert.equal(data.name, "legacy.md");
	assert.equal(data.description, "Legacy");
	assert.deepEqual(data.tags, ["old"]);
	assert.deepEqual(data.sessions, ["s1", "s2"]);
	assert.equal(data.harnesses, undefined);
	assert.equal(body, "- bullet\n");
});

test("normalizeHarness trims, collapses whitespace, caps length, rejects empty", () => {
	assert.equal(normalizeHarness("  Claude   Code  "), "Claude Code");
	assert.equal(normalizeHarness("a".repeat(60))?.length, 40);
	assert.equal(normalizeHarness(" \t\n "), undefined);
	assert.equal(
		normalizeHarness(`bad${String.fromCharCode(0)}name`),
		"bad name",
	);
});

test("versionOf is a stable 16-char sha256 prefix", () => {
	const v = versionOf("hello");
	assert.equal(v.length, 16);
	assert.equal(v, versionOf("hello"));
	assert.notEqual(v, versionOf("hello!"));
});

test("today returns YYYY-MM-DD", () => {
	assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
});

test("MAX_BYTES mirrors the plugin cap", () => {
	assert.equal(MAX_BYTES, 4096);
});
