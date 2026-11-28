import {syntaxTree} from "@codemirror/language"
import {Completion, CompletionSource} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"
import {text} from "./locals"
import {
  SnippetSpec, builtinSource, dialectSupport, eachForm, localsSource, loopNames, lower, structureNames
} from "./dialect"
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

// The `defpackage` snippet closes its own form and opens `in-package`, so the
// closing parenthesis added after it closes `in-package`.
const snippetSpecs: readonly SnippetSpec[] = [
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

/// Completes the standard Common Lisp symbols (special operators, macros,
/// functions, variables and constants) and snippets for the common forms.
export const commonLispBuiltins: CompletionSource = builtinSource(builtinOptions, snippetSpecs)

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

/// Completes the names declared in the file that are in scope at the cursor.
/// On top of the names the grammar marks, it offers the functions written by
/// `defstruct`, the accessors named in `defclass`, and `loop` variables.
export const commonLispLocals: CompletionSource = localsSource((state, pos, add) => {
  eachForm(state, (form, head, kind) => {
    if (head.name == "Definer" && kind == "defstruct") structureNames(state, form, add)
    else if (head.name == "Definer" && (kind == "defclass" || kind == "define-condition")) classNames(state, form, add)
    else if (head.name == "SpecialForm" && kind == "loop") loopNames(state, form, pos, add)
  })
})

/// Every Common Lisp completion source: the standard symbols, snippets, and
/// the names declared in the file.
export const commonLispCompletion: readonly CompletionSource[] = [commonLispBuiltins, commonLispLocals]

/// Common Lisp language support: the shared Lisp grammar with completion for
/// Common Lisp.
export function commonLisp() {
  return dialectSupport(commonLispCompletion)
}
