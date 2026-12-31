#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools.ts";
import { VERSION } from "./version.ts";

const INSTRUCTIONS = [
	"Workspace-scoped markdown memory shared across harnesses.",
	"Workspace resolution: an explicit workspace argument (absolute folder path or ~), else the client's MCP root, else the user's home directory. Pass workspace to target a project folder outside the default scope.",
	"Use memory_list first to see existing memories for the current workspace; use memory_read before editing.",
	"Use memory_write for new or fully rewritten topics (compact bullets, ≤4KB, kebab-case names), memory_edit for exact in-place replacements, memory_rename when a topic broadens, memory_delete to remove, and memory_search to recall memories from other workspaces.",
	'Pass the optional "harness" argument on writes to record which harness contributed a memory (e.g. "Codex", "Claude Code", "opencode").',
	"Never store secrets.",
].join(" ");

const server = new McpServer(
	{ name: "notae-memory-mcp", version: VERSION },
	{ instructions: INSTRUCTIONS },
);

registerTools(server);
await server.connect(new StdioServerTransport());
