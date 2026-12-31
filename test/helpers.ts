import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

export function tempDir(prefix: string): string {
	return fs.mkdtempSync(path.join(os.tmpdir(), `notae-${prefix}-`));
}

export function cleanup(...dirs: string[]): void {
	for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
}
