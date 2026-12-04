import { defineConfig } from "tsdown"

export default defineConfig({
  entry: "src/index.ts",
  platform: "neutral",
  // The default export becomes `module.exports = pkce`.
  format: "cjs",
  // Coherent GT in MSFS runs nothing newer.
  target: "es2015",
  // Writes index.js to the repository root, which must not be cleaned.
  outDir: ".",
  outExtensions: () => ({ js: ".js" }),
  clean: false,
  // tsc and scripts/wrap-declaration.mts emit the declaration.
  dts: false,
})
