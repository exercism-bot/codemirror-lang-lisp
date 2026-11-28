import {syntaxTree} from "@codemirror/language"
import {Completion, CompletionContext, CompletionResult} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"

// Names declared in the file, found in the syntax tree. Nothing here is
// specific to one dialect, so every Lisp built on this grammar can use it.

/// A symbol as it is typed. `#'` and `'` before it are not part of it, so
/// `#'ma` completes `ma`.
export const symbolBefore = /[^\s()\[\]{}"';`,#|]+$/

const symbolPattern = /^[^\s()\[\]{}"';`,#|]+$/

// Nothing is offered while the cursor is in one of these. `Definition` and
// `LocalName` are new names being typed.
const dontComplete = new Set([
  "String", "Comment", "Char", "Number", "Keyword", "Boolean", "LangLine",
  "Definition", "LocalName", "DatumComment"
])

/// True when the cursor sits somewhere a symbol can be completed.
export function canComplete(context: CompletionContext): boolean {
  for (let node: SyntaxNode | null = syntaxTree(context.state).resolveInner(context.pos, -1); node; node = node.parent) {
    if (dontComplete.has(node.name)) return false
  }
  return true
}

/// The start of the symbol being typed, or null when nothing should be
/// offered. An explicit request (Ctrl-Space) on empty text offers everything.
export function wordStart(context: CompletionContext): number | null {
  if (!canComplete(context)) return null
  const word = context.matchBefore(symbolBefore)
  if (word) return word.from
  return context.explicit ? context.pos : null
}

/// The completion type and detail for a name given by each defining form.
export const definitionTypes: Record<string, {type: string, detail?: string}> = {
  defun: {type: "function"},
  defgeneric: {type: "function", detail: "generic function"},
  defmethod: {type: "function", detail: "method"},
  defmacro: {type: "function", detail: "macro"},
  defvar: {type: "variable"},
  defparameter: {type: "variable"},
  defconstant: {type: "constant"},
  defstruct: {type: "class", detail: "structure"},
  defclass: {type: "class"},
  deftype: {type: "type"},
  "define-condition": {type: "class", detail: "condition"},
  defsetf: {type: "function"},
  "define-modify-macro": {type: "function", detail: "macro"},
  // Emacs Lisp
  defsubst: {type: "function"},
  "cl-defun": {type: "function"},
  "cl-defsubst": {type: "function"},
  "cl-defmacro": {type: "function", detail: "macro"},
  "cl-defgeneric": {type: "function", detail: "generic function"},
  "cl-defmethod": {type: "function", detail: "method"},
  "named-let": {type: "function", detail: "named let"},
  defconst: {type: "constant"},
  defcustom: {type: "variable", detail: "user option"},
  "defvar-local": {type: "variable"},
  defgroup: {type: "constant", detail: "custom group"},
  defface: {type: "constant", detail: "face"},
  "cl-defstruct": {type: "class", detail: "structure"},
  "define-minor-mode": {type: "function", detail: "minor mode"},
  "define-derived-mode": {type: "function", detail: "major mode"},
  // LFE
  "match-lambda": {type: "function"},
  defmodule: {type: "namespace", detail: "module"},
  defrecord: {type: "class", detail: "record"}
}

// `Patterns` holds the patterns of an LFE clause, and the names in them are
// visible in that clause.
const bindingLists = new Set(["Bindings", "IterationBindings", "FunctionBindings", "Patterns"])

/// The text of a node.
export function text(state: EditorState, node: SyntaxNode) {
  return state.sliceDoc(node.from, node.to)
}

/// The form a local name is visible in: the whole form that binds it.
/// `(let ((x 1)) ...)` makes `x` visible in the `let`, and the parameters of
/// a local function in `flet` are visible in that function.
function scopeOf(name: SyntaxNode): SyntaxNode | null {
  if (name.parent?.name == "FunctionBinding") return name.parent.parent?.parent ?? null
  for (let node = name.parent; node; node = node.parent) {
    if (bindingLists.has(node.name)) return node.parent
  }
  return null
}

function addOption(seen: Map<string, Completion>, option: Completion) {
  // `_` matches anything in an LFE pattern and binds nothing.
  if (!symbolPattern.test(option.label) || option.label.startsWith("&") || option.label == "_") return
  if (!seen.has(option.label)) seen.set(option.label, option)
}

/// Every name declared in the file that is visible at `pos`: names given by
/// `defun`, `defvar` and the like anywhere in the file, and names bound by
/// `let`, parameter lists and the other binding forms around `pos`. The name
/// under the cursor itself is left out.
export function declaredNames(state: EditorState, pos: number): Map<string, Completion> {
  const seen = new Map<string, Completion>()
  syntaxTree(state).iterate({
    enter: ref => {
      if (ref.from <= pos && ref.to >= pos && (ref.name == "Definition" || ref.name == "LocalName")) return
      if (ref.name == "Definition") {
        const head = ref.node.prevSibling
        const kind = head ? text(state, head).toLowerCase() : ""
        const info = definitionTypes[kind] ?? {type: "variable"}
        addOption(seen, {label: text(state, ref.node), ...info})
      } else if (ref.name == "LocalName") {
        const scope = scopeOf(ref.node)
        if (!scope || pos <= scope.from || pos >= scope.to) return
        const type = ref.node.parent?.name == "FunctionBinding" ? "function" : "variable"
        addOption(seen, {label: text(state, ref.node), type, boost: 1})
      }
    }
  })
  return seen
}

/// Completes the names declared in the file that are in scope at the cursor.
export function localCompletionSource(context: CompletionContext): CompletionResult | null {
  const from = wordStart(context)
  if (from == null) return null
  const options = [...declaredNames(context.state, context.pos).values()]
  return {from, options, validFor: symbolPattern}
}
