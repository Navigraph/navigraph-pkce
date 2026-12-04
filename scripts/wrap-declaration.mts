// Wraps the declaration that tsc emits in the ambient module that 1.0.3 shipped.
// It is the only shape that type-checks `import pkce from "@navigraph/pkce"` both
// without esModuleInterop and under node16 ESM resolution.
import { readFileSync, writeFileSync } from "node:fs"

const declaration = readFileSync("index.d.ts", "utf8")
writeFileSync(
  "index.d.ts",
  `declare module "@navigraph/pkce" {\n${declaration.replace(/^(?=.)/gm, "  ")}}\n`,
)
