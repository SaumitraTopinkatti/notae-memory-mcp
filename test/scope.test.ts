import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import test from "node:test";
import {
	assertUsableScope,
	canonicalize,
	explicitWorkspaceCanonical,
	gitRootOf,
	keyForCanonical,
	knownWorkspaces,
	resolveWorkspace,
	slugHash,
	workspacePathFor,
} from "../src/lib/scope.ts";
import { cleanup, tempDir } from "./helpers.ts";

test("slugHash matches the plugin's slug + hash12 scheme", () => {
	const canonical = "/home/someone/projects/demo";
	const { slug, hash12 } = slugHash(canonical);
	assert.equal(slug, "home-someone-projects-demo");
	const expected = createHash("sha256")
		.update(canonical)
		.digest("hex")
		.slice(0, 12);
	assert.equal(hash12, expected);
	assert.equal(
		keyForCanonical(canonical).key,
		`home-someone-projects-demo--${expected}`,
	);
});

test("filesystem roots are refused", () => {
	assert.throws(() => assertUsableScope("/"), /refusing scope/);
	assert.throws(() => assertUsableScope(""), /refusing scope/);
	assert.throws(() => assertUsableScope("C:"), /refusing scope/);
});

test("canonicalize resolves real paths", () => {
	const dir = tempDir("canon");
	try {
		const inner = path.join(dir, "sub");
		fs.mkdirSync(inner);
		const canonical = canonicalize(inner);
		const expected = fs.realpathSync(inner).replace(/\\/g, "/");
		assert.equal(canonical, expected);
	} finally {
		cleanup(dir);
	}
});

test("gitRootOf finds the nearest .git directory or file", () => {
	const root = tempDir("gitroot");
	try {
		fs.mkdirSync(path.join(root, ".git"));
		const nested = path.join(root, "a", "b");
		fs.mkdirSync(nested, { recursive: true });
		assert.equal(gitRootOf(nested), fs.realpathSync(root));

		const worktree = tempDir("worktree");
		try {
			fs.mkdirSync(path.join(worktree, ".git"), { recursive: true });
			fs.writeFileSync(
				path.join(worktree, ".git", "HEAD"),
				"ref: refs/heads/main\n",
			);
			fs.mkdirSync(path.join(worktree, "src"));
			assert.equal(gitRootOf(path.join(worktree, "src")), worktree);
		} finally {
			cleanup(worktree);
		}
	} finally {
		cleanup(root);
	}
});

test("gitRootOf handles a .git file (submodule/worktree) and plain dirs", () => {
	const plain = tempDir("plain");
	const wt = tempDir("wtfile");
	try {
		fs.mkdirSync(path.join(plain, "src"));
		const src = path.join(plain, "src");
		assert.equal(gitRootOf(src), fs.realpathSync(src));

		fs.writeFileSync(path.join(wt, ".git"), "gitdir: /somewhere/else\n");
		fs.mkdirSync(path.join(wt, "deep", "dir"), { recursive: true });
		assert.equal(gitRootOf(path.join(wt, "deep", "dir")), wt);
	} finally {
		cleanup(plain, wt);
	}
});

test("resolveWorkspace uses first usable root and upgrades to the git root", () => {
	const root = tempDir("resolve");
	try {
		fs.mkdirSync(path.join(root, ".git"));
		const sub = path.join(root, "packages", "app");
		fs.mkdirSync(sub, { recursive: true });
		const ws = resolveWorkspace({ roots: ["/", sub] });
		assert.equal(ws.canonical, canonicalize(root));
		assert.equal(ws.key, keyForCanonical(ws.canonical).key);
	} finally {
		cleanup(root);
	}
});

test("resolveWorkspace defaults to the home directory when roots are missing or unusable", () => {
	const expected = canonicalize(gitRootOf(os.homedir()));
	assert.equal(resolveWorkspace().canonical, expected);
	assert.equal(resolveWorkspace({ roots: ["/"] }).canonical, expected);
});

test("resolveWorkspace prefers an explicit workspace over roots", () => {
	const explicit = tempDir("explicit-ws");
	const root = tempDir("root-ws");
	try {
		const ws = resolveWorkspace({ workspace: explicit, roots: [root] });
		assert.equal(ws.canonical, canonicalize(explicit));
		assert.equal(ws.key, keyForCanonical(ws.canonical).key);
	} finally {
		cleanup(explicit, root);
	}
});

test("explicit workspace accepts ~ and upgrades to the git root", () => {
	assert.equal(
		explicitWorkspaceCanonical("~"),
		canonicalize(gitRootOf(os.homedir())),
	);

	const root = tempDir("explicit-git");
	try {
		fs.mkdirSync(path.join(root, ".git"));
		const sub = path.join(root, "packages", "app");
		fs.mkdirSync(sub, { recursive: true });
		assert.equal(explicitWorkspaceCanonical(sub), canonicalize(root));
	} finally {
		cleanup(root);
	}
});

test("explicit workspace rejects empty, relative, missing, file and root paths", () => {
	const dir = tempDir("explicit-bad");
	try {
		const file = path.join(dir, "note.txt");
		fs.writeFileSync(file, "x");
		assert.throws(
			() => explicitWorkspaceCanonical("  "),
			/workspace must not be empty/,
		);
		assert.throws(
			() => explicitWorkspaceCanonical("relative/dir"),
			/must be an absolute path/,
		);
		assert.throws(
			() => explicitWorkspaceCanonical(path.join(dir, "missing")),
			/workspace not found/,
		);
		assert.throws(() => explicitWorkspaceCanonical(file), /not a directory/);
		assert.throws(() => explicitWorkspaceCanonical("/"), /refusing scope/);
	} finally {
		cleanup(dir);
	}
});

test("knownWorkspaces reads .workspace.json reverse records", () => {
	const memory = tempDir("known-memory");
	const wsDir = tempDir("known-ws");
	const prev = process.env.OPENCODE_MEMORY_DIR;
	try {
		process.env.OPENCODE_MEMORY_DIR = memory;
		const canonical = canonicalize(wsDir);
		const { dir, key } = workspacePathFor(canonical);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, ".workspace.json"),
			JSON.stringify({ canonicalPath: canonical, hash: "x" }),
		);
		assert.equal(key, keyForCanonical(canonical).key);
		const known = knownWorkspaces();
		assert.equal(known.length, 1);
		assert.equal(known[0]?.canonical, canonical);
	} finally {
		if (prev === undefined) delete process.env.OPENCODE_MEMORY_DIR;
		else process.env.OPENCODE_MEMORY_DIR = prev;
		cleanup(memory, wsDir);
	}
});
