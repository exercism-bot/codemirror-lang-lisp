import {Completion, CompletionSource} from "@codemirror/autocomplete"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"
import {text} from "./locals"
import {
  SnippetSpec, builtinSource, dialectSupport, eachForm, localsSource, loopNames, partsOf, structureNames
} from "./dialect"
import {specialForms, macros, functions} from "./emacs-lisp-symbols"

// Emacs Lisp support on top of the shared Lisp grammar: the built-in special
// forms, macros and functions, snippets, and the names Emacs Lisp forms
// define without the grammar marking them.

const lambdaListKeywords = ["&optional", "&rest", "&key", "&body", "&aux", "&allow-other-keys"]

const variables = [
  "most-positive-fixnum", "most-negative-fixnum", "float-pi", "float-e", "case-fold-search",
  "standard-output", "standard-input", "lexical-binding", "load-path", "inhibit-read-only",
  "print-length", "print-level", "fill-column", "tab-width", "indent-tabs-mode"
]

const builtinOptions: readonly Completion[] = [
  ...specialForms.map(label => ({label, type: "keyword", detail: "special form"})),
  ...macros.map(label => ({label, type: "keyword", detail: "macro"})),
  ...functions.map(label => ({label, type: "function"})),
  ...variables.map(label => ({label, type: "variable"})),
  ...["t", "nil"].map(label => ({label, type: "constant"})),
  ...lambdaListKeywords.map(label => ({label, type: "keyword", detail: "argument list"}))
]

// The `ert-deftest` snippet writes a test as the track's test files do.
const snippetSpecs: readonly SnippetSpec[] = [
  ["defun", "function", "defun ${name} (${params})\n\t${}"],
  ["defun", "function with docstring", "defun ${name} (${params})\n\t\"${docstring}\"\n\t${}"],
  ["defmacro", "macro", "defmacro ${name} (${params})\n\t`(${})"],
  ["cl-defun", "function with keyword arguments", "cl-defun ${name} (${params} &key ${keys})\n\t${}"],
  ["defvar", "global variable", "defvar ${name} ${value}\n\t\"${docstring}\""],
  ["defconst", "constant", "defconst ${name} ${value}\n\t\"${docstring}\""],
  ["defcustom", "user option", "defcustom ${name} ${value}\n\t\"${docstring}\"\n\t:type '${type}\n\t:group '${group}"],
  ["lambda", "anonymous function", "lambda (${params})\n\t${}"],
  ["let", "local variables", "let ((${name} ${value}))\n\t${}"],
  ["let*", "sequential local variables", "let* ((${name} ${value}))\n\t${}"],
  ["if-let*", "bind and test", "if-let* ((${name} ${value}))\n\t${then}\n\t${else}"],
  ["when-let*", "bind and test", "when-let* ((${name} ${value}))\n\t${}"],
  ["cl-flet", "local functions", "cl-flet ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["cl-labels", "recursive local functions", "cl-labels ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["if", "conditional", "if ${test}\n\t${then}\n\t${else}"],
  ["when", "conditional", "when ${test}\n\t${}"],
  ["unless", "conditional", "unless ${test}\n\t${}"],
  ["cond", "conditional", "cond\n\t((${test}) ${result})\n\t(t ${default})"],
  ["pcase", "pattern match", "pcase ${value}\n\t(${pattern} ${result})\n\t(_ ${default})"],
  ["cl-case", "conditional", "cl-case ${key}\n\t(${value} ${result})\n\t(t ${default})"],
  ["while", "loop while a test holds", "while ${test}\n\t${}"],
  ["dolist", "loop over a list", "dolist (${item} ${list})\n\t${}"],
  ["dotimes", "loop n times", "dotimes (${i} ${n})\n\t${}"],
  ["cl-loop", "loop over a list", "cl-loop for ${item} in ${list}\n\t${collect} ${}"],
  ["cl-loop", "loop over numbers", "cl-loop for ${i} from ${start} below ${end}\n\t${collect} ${}"],
  ["cl-defstruct", "structure", "cl-defstruct ${name}\n\t${slot}"],
  ["condition-case", "handle an error", "condition-case ${err}\n\t\t${form}\n\t(${error} ${})"],
  ["with-temp-buffer", "work in a scratch buffer", "with-temp-buffer\n\t(insert ${text})\n\t${}"],
  ["ert-deftest", "test", "ert-deftest ${name} ()\n\t(should (equal ${expected} ${actual}))"],
  ["provide", "provide a feature", "provide '${feature}"],
  ["require", "load a feature", "require '${feature}"]
]

/// Completes the built-in Emacs Lisp special forms, macros, functions and
/// variables, and snippets for the common forms.
export const emacsLispBuiltins: CompletionSource = builtinSource(builtinOptions, snippetSpecs)

// `(defalias 'name ...)` and `(defalias #'name ...)` define a function.
function aliasName(state: EditorState, form: SyntaxNode, add: (o: Completion) => void) {
  const name = partsOf(form)[1]
  const symbol = name?.name == "Quoted" ? name.lastChild : null
  if (symbol?.name == "Symbol") add({label: text(state, symbol), type: "function", detail: "alias"})
}

// `(condition-case err body handlers...)` binds `err` in the handlers.
function errorName(state: EditorState, form: SyntaxNode, pos: number, add: (o: Completion) => void) {
  if (pos <= form.from || pos >= form.to) return
  const name = partsOf(form)[1]
  if (name?.name == "Symbol" && !(name.from <= pos && name.to >= pos) && text(state, name) != "nil")
    add({label: text(state, name), type: "variable", boost: 1})
}

/// Completes the names declared in the file that are in scope at the cursor.
/// On top of the names the grammar marks, it offers the functions written by
/// `cl-defstruct`, functions named by `defalias`, `cl-loop` variables and
/// the error variable of `condition-case`.
export const emacsLispLocals: CompletionSource = localsSource((state, pos, add) => {
  eachForm(state, (form, head, kind) => {
    if (head.name == "Definer" && kind == "cl-defstruct") structureNames(state, form, add)
    else if (head.name == "SpecialForm" && kind == "cl-loop") loopNames(state, form, pos, add)
    else if (head.name == "SpecialForm" && kind == "condition-case") errorName(state, form, pos, add)
    else if (head.name == "Callee" && kind == "defalias") aliasName(state, form, add)
  })
})

/// Every Emacs Lisp completion source: the built-ins, snippets, and the names
/// declared in the file.
export const emacsLispCompletion: readonly CompletionSource[] = [emacsLispBuiltins, emacsLispLocals]

/// Emacs Lisp language support: the shared Lisp grammar with completion for
/// Emacs Lisp.
export function emacsLisp() {
  return dialectSupport(emacsLispCompletion)
}
