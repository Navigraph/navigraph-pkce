import { parse } from "acorn"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { afterEach, describe, test } from "node:test"
// Resolves through `paths` in tsconfig.json to this package's index.d.ts.
import type pkceFunction from "@navigraph/pkce"

const require = createRequire(import.meta.url)
const pkce: typeof pkceFunction = require("../index.js")

function setWindow(window: unknown) {
  Object.defineProperty(globalThis, "window", { value: window, configurable: true, writable: true })
}

/** Makes `window.crypto.getRandomValues` fill the array with `bytes`. */
function setRandomBytes(bytes: number[]) {
  setWindow({ crypto: { getRandomValues: (array: Uint8Array) => array.set(bytes) } })
}

afterEach(() => setWindow(undefined))

describe("pkce", () => {
  test("returns the example pair of RFC 7636 appendix B for its random bytes", () => {
    setRandomBytes([
      116, 24, 223, 180, 151, 153, 224, 37, 79, 250, 96, 125, 216, 173, 187, 186, 22, 212, 37, 77,
      105, 214, 191, 240, 91, 88, 5, 88, 83, 132, 141, 121,
    ])

    assert.deepEqual(pkce(), {
      code_verifier: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
      code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    })
  })

  // Pairs that version 1.0.3, the last hand-written index.js, returned.
  for (const [name, bytes, code_verifier, code_challenge] of [
    ["0x00", Array(32).fill(0), "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "DwBzhbb51LfusnSGBa_hqYSgo7-j8BTQnip4TOnlzRo"],
    ["0xff", Array(32).fill(255), "__________________________________________8", "Il9-dTKd1FqjVJddc5hzGTCTk686TGczvBNgGk8bh5Y"],
    ["0 to 31", Array.from({ length: 32 }, (_, i) => i), "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8", "6oZqdX5MOLq_qBJ8vppAnT4fk6AP8UiP9zX8-Rev_9A"],
  ] as const) {
    test(`returns the same pair as version 1.0.3 for random bytes ${name}`, () => {
      setRandomBytes(bytes)

      assert.deepEqual(pkce(), { code_verifier, code_challenge })
    })
  }

  test("returns a base64url code_verifier of 43 characters, and its base64url SHA-256 as code_challenge", () => {
    setWindow({ crypto })

    for (let i = 0; i < 1000; i++) {
      const { code_verifier, code_challenge } = pkce()

      assert.match(code_verifier, /^[A-Za-z0-9_-]{43}$/)
      assert.equal(code_challenge, createHash("sha256").update(code_verifier).digest("base64url"))
    }
  })

  test("throws outside a browser", () => {
    assert.throws(pkce, { message: "This code is only meant to run in a browser environment." })
  })
})

describe("the published package", () => {
  test("exports pkce as module.exports", () => {
    assert.equal(typeof pkce, "function")
  })

  // Coherent GT in MSFS runs nothing newer.
  test("index.js uses no syntax newer than ES2015", () => {
    assert.doesNotThrow(() => parse(readFileSync("index.js", "utf8"), { ecmaVersion: 2015 }))
  })

  // Only an ambient module with a default export type-checks `import pkce from "@navigraph/pkce"`
  // both without esModuleInterop and under node16 ESM resolution.
  test("index.d.ts declares an ambient module with a default export", () => {
    const declaration = readFileSync("index.d.ts", "utf8")

    assert.ok(declaration.startsWith('declare module "@navigraph/pkce" {'))
    assert.ok(declaration.includes("export default function pkce()"))
  })
})
