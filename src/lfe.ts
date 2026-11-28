import {
  Completion, CompletionContext, CompletionResult, CompletionSource
} from "@codemirror/autocomplete"
import {syntaxTree} from "@codemirror/language"
import {EditorState} from "@codemirror/state"
import {SyntaxNode} from "@lezer/common"
import {lispLanguage} from "./lisp"
import {canComplete, text} from "./locals"
import {SnippetSpec, builtinSource, dialectSupport, eachForm, headOf, localsSource, lower, partsOf} from "./dialect"
import {bifs, moduleFunctions} from "./lfe-symbols"

// Lisp Flavoured Erlang support on top of the shared Lisp grammar. LFE turns
// on the grammar's `lfe` dialect, which reads `defun`, `defmacro`,
// `match-lambda`, `flet` and `fletrec` written as pattern-matching clauses.
// Completion offers LFE's forms, the Erlang BIFs, the functions of the common
// Erlang modules after `lists:` and the like, snippets, and the names bound in
// the file, including the variables in patterns.

/// The shared Lisp language with the grammar's `lfe` dialect turned on.
export const lfeLanguage = lispLanguage.configure({dialect: "lfe"}, "lfe")

// LFE's core forms and the macros that ship with it.
const coreForms = [
  "quote", "cons", "car", "cdr", "list", "tuple", "binary", "map", "lambda", "match-lambda",
  "let", "let-function", "letrec-function", "let-macro", "progn", "if", "case", "receive",
  "catch", "try", "funcall", "call", "after", "when", "eval-when-compile", "define-module",
  "define-function", "define-macro", "define-record", "tref", "tset", "mref", "mset", "mupd",
  "map-get", "map-set", "map-update", "map-remove"
]

const macros = [
  "defmodule", "defun", "defmacro", "defsyntax", "defrecord", "defstruct", "deftype",
  "defopaque", "defspec", "let*", "flet", "flet*", "fletrec", "macrolet", "syntaxlet",
  "cond", "andalso", "orelse", "fun", "lc", "list-comp", "bc", "binary-comp", "qlc",
  "match-spec", "do", "list*", "++", "++*", ":", "?", "caar", "cadr", "cdar", "cddr",
  "backquote", "include-file", "include-lib", "export", "import", "from", "rename"
]

// Erlang's operators, which LFE writes as functions.
const operators = [
  "+", "-", "*", "/", "==", "/=", "=:=", "=/=", "<", ">", "=<", ">=", "and", "or", "not",
  "xor", "band", "bor", "bxor", "bnot", "bsl", "bsr", "div", "rem", "!"
]

const constants = ["true", "false", "undefined", "ok", "error"]

// `"foldl/3"` becomes `foldl` with its arities as the detail.
function functionOptions(entries: readonly string[], detail = ""): Completion[] {
  return entries.map(entry => {
    const [label, ...arities] = entry.split("/")
    return {label, type: "function", detail: (detail ? detail + " " : "") + "/" + arities.join("/")}
  })
}

const builtinOptions: readonly Completion[] = [
  ...coreForms.map(label => ({label, type: "keyword", detail: "core form"})),
  ...macros.map(label => ({label, type: "keyword", detail: "macro"})),
  ...functionOptions(bifs),
  ...operators.map(label => ({label, type: "function", detail: "operator"})),
  ...constants.map(label => ({label, type: "constant"})),
  ...Object.keys(moduleFunctions).map(label => ({label, type: "namespace", detail: "module"}))
]

const snippetSpecs: readonly SnippetSpec[] = [
  ["defmodule", "module", "defmodule ${name}\n\t(export (${function} ${arity})))"],
  ["defun", "function", "defun ${name} (${params})\n\t${}"],
  ["defun", "function with clauses", "defun ${name}\n\t((${pattern}) ${result})\n\t((${pattern}) ${})"],
  ["defun", "function with a guard", "defun ${name}\n\t((${pattern}) (when ${guard})\n\t\t${})\n\t((${pattern}) ${})"],
  ["defmacro", "macro", "defmacro ${name} (${params})\n\t`(${})"],
  ["defrecord", "record", "defrecord ${name}\n\t${field}"],
  ["lambda", "anonymous function", "lambda (${params})\n\t${}"],
  ["match-lambda", "anonymous function with clauses", "match-lambda\n\t((${pattern}) ${result})\n\t((${pattern}) ${})"],
  ["let", "local variables", "let ((${name} ${value}))\n\t${}"],
  ["let*", "sequential local variables", "let* ((${name} ${value}))\n\t${}"],
  ["flet", "local functions", "flet ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["fletrec", "recursive local functions", "fletrec ((${name} (${params})\n\t\t${}))\n\t${}"],
  ["if", "conditional", "if ${test}\n\t${then}\n\t${else}"],
  ["cond", "conditional", "cond\n\t(${test} ${result})\n\t('true ${default})"],
  ["case", "pattern match", "case ${value}\n\t(${pattern} ${result})\n\t(_ ${default})"],
  ["receive", "receive a message", "receive\n\t(${pattern} ${})\n\t(after ${timeout} ${timedOut})"],
  ["try", "handle an exception", "try ${expression}\n\t(catch\n\t\t((tuple ${class} ${reason} ${stack}) ${})))"],
  ["lc", "list comprehension", "lc ((<- ${item} ${list}))\n\t${}"],
  ["fun", "function reference", "fun ${name} ${arity}"]
]

/// Completes LFE's core forms and macros, the Erlang BIFs and operators, the
/// common module names, and snippets for the common forms.
export const lfeBuiltins: CompletionSource = builtinSource(builtinOptions, snippetSpecs)

const moduleOptions: Record<string, readonly Completion[]> = Object.create(null)
for (const module in moduleFunctions) moduleOptions[module] = functionOptions(moduleFunctions[module], module)

const functionName = /^[^\s()\[\]{}"';`,#|:]*$/

/// Completes the functions of an Erlang module, after `lists:` in
/// `(lists:foldl ...)` and after the module name in `(: lists foldl ...)`.
export const lfeModuleFunctions: CompletionSource = (context: CompletionContext): CompletionResult | null => {
  if (!canComplete(context)) return null
  const qualified = context.matchBefore(/[a-z][\w@]*:[^\s()\[\]{}"';`,#|:]*$/)
  if (qualified) {
    const colon = qualified.text.indexOf(":")
    const options = moduleOptions[qualified.text.slice(0, colon)]
    return options ? {from: qualified.from + colon + 1, options, validFor: functionName} : null
  }
  const spaced = context.matchBefore(/\(:\s+[a-z][\w@]*\s+[^\s()\[\]{}"';`,#|:]*$/)
  if (spaced) {
    const [, module, name] = /^\(:\s+([a-z][\w@]*)\s+(.*)$/.exec(spaced.text)!
    const options = moduleOptions[module]
    return options ? {from: context.pos - name.length, options, validFor: functionName} : null
  }
  return null
}

const contains = (node: SyntaxNode, pos: number) => pos > node.from && pos < node.to
const touches = (node: SyntaxNode, pos: number) => pos >= node.from && pos <= node.to

// The heads of patterns that build a value rather than name one.
const constructors = new Set(["cons", "list", "tuple", "binary", "map", "=", "list*"])

/// The variables a pattern binds. A bare name binds itself, apart from `_`. In
/// a list the head is a constructor, such as `cons` or `tuple`, or a record
/// matcher such as `match-person`, and the rest are patterns. In a
/// backquoted pattern only the names after `,` bind.
export function patternNames(state: EditorState, node: SyntaxNode, out: string[], quasi = false) {
  switch (node.name) {
    case "Symbol": case "Callee": case "LocalName":
      if (!quasi && text(state, node) != "_") out.push(text(state, node))
      return
    case "Quoted": {
      const mark = node.firstChild, inner = node.lastChild
      if (!mark || !inner || mark == inner) return
      const quote = text(state, mark)
      if (quote == "`") patternNames(state, inner, out, true)
      else if (quote == "," || quote == ",@") patternNames(state, inner, out, false)
      return
    }
    case "Vector": case "Patterns":
      for (const part of partsOf(node)) patternNames(state, part, out, quasi)
      return
    case "List": case "PatternList": case "Brackets": case "BoundList": {
      const parts = partsOf(node)
      if (quasi) {
        for (const part of parts) patternNames(state, part, out, true)
        return
      }
      const head = parts[0] ? lower(state, parts[0]) : ""
      if (head == "binary") {
        // `(binary (size (size 8)) (rest binary))`: the first part of each
        // segment is the pattern, and the rest says how to read it.
        for (const segment of parts.slice(1)) {
          const pattern = segment.name == "List" || segment.name == "PatternList" ? partsOf(segment)[0] : segment
          if (pattern) patternNames(state, pattern, out, false)
        }
        return
      }
      if (head == "map") {
        // `(map key value ...)` binds only the values.
        for (let i = 2; i < parts.length; i += 2) patternNames(state, parts[i], out, false)
        return
      }
      const isConstructor = constructors.has(head) || head.startsWith("match-")
      for (const part of parts.slice(isConstructor ? 1 : 0)) patternNames(state, part, out, false)
      return
    }
  }
}

function addVariables(names: string[], add: (o: Completion) => void) {
  for (const label of names) add({label, type: "variable", boost: 1})
}

// `(case value (pattern body...) ...)`, and the same clauses in `receive` and
// in the `catch` of `try`. A clause's variables are visible in its body.
function clauseNames(state: EditorState, clauses: readonly SyntaxNode[], pos: number, add: (o: Completion) => void) {
  for (const clause of clauses) {
    if (!contains(clause, pos) || (clause.name != "List" && clause.name != "Brackets")) continue
    const pattern = partsOf(clause)[0]
    if (!pattern || touches(pattern, pos) || lower(state, pattern) == "after") continue
    const names: string[] = []
    patternNames(state, pattern, names)
    addVariables(names, add)
  }
}

// `(let ((pattern value) ...) body)`: the names bound by patterns that the
// grammar sees as lists, such as `(tuple a b)` or `` `#(,a ,b) ``.
function letNames(state: EditorState, form: SyntaxNode, pos: number, add: (o: Completion) => void) {
  const bindings = form.getChild("Bindings")
  if (!bindings) return
  for (const binding of partsOf(bindings)) {
    if (binding.name != "BoundList") continue
    const pattern = partsOf(binding)[0]
    if (!pattern || pattern.name == "LocalName" || touches(pattern, pos)) continue
    const names: string[] = []
    patternNames(state, pattern, names)
    addVariables(names, add)
  }
}

// `(lc ((<- x xs) (<= (binary (b (size 8))) bin) guard) body)`: the
// generators bind their patterns in the rest of the comprehension.
function comprehensionNames(state: EditorState, form: SyntaxNode, pos: number, add: (o: Completion) => void) {
  const qualifiers = partsOf(form)[1]
  if (!qualifiers || qualifiers.name != "List") return
  for (const qualifier of partsOf(qualifiers)) {
    if (qualifier.name != "List") continue
    const [arrow, pattern] = partsOf(qualifier)
    if (!arrow || !pattern || !["<-", "<="].includes(text(state, arrow)) || touches(pattern, pos)) continue
    const names: string[] = []
    patternNames(state, pattern, names)
    addVariables(names, add)
  }
}

// The names in a clause's patterns that the grammar leaves as symbols, such
// as `v` in `` (`#(ok ,v) v) ``.
function clausePatternNames(state: EditorState, clause: SyntaxNode, pos: number, add: (o: Completion) => void) {
  const patterns = clause.getChild("Patterns")
  if (!patterns || touches(patterns, pos)) return
  const names: string[] = []
  patternNames(state, patterns, names)
  addVariables(names, add)
}

// `(defrecord person name (age 0))` writes `make-person`, `is-person`,
// `match-person`, `update-person`, and `person-name` and `set-person-name`
// for each field.
function recordNames(state: EditorState, form: SyntaxNode, add: (o: Completion) => void) {
  const parts = partsOf(form).slice(1)
  if (!parts.length || parts[0].name != "Definition") return
  const name = text(state, parts[0])
  add({label: "make-" + name, type: "function", detail: "constructor"})
  add({label: "is-" + name, type: "function"})
  add({label: "match-" + name, type: "function", detail: "pattern"})
  add({label: "update-" + name, type: "function"})
  for (const field of parts.slice(1)) {
    const fieldName = field.name == "Symbol" ? field : field.name == "List" ? headOf(field) : null
    if (!fieldName || (fieldName.name != "Symbol" && fieldName.name != "Callee")) continue
    const label = text(state, fieldName)
    add({label: name + "-" + label, type: "function", detail: "field"})
    add({label: "set-" + name + "-" + label, type: "function", detail: "field"})
  }
}

const clauseForms = new Set(["case", "receive"])
const comprehensions = new Set(["lc", "list-comp", "bc", "binary-comp"])

/// Completes the names declared in the file that are in scope at the cursor.
/// On top of the names the grammar marks, it offers the variables bound by
/// patterns in clauses, `case`, `receive`, `try`, `let` and comprehensions,
/// and the functions written by `defrecord`.
export const lfeLocals: CompletionSource = localsSource((state, pos, add) => {
  eachForm(state, (form, head, kind) => {
    if (head.name == "Definer" && kind == "defrecord") recordNames(state, form, add)
    if (!contains(form, pos)) return
    if (head.name == "SpecialForm" && clauseForms.has(kind)) {
      clauseNames(state, partsOf(form).slice(kind == "case" ? 2 : 1), pos, add)
    } else if (head.name == "SpecialForm" && kind == "catch" && form.parent && lower(state, headOf(form.parent)) == "try") {
      clauseNames(state, partsOf(form).slice(1), pos, add)
    } else if (head.name == "Binder" && (kind == "let" || kind == "let*")) {
      letNames(state, form, pos, add)
    } else if (head.name == "SpecialForm" && comprehensions.has(kind)) {
      comprehensionNames(state, form, pos, add)
    }
  })
  // The clauses of `defun`, `match-lambda` and `fletrec` around the cursor.
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, -1); node; node = node.parent) {
    if (node.name == "Clause") clausePatternNames(state, node, pos, add)
  }
})

/// Every LFE completion source: the built-ins, the functions of Erlang
/// modules, snippets, and the names declared in the file.
export const lfeCompletion: readonly CompletionSource[] = [lfeBuiltins, lfeModuleFunctions, lfeLocals]

/// Lisp Flavoured Erlang language support: the shared Lisp grammar in its
/// `lfe` dialect, with completion for LFE.
export function lfe() {
  return dialectSupport(lfeCompletion, lfeLanguage)
}
