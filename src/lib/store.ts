import * as fs from "node:fs";
import * as path from "node:path";
import {
	assertValidName,
	type Frontmatter,
	MAX_BYTES,
	normalizeHarness,
	normalizeName,
	parseFile,
	stringifyFile,
	today,
	versionOf,
} from "./frontmatter.ts";
import { ensureWorkspaceDir, workspacePathFor } from "./scope.ts";
import { scrub } from "./scrub.ts";

const MAX_HARNESSES = 20;

export type MemorySummary = {
	name: string;
	description: string;
	tags: string[];
	updated: string;
	harnesses: string[];
};

export type MemoryDoc = {
	name: string;
	content: string;
	version: string;
	harnesses: string[];
};

function withLock<T>(dir: string, fn: () => T): T {
	const lock = path.join(dir, ".lock");
	let fd: number | undefined;
	for (let i = 0; i < 40; i++) {
		try {
			fd = fs.openSync(lock, "wx", 0o600);
			break;
		} catch (err) {
			if ((err as NodeJS.ErrnoException)?.code !== "EEXIST") throw err;
			const start = Date.now();
			while (Date.now() - start < 50) {
				/* busy-wait 50ms */
			}
		}
	}
	if (fd === undefined) throw new Error("memory: workspace is locked, retry");
	try {
		return fn();
	} finally {
		fs.closeSync(fd);
		try {
			fs.unlinkSync(lock);
		} catch {
			/* ignore */
		}
	}
}

function atomicWrite(file: string, text: string): void {
	if (Buffer.byteLength(text, "utf8") > MAX_BYTES) {
		throw new Error(`memory: file exceeds ${MAX_BYTES} bytes, keep it compact`);
	}
	const tmp = `${file}.${process.pid}.tmp`;
	fs.writeFileSync(tmp, text, "utf8");
	fs.renameSync(tmp, file);
}

function addHarness(prev: string[] | undefined, harness?: string): string[] {
	const list = [...(prev ?? [])];
	if (!harness) return list;
	const cleaned = normalizeHarness(harness);
	if (!cleaned) return list;
	if (!list.some((h) => h.toLowerCase() === cleaned.toLowerCase())) {
		list.push(cleaned);
		while (list.length > MAX_HARNESSES) list.shift();
	}
	return list;
}

function baseData(
	file: string,
	opts: { description?: string; tags?: string[]; harness?: string },
	prev?: Partial<Frontmatter>,
): Frontmatter {
	return {
		name: file,
		description: opts.description ?? prev?.description ?? "",
		tags: opts.tags ?? prev?.tags ?? [],
		aliases: prev?.aliases ?? [],
		sessions: prev?.sessions ?? [],
		harnesses: addHarness(prev?.harnesses, opts.harness),
		updated: today(),
	};
}

export function listMemories(canonical: string, limit = 50): MemorySummary[] {
	const { dir } = workspacePathFor(canonical);
	let files: string[] = [];
	try {
		files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
	} catch {
		return [];
	}
	const out: MemorySummary[] = [];
	for (const f of files.sort()) {
		try {
			const { data } = parseFile(fs.readFileSync(path.join(dir, f), "utf8"));
			out.push({
				name: f,
				description: data.description ?? "",
				tags: data.tags ?? [],
				updated: data.updated ?? "",
				harnesses: data.harnesses ?? [],
			});
		} catch {
			/* skip unreadable */
		}
	}
	return out.slice(0, Math.max(1, limit));
}

export function readMemories(canonical: string, names: string[]): MemoryDoc[] {
	const { dir } = workspacePathFor(canonical);
	return names.map((n) => {
		const file = normalizeName(n);
		assertValidName(file);
		let content: string;
		try {
			content = fs.readFileSync(path.join(dir, file), "utf8");
		} catch (err) {
			if ((err as NodeJS.ErrnoException)?.code === "ENOENT")
				throw new Error(`memory: not found: ${file}`);
			throw err;
		}
		const { data } = parseFile(content);
		return {
			name: file,
			content,
			version: versionOf(content),
			harnesses: data.harnesses ?? [],
		};
	});
}

export function writeMemory(
	canonical: string,
	name: string,
	body: string,
	opts: {
		description?: string;
		tags?: string[];
		if_version?: string;
		harness?: string;
	} = {},
): MemoryDoc {
	const file = normalizeName(name);
	assertValidName(file);
	scrub(body);
	scrub(opts.description ?? "");
	const { dir } = ensureWorkspaceDir(canonical);
	return withLock(dir, () => {
		const target = path.join(dir, file);
		let prev: Partial<Frontmatter> | undefined;
		try {
			const existing = fs.readFileSync(target, "utf8");
			if (opts.if_version && versionOf(existing) !== opts.if_version) {
				throw new Error(
					`memory: version conflict on ${file} (re-read then retry)`,
				);
			}
			prev = parseFile(existing).data;
		} catch (err) {
			if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") throw err;
			if (opts.if_version)
				throw new Error(`memory: version conflict on ${file} (file is new)`);
		}
		const content = stringifyFile(baseData(file, opts, prev), body);
		scrub(content);
		atomicWrite(target, content);
		return {
			name: file,
			content,
			version: versionOf(content),
			harnesses: addHarness(prev?.harnesses, opts.harness),
		};
	});
}

export function editMemory(
	canonical: string,
	name: string,
	oldText: string,
	newText: string,
	opts: { if_version?: string; harness?: string } = {},
): MemoryDoc {
	const file = normalizeName(name);
	assertValidName(file);
	scrub(newText);
	const { dir } = ensureWorkspaceDir(canonical);
	return withLock(dir, () => {
		const target = path.join(dir, file);
		const existing = fs.readFileSync(target, "utf8");
		if (opts.if_version && versionOf(existing) !== opts.if_version) {
			throw new Error(
				`memory: version conflict on ${file} (re-read then retry)`,
			);
		}
		if (!existing.includes(oldText))
			throw new Error(`memory: old text not found in ${file}`);
		const { data, body } = parseFile(existing);
		const nextBody = body.replace(oldText, newText);
		const content = stringifyFile(
			baseData(file, { harness: opts.harness }, data),
			nextBody,
		);
		scrub(content);
		atomicWrite(target, content);
		return {
			name: file,
			content,
			version: versionOf(content),
			harnesses: addHarness(data.harnesses, opts.harness),
		};
	});
}

export function renameMemory(
	canonical: string,
	oldName: string,
	newName: string,
	opts: { harness?: string } = {},
): { old: string; new: string } {
	const oldFile = normalizeName(oldName);
	const newFile = normalizeName(newName);
	assertValidName(oldFile);
	assertValidName(newFile);
	if (oldFile === newFile) throw new Error("memory: rename is a no-op");
	const { dir } = ensureWorkspaceDir(canonical);
	return withLock(dir, () => {
		const src = path.join(dir, oldFile);
		const dst = path.join(dir, newFile);
		if (!fs.existsSync(src)) throw new Error(`memory: not found: ${oldFile}`);
		if (fs.existsSync(dst))
			throw new Error(`memory: target exists: ${newFile} (merge manually)`);
		const { data, body } = parseFile(fs.readFileSync(src, "utf8"));
		const aliases = [...(data.aliases ?? [])];
		const base = oldFile.replace(/\.md$/, "");
		if (!aliases.includes(base) && !aliases.includes(oldFile))
			aliases.push(base);
		const next = baseData(newFile, { harness: opts.harness }, data);
		next.aliases = aliases;
		const content = stringifyFile(next, body);
		scrub(content);
		atomicWrite(dst, content);
		fs.unlinkSync(src);
		return { old: oldFile, new: newFile };
	});
}

export function deleteMemory(
	canonical: string,
	name: string,
	opts: { if_version?: string } = {},
): { deleted: string } {
	const file = normalizeName(name);
	assertValidName(file);
	const { dir } = ensureWorkspaceDir(canonical);
	return withLock(dir, () => {
		const target = path.join(dir, file);
		const existing = fs.readFileSync(target, "utf8");
		if (opts.if_version && versionOf(existing) !== opts.if_version) {
			throw new Error(
				`memory: version conflict on ${file} (re-read then retry)`,
			);
		}
		fs.unlinkSync(target);
		return { deleted: file };
	});
}
