import { execSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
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
      // Type-checks src, tests included, and emits its declarations to a temporary directory.
      const typesDir = mkdtempSync(join(tmpdir(), "pkce-types-"))
      let declaration: string
      try {
        execSync(`tsc --noEmit false --declaration --emitDeclarationOnly --rootDir src --outDir "${typesDir}"`, {
          stdio: "inherit",
        })
        declaration = readFileSync(join(typesDir, "index.d.ts"), "utf8")
      } finally {
        rmSync(typesDir, { recursive: true, force: true })
      }

      // The declaration stays the ambient module with a default export that 1.0.3
      // shipped. It is the only shape that type-checks `import pkce from
      // "@navigraph/pkce"` both without esModuleInterop and under node16 ESM resolution.
      writeFileSync(
        "index.d.ts",
        `declare module "@navigraph/pkce" {\n${declaration.replace(/^(?=.)/gm, "  ")}}\n`,
      )
    },
  },
})
