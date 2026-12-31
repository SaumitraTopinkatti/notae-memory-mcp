import * as fs from "node:fs";
import * as path from "node:path";
import { parseFile } from "./frontmatter.ts";
import { knownWorkspaces } from "./scope.ts";

export type SearchHit = {
	name: string;
	workspacePath: string;
	description: string;
	snippet: string;
	score: number;
	harnesses: string[];
};

function tokens(q: string): string[] {
	return q
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter((t) => t.length > 1);
}

function snippetFor(body: string, toks: string[]): string {
	const lines = body
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean);
	for (const line of lines) {
		const low = line.toLowerCase();
		if (toks.some((t) => low.includes(t))) return line.slice(0, 160);
	}
	return (lines[0] ?? "").slice(0, 160);
}

/**
 * Token-overlap search over every workspace's memory files (fresh read, no
 * shared cache). Mirrors the opencode-memory plugin's scoring and adds the
 * memory's `harnesses` provenance to each hit.
 */
export function searchWorkspaces(
	query: string,
	opts: {
		currentCanonical?: string;
		currentKey?: string;
		scope?: "all" | "workspace";
		k?: number;
	} = {},
): SearchHit[] {
	const toks = tokens(query);
	if (!toks.length) return [];
	const k = Math.min(Math.max(opts.k ?? 5, 1), 20);
	let workspaces = knownWorkspaces();
	if (opts.scope === "workspace") {
		if (!opts.currentCanonical) return [];
		workspaces = workspaces.filter(
			(w) => w.canonical === opts.currentCanonical,
		);
	}
	const now = Date.now();
	const scored: SearchHit[] = [];
	for (const ws of workspaces) {
		let files: string[] = [];
		try {
			files = fs
				.readdirSync(ws.dir)
				.filter((f) => f.endsWith(".md"))
				.sort();
		} catch {
			continue;
		}
		for (const file of files) {
			const full = path.join(ws.dir, file);
			try {
				const st = fs.statSync(full);
				const text = fs.readFileSync(full, "utf8");
				const { data, body } = parseFile(text);
				const name = file.replace(/\.md$/, "").toLowerCase();
				const desc = (data.description ?? "").toLowerCase();
				const tags = (data.tags ?? []).join(" ").toLowerCase();
				const bodyLow = body.toLowerCase();
				let score = 0;
				for (const t of toks) {
					if (name === t) score += 5;
					else if (name.includes(t)) score += 3;
					if (tags.includes(t)) score += 2;
					if (desc.includes(t)) score += 1.5;
					if (bodyLow.includes(t)) score += 1;
				}
				if (!score) continue;
				// Phrase bonus + current-workspace boost + slight recency.
				const phrase = toks.join(" ");
				if (desc.includes(phrase) || bodyLow.includes(phrase)) score += 1;
				if (opts.currentKey && ws.key === opts.currentKey) score *= 1.2;
				const ageDays = Math.max(0, (now - st.mtimeMs) / 86_400_000);
				score *= 1 / (1 + ageDays / 90);
				scored.push({
					name: file,
					workspacePath: ws.canonical,
					description: data.description ?? "",
					snippet: snippetFor(body, toks),
					score: Math.round(score * 100) / 100,
					harnesses: data.harnesses ?? [],
				});
			} catch {
				/* unreadable file: skip */
			}
		}
	}
	return scored.sort((a, b) => b.score - a.score).slice(0, k);
}
