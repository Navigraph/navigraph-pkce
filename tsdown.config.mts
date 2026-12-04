import { execSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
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
  clean: false,
  dts: false,
  hooks: {
    "build:done": () => {
      execSync("tsc", { stdio: "inherit" })

      // The declaration stays the ambient module with a default export that 1.0.3
      // shipped. It is the only shape that type-checks `import pkce from
      // "@navigraph/pkce"` both without esModuleInterop and under node16 ESM resolution.
      const declaration = readFileSync("index.d.ts", "utf8")
      writeFileSync(
        "index.d.ts",
        `declare module "@navigraph/pkce" {\n${declaration.replace(/^(?=.)/gm, "  ")}}\n`,
      )
    },
  },
})
