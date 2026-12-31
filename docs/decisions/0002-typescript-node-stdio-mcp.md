# 0002. Use TypeScript on Node with the official MCP SDK over stdio

> [!IMPORTANT]
> **Governed record. Read this before editing.** ADRs are the project's memory of *why*.
> - New ADRs start as `Proposed`. Only the user can move one to `Accepted`.
> - Once Accepted, the body is never rewritten. To change the decision, write a new ADR that supersedes this one; the only edit allowed here is setting the status to `Superseded by NNNN`, after user approval.
> - AI agents and implementers: creating an initial Proposed ADR is permitted when the user has requested the founding work. Never treat it as accepted without explicit approval; propose later ADRs and changes to existing records for approval first.

- Status: Accepted
- Date: 2026-12-31
- Deciders: Saumitra Topinkatti (AI-drafted, approved 2026-12-31)
- Affects: BLUEPRINT §Stack, BLUEPRINT §External interfaces

## Context
The source plugin is TypeScript and its memory library (scope, frontmatter, store, search, scrub) can be ported with minimal translation. Every major MCP client launches local stdio servers with a command + args. No Bun is installed on the dev box (Node 26.12.1, npm 12.0.2). The official TypeScript SDK (`@modelcontextprotocol/sdk` 1.32.3) is the reference implementation.

## Options
1. **TypeScript + official `@modelcontextprotocol/sdk` on Node, stdio**: reuses the plugin's language and logic; standard client config (`command: node`, `args: [...]`) / requires a build step (`tsc`) and a small dependency tree.
2. **TypeScript + Bun**: faster dev loop / adds a runtime requirement clients must have; unnecessary for a stdio wrapper.
3. **Python + FastMCP**: simple server code / requires porting the plugin's store/search logic to another language; loses direct code reuse.
4. **TypeScript + Node, stdio and Streamable HTTP**: adds remote use / violates v1 scope (local files, simple server).

## Decision
Option 1: TypeScript (ESM, strict) on Node >= 18, `@modelcontextprotocol/sdk` pinned in the 1.32 line with `McpServer` + `StdioServerTransport`, `zod` for input schemas, build with `tsc` to `dist/`, package stays `private: true`. Distribute as a clone-and-build; run `node dist/src/index.js`. No Bun dependency, no HTTP transport in v1.

## Consequences
- Positive: minimal translation of plugin code; every MCP client can spawn it; easy to test the library without the SDK.
- Negative / accepted costs: consumers run `npm install && npm run build` once; Node runtime required.
- Revisit if: a client cannot launch local stdio servers or users need remote sharing (then a new ADR adds transport).
