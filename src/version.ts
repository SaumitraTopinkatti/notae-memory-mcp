import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function readVersion(): string {
	for (const rel of ["../../package.json", "../package.json"]) {
		try {
			const pkg = JSON.parse(
				fs.readFileSync(path.resolve(here, rel), "utf8"),
			) as { name?: string; version?: string };
			if (pkg.name === "notae-memory-mcp" && pkg.version) return pkg.version;
		} catch {
			/* try next candidate */
		}
	}
	return "0.1.0";
}

export const VERSION = readVersion();
