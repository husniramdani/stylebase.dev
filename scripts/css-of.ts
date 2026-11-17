import { readFileSync } from "node:fs"

/** The React file's css string: the text between the backticks of `const css = /* css *\/ \`…\`` */
export function cssOf(file: string) {
  const source = readFileSync(file, "utf8")
  const start = source.match(/const css = (?:\/\* css \*\/ )?`/)
  if (!start?.index) throw new Error(`${file}: no \`const css\``)
  const from = start.index + start[0].length
  // The closing backtick is the first one not escaped
  let to = from
  while (source[to] !== "`") to += source[to] === "\\" ? 2 : 1
  const raw = source.slice(from, to)
  if (raw.includes("${"))
    throw new Error(`${file}: the css uses \${}, which can't be copied as is`)
  // The string's value, as JavaScript reads it: \\ → \, \` → `, \$ → $
  return raw.replace(/\\(.)/g, (match, char: string) => {
    if (char === "\\" || char === "`" || char === "$") return char
    throw new Error(`${file}: the css uses the escape ${match}, which can't be copied as is`)
  })
}
