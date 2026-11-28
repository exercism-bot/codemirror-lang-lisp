import {syntaxTree, LanguageSupport, LRLanguage} from "@codemirror/language"
import {
  Completion, CompletionContext, CompletionResult, CompletionSource, snippetCompletion
} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"
import {lispLanguage} from "./lisp"
import {declaredNames, text, wordStart} from "./locals"

// Building blocks for the dialect entry points, such as `commonLisp()` and
// `emacsLisp()`. A new dialect gives its built-in names and snippets to
// `builtinSource`, picks the extra local names it needs from the helpers
// below, and wraps its sources with `dialectSupport`.

/// The characters a completed symbol may contain.
export const symbolPattern = /^[^\s()\[\]{}"';`,#|]+$/

/// A snippet as `[label, detail, body]`. The body is written without its outer
/// parentheses. After an open parenthesis the snippet goes in as it is, and
/// elsewhere it gets its own.
export type SnippetSpec = [string, string, string]

/// A completion source for a dialect's built-in names and its snippets.
export function builtinSource(options: readonly Completion[], snippets: readonly SnippetSpec[]): CompletionSource {
  const inParens = snippets.map(([label, detail, body]) =>
    snippetCompletion(body, {label, detail, type: "keyword", boost: -1}))
  const withParens = snippets.map(([label, detail, body]) =>
    snippetCompletion("(" + body + ")", {label, detail, type: "keyword", boost: -1}))
  const afterParen = options.concat(inParens), bare = options.concat(withParens)
  return (context: CompletionContext): CompletionResult | null => {
    const from = wordStart(context)
    if (from == null) return null
    const open = context.state.sliceDoc(from - 1, from) == "("
    return {from, options: open ? afterParen : bare, validFor: symbolPattern}
  }
}

/// A completion source for the names declared in the file that are in scope
/// at the cursor. `extra` may add the names a dialect's forms define without
/// the grammar marking them, such as the functions written by `defstruct`.
export function localsSource(
  extra: (state: EditorState, pos: number, add: (option: Completion) => void) => void
): CompletionSource {
  return (context: CompletionContext): CompletionResult | null => {
    const from = wordStart(context)
    if (from == null) return null
    const {state, pos} = context
    const seen = declaredNames(state, pos)
    extra(state, pos, option => {
      if (symbolPattern.test(option.label) && !seen.has(option.label)) seen.set(option.label, option)
    })
    return {from, options: [...seen.values()], validFor: symbolPattern}
  }
}

/// Language support for a dialect: the shared grammar with the dialect's
/// completion sources. A dialect that reads some forms differently, such as
/// LFE, passes the language configured with its grammar dialect.
export function dialectSupport(sources: readonly CompletionSource[], language: LRLanguage = lispLanguage) {
  return new LanguageSupport(
    language,
    sources.map(source => language.data.of({autocomplete: source}))
  )
}

/// The lower-case text of a node, or "" for none.
export function lower(state: EditorState, node: SyntaxNode | null) {
  return node ? text(state, node).toLowerCase() : ""
}

/// The parts of a list, without its brackets and comments.
export function partsOf(list: SyntaxNode): SyntaxNode[] {
  const parts: SyntaxNode[] = []
  for (let child = list.firstChild; child; child = child.nextSibling) {
    if (!/^[()\[\]{}]$/.test(child.name) && child.name != "DatumComment") parts.push(child)
  }
  return parts
}

/// The head of a list, the part after its open bracket.
export function headOf(list: SyntaxNode): SyntaxNode | null {
  return list.firstChild?.nextSibling ?? null
}

/// Every symbol inside a node, at any depth.
export function symbolsIn(state: EditorState, node: SyntaxNode, out: string[]) {
  if (node.name == "Symbol" || node.name == "Callee") out.push(text(state, node))
  for (let child = node.firstChild; child; child = child.nextSibling) symbolsIn(state, child, out)
}

/// The functions a structure definition writes, for Common Lisp's
/// `defstruct` and Emacs Lisp's `cl-defstruct`: `make-point`, `copy-point`,
/// `point-p` and an accessor for each slot, named with the `:conc-name` when
/// one is given.
export function structureNames(state: EditorState, form: SyntaxNode, add: (o: Completion) => void) {
  const parts = partsOf(form).slice(1)
  if (!parts.length) return
  let name = "", concName: string | null = null
  const head = parts[0]
  if (head.name == "Definition") {
    name = text(state, head)
  } else if (head.name == "List") {
    const options = partsOf(head)
    if (!options.length) return
    name = text(state, options[0])
    for (const option of options.slice(1)) {
      if (option.name != "List") continue
      const [key, value] = partsOf(option)
      if (lower(state, key) != ":conc-name") continue
      concName = !value || lower(state, value) == "nil" ? "" : text(state, value).replace(/^#?:/, "")
    }
  } else {
    return
  }
  const prefix = concName ?? name + "-"
  add({label: "make-" + name, type: "function", detail: "constructor"})
  add({label: "copy-" + name, type: "function"})
  add({label: name + "-p", type: "function"})
  for (const slot of parts.slice(1)) {
    const slotName = slot.name == "Symbol" ? slot : slot.name == "List" ? partsOf(slot)[0] : null
    if (slotName && (slotName.name == "Symbol" || slotName.name == "Callee"))
      add({label: prefix + text(state, slotName), type: "function", detail: "accessor"})
  }
}

const loopBinders = new Set(["for", "with", "as"])

/// The variables a `loop` (or Emacs Lisp's `cl-loop`) binds with `for`, `as`
/// and `with`, which are visible in that loop.
export function loopNames(state: EditorState, form: SyntaxNode, pos: number, add: (o: Completion) => void) {
  if (pos <= form.from || pos >= form.to) return
  const parts = partsOf(form)
  for (let i = 1; i < parts.length - 1; i++) {
    if (!loopBinders.has(lower(state, parts[i]))) continue
    const bound = parts[i + 1]
    if (bound.from <= pos && bound.to >= pos) continue
    const names: string[] = []
    symbolsIn(state, bound, names)
    for (const label of names) add({label, type: "variable", boost: 1})
  }
}

/// Calls `visit` with every list in the file and its lower-case head.
export function eachForm(state: EditorState, visit: (form: SyntaxNode, head: SyntaxNode, kind: string) => void) {
  syntaxTree(state).iterate({
    enter: ref => {
      if (ref.name != "List") return
      const head = headOf(ref.node)
      if (head) visit(ref.node, head, lower(state, head))
    }
  })
}
