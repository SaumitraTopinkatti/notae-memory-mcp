import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

export function memoryRoot(): string {
	const override = process.env.OPENCODE_MEMORY_DIR?.trim();
	if (override) return path.resolve(override);
	if (process.platform === "win32") {
		const base =
			process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
		return path.join(base, "opencode-memory");
	}
	const xdg =
		process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
	return path.join(xdg, "opencode-memory");
}

/** Filesystem roots and empties never get a workspace — they strand memories. */
export function assertUsableScope(canonical: string): void {
	if (!canonical || canonical === "/" || /^[a-zA-Z]:$/.test(canonical)) {
		throw new Error(
			`memory: refusing scope "${canonical}" (filesystem root or empty — open a real project folder instead)`,
		);
	}
}

function usablePath(p: string | undefined): string | undefined {
	const v = p?.trim();
	if (!v) return undefined;
	const norm = v.replace(/\\/g, "/");
	if (norm === "/" || /^[a-zA-Z]:\/?$/.test(norm)) return undefined;
	return v;
}

export function canonicalize(rawPath: string): string {
	const raw = rawPath.replace(/\\/g, "/");
	let resolved: string;
	try {
		resolved = fs.realpathSync(path.resolve(raw)).replace(/\\/g, "/");
	} catch {
		resolved = path.resolve(raw).replace(/\\/g, "/");
	}
	resolved = resolved.replace(/\/+$/, "") || "/";
	// Case-insensitive filesystems: canonicalize case so hash is stable.
	if (process.platform === "win32" || process.platform === "darwin")
		resolved = resolved.toLowerCase();
	assertUsableScope(resolved);
	return resolved;
}

/** Scope key: git worktree root when inside a repo, else working directory. */
export function scopePath(
	directory: string | undefined,
	worktree?: string,
): string {
	const raw = (
		usablePath(worktree) ??
		usablePath(directory) ??
		process.cwd()
	).replace(/\\/g, "/");
	return canonicalize(raw);
}

export function slugHash(canonical: string): { slug: string; hash12: string } {
	const slug =
		canonical
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "")
			.slice(0, 40)
			.replace(/-+$/, "") || "root";
	const hash12 = createHash("sha256")
		.update(canonical)
		.digest("hex")
		.slice(0, 12);
	return { slug, hash12 };
}

export function keyForCanonical(canonical: string): {
	key: string;
	canonical: string;
} {
	const { slug, hash12 } = slugHash(canonical);
	return { key: `${slug}--${hash12}`, canonical };
}

/** Workspace directory path without touching the filesystem (read-only safe). */
export function workspacePathFor(canonical: string): {
	dir: string;
	key: string;
	canonical: string;
} {
	const { key } = keyForCanonical(canonical);
	return {
		dir: path.join(memoryRoot(), "workspaces", key),
		key,
		canonical,
	};
}

/**
 * Resolve (and create) the workspace folder for a canonical scope.
 * `.workspace.json` is the source of truth for reverse lookup; on the
 * astronomically unlikely hash collision the hash is extended.
 */
export function ensureWorkspaceDir(canonical: string): {
	dir: string;
	canonical: string;
	key: string;
} {
	const root = path.join(memoryRoot(), "workspaces");
	let { slug, hash12 } = slugHash(canonical);
	for (let extra = 0; extra < 8; extra++) {
		const key = `${slug}--${hash12}`;
		const dir = path.join(root, key);
		const ref = path.join(dir, ".workspace.json");
		fs.mkdirSync(dir, { recursive: true });
		try {
			const existing = JSON.parse(fs.readFileSync(ref, "utf8")) as {
				canonicalPath?: string;
			};
			if (!existing?.canonicalPath || existing.canonicalPath === canonical) {
				if (!existing?.canonicalPath) {
					fs.writeFileSync(
						ref,
						JSON.stringify({ canonicalPath: canonical, hash: hash12 }, null, 2),
					);
				}
				return { dir, canonical, key };
			}
			// Collision with a different path: extend the hash and retry.
			hash12 = createHash("sha256")
				.update(canonical)
				.digest("hex")
				.slice(0, 12 + (extra + 1) * 4);
		} catch (err) {
			if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
				fs.writeFileSync(
					ref,
					JSON.stringify({ canonicalPath: canonical, hash: hash12 }, null, 2),
				);
				return { dir, canonical, key };
			}
			throw err;
		}
	}
	throw new Error("memory: workspace hash collision could not be resolved");
}

/** Walk up from a path to the nearest directory containing `.git`. */
export function gitRootOf(start: string): string {
	let cur = path.resolve(start);
	try {
		cur = fs.realpathSync(cur);
	} catch {
		/* keep resolved path */
	}
	try {
		if (fs.statSync(cur).isFile()) cur = path.dirname(cur);
	} catch {
		/* nonexistent path: still walk up */
	}
	const startDir = cur;
	for (;;) {
		if (fs.existsSync(path.join(cur, ".git"))) return cur;
		const parent = path.dirname(cur);
		if (parent === cur) return startDir;
		cur = parent;
	}
}

export type ResolvedWorkspace = { canonical: string; key: string };

/**
 * Resolve the workspace for an MCP tool call: first usable client root,
 * else the given fallback cwd (client roots are usually the project dir).
 * Inside a git repo the nearest `.git` ancestor wins, matching the plugin.
 */
export function resolveWorkspace(
	opts: { roots?: string[]; cwd?: string } = {},
): ResolvedWorkspace {
	const roots = (opts.roots ?? [])
		.map(usablePath)
		.filter((x): x is string => Boolean(x));
	const base = roots[0] ?? usablePath(opts.cwd) ?? process.cwd();
	const gitRoot = gitRootOf(base);
	const canonical = canonicalize(usablePath(gitRoot) ?? gitRoot);
	const { key } = keyForCanonical(canonical);
	return { canonical, key };
}

/** All known workspace keys + canonical paths (best-effort, skips bad entries). */
export function knownWorkspaces(): {
	key: string;
	canonical: string;
	dir: string;
}[] {
	const root = path.join(memoryRoot(), "workspaces");
	let entries: string[] = [];
	try {
		entries = fs.readdirSync(root);
	} catch {
		return [];
	}
	const out: { key: string; canonical: string; dir: string }[] = [];
	for (const key of entries) {
		const dir = path.join(root, key);
		try {
			const ref = JSON.parse(
				fs.readFileSync(path.join(dir, ".workspace.json"), "utf8"),
			) as {
				canonicalPath?: string;
			};
			if (ref?.canonicalPath)
				out.push({ key, canonical: ref.canonicalPath, dir });
		} catch {
			/* skip */
		}
	}
	return out;
}
