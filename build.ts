import { build } from "esbuild";

const production = process.argv.includes("--production");
const shared = {
  bundle: true,
  platform: "node" as const,
  target: "node20",
  format: "cjs" as const,
  sourcemap: !production,
  minify: production,
  logLevel: "info" as const,
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ["src/extension.ts"],
    outfile: "dist/extension.js",
    external: ["vscode"],
  }),
  build({
    ...shared,
    entryPoints: ["src/mcp-server.ts"],
    outfile: "dist/mcp-server.js",
    banner: { js: "#!/usr/bin/env node" },
  }),
]);
