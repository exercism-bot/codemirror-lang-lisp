import {syntaxTree, LanguageSupport} from "@codemirror/language"
import {
  Completion, CompletionContext, CompletionResult, CompletionSource, snippetCompletion
} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"
import {lispLanguage} from "./lisp"
import {declaredNames, text, wordStart} from "./locals"
import {specialOperators, macros, functions, variables, constants} from "./common-lisp-symbols"

// Common Lisp support on top of the shared Lisp grammar: the standard symbols,
// snippets, and the names Common Lisp forms define without spelling them out.

const lambdaListKeywords = [
  "&optional", "&rest", "&key", "&body", "&aux", "&allow-other-keys", "&whole", "&environment"
]

const builtinOptions: readonly Completion[] = [
  ...specialOperators.map(label => ({label, type: "keyword", detail: "special operator"})),
  ...macros.map(label => ({label, type: "keyword", detail: "macro"})),
  ...functions.map(label => ({label, type: "function"})),
  ...variables.map(label => ({label, type: "variable"})),
  ...constants.map(label => ({label, type: "constant"})),
  ...lambdaListKeywords.map(label => ({label, type: "keyword", detail: "lambda list"}))
]

// Each snippet is written without its outer parentheses. After an open
// parenthesis the snippet goes in as it is, and elsewhere it gets its own.
const snippetSpecs: Array<[string, string, string]> = [
  ["defun", "function", "defun ${name} (${params})\n\t${}"],
  ["defun", "function with docstring", "defun ${name} (${params})\n\t\"${docstring}\"\n\t${}"],
  ["defmacro", "macro", "defmacro ${name} (${params})\n\t`(${})"],
  ["defgeneric", "generic function", "defgeneric ${name} (${params})"],
  ["defmethod", "method", "defmethod ${name} ((${arg} ${class}))\n\t${}"],
  ["defparameter", "global variable", "defparameter *${name}* ${value}"],
  ["defvar", "global variable", "defvar *${name}* ${value}"],
  ["defconstant", "constant", "defconstant +${name}+ ${value}"],
  ["lambda", "anonymous function", "lambda (${params})\n\t${}"],
  ["let", "local variables", "let ((${name} ${value}))\n\t${}"],
  ["let*", "sequential local variables", "let* ((${name} ${value}))\n\t${}"],
  ["flet", "local functions", "flet ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["labels", "recursive local functions", "labels ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["if", "conditional", "if ${test}\n\t${then}\n\t${else}"],
  ["when", "conditional", "when ${test}\n\t${}"],
  ["unless", "conditional", "unless ${test}\n\t${}"],
  ["cond", "conditional", "cond\n\t((${test}) ${result})\n\t(t ${default})"],
  ["case", "conditional", "case ${key}\n\t(${value} ${result})\n\t(otherwise ${default})"],
  ["loop", "loop over a list", "loop for ${item} in ${list}\n\t${collect} ${}"],
  ["loop", "loop over numbers", "loop for ${i} from ${start} below ${end}\n\t${collect} ${}"],
  ["dolist", "loop over a list", "dolist (${item} ${list})\n\t${}"],
  ["dotimes", "loop n times", "dotimes (${i} ${n})\n\t${}"],
  ["defpackage", "package", "defpackage :${name}\n\t(:use :cl)\n\t(:export #:${symbol}))\n\n(in-package :${name}"],
  ["in-package", "set the package", "in-package :${name}"],
  ["defstruct", "structure", "defstruct ${name}\n\t${slot}"],
  ["defclass", "class", "defclass ${name} (${superclass})\n\t((${slot} :initarg :${slot} :accessor ${accessor}))"],
  ["handler-case", "handle a condition", "handler-case ${form}\n\t(${error} (${e})\n\t\t${})"],
  ["multiple-value-bind", "bind several values", "multiple-value-bind (${names}) ${form}\n\t${}"]
]

// The `defpackage` snippet closes its own form and opens `in-package`, so the
// closing parenthesis added after it closes `in-package`.
const snippetsInParens = snippetSpecs.map(([label, detail, body]) =>
  snippetCompletion(body, {label, detail, type: "keyword", boost: -1}))
const snippetsWithParens = snippetSpecs.map(([label, detail, body]) =>
  snippetCompletion("(" + body + ")", {label, detail, type: "keyword", boost: -1}))

const symbolPattern = /^[^\s()\[\]{}"';`,#|]+$/

/// Completes the standard Common Lisp symbols (special operators, macros,
/// functions, variables and constants) and snippets for the common forms.
export function commonLispBuiltins(context: CompletionContext): CompletionResult | null {
  const from = wordStart(context)
  if (from == null) return null
  const afterParen = context.state.sliceDoc(from - 1, from) == "("
  return {
    from,
    options: builtinOptions.concat(afterParen ? snippetsInParens : snippetsWithParens),
    validFor: symbolPattern
  }
}

function lower(state: EditorState, node: SyntaxNode | null) {
  return node ? text(state, node).toLowerCase() : ""
}

// The parts of a list, without its brackets and comments.
function partsOf(list: SyntaxNode): SyntaxNode[] {
  const parts: SyntaxNode[] = []
  for (let child = list.firstChild; child; child = child.nextSibling) {
    if (!/^[()\[\]{}]$/.test(child.name) && child.name != "DatumComment") parts.push(child)
  }
  return parts
}

function symbolsIn(state: EditorState, node: SyntaxNode, out: string[]) {
  if (node.name == "Symbol" || node.name == "Callee") out.push(text(state, node))
  for (let child = node.firstChild; child; child = child.nextSibling) symbolsIn(state, child, out)
}

// The functions `defstruct` writes: `make-point`, `copy-point`, `point-p`
// and an accessor for each slot, named with the `:conc-name` when one is given.
function structureNames(state: EditorState, form: SyntaxNode, add: (o: Completion) => void) {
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

const accessorOptions = new Set([":accessor", ":reader", ":writer"])

// The accessors named in `defclass` and `define-condition` slots.
function classNames(state: EditorState, form: SyntaxNode, add: (o: Completion) => void) {
  syntaxTree(state).iterate({
    from: form.from,
    to: form.to,
    enter: ref => {
      if (ref.name != "Keyword" || !accessorOptions.has(lower(state, ref.node))) return
      const value = ref.node.nextSibling
      if (value?.name == "Symbol") add({label: text(state, value), type: "function", detail: "accessor"})
    }
  })
}

const loopBinders = new Set(["for", "with", "as"])

// The variables a `loop` binds with `for`, `as` and `with`, which are visible
// in that loop.
function loopNames(state: EditorState, form: SyntaxNode, pos: number, add: (o: Completion) => void) {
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

/// Completes the names declared in the file that are in scope at the cursor.
/// On top of the names the grammar marks, it offers the functions written by
/// `defstruct`, the accessors named in `defclass`, and `loop` variables.
export function commonLispLocals(context: CompletionContext): CompletionResult | null {
  const from = wordStart(context)
  if (from == null) return null
  const {state, pos} = context
  const seen = declaredNames(state, pos)
  const add = (option: Completion) => {
    if (symbolPattern.test(option.label) && !seen.has(option.label)) seen.set(option.label, option)
  }
  syntaxTree(state).iterate({
    enter: ref => {
      if (ref.name != "List") return
      const head = ref.node.firstChild?.nextSibling ?? null
      if (!head) return
      const kind = lower(state, head)
      if (head.name == "Definer" && kind == "defstruct") structureNames(state, ref.node, add)
      else if (head.name == "Definer" && (kind == "defclass" || kind == "define-condition")) classNames(state, ref.node, add)
      else if (head.name == "SpecialForm" && kind == "loop") loopNames(state, ref.node, pos, add)
    }
  })
  return {from, options: [...seen.values()], validFor: symbolPattern}
}

/// Every Common Lisp completion source: the standard symbols, snippets, and
/// the names declared in the file.
export const commonLispCompletion: readonly CompletionSource[] = [commonLispBuiltins, commonLispLocals]

/// Common Lisp language support: the shared Lisp grammar with completion for
/// Common Lisp.
export function commonLisp() {
  return new LanguageSupport(
    lispLanguage,
    commonLispCompletion.map(source => lispLanguage.data.of({autocomplete: source}))
  )
}
