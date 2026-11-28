import {test} from "node:test"
import assert from "node:assert"
import {emacsLisp} from "../dist/index.js"
import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import type {CompletionResult, CompletionSource} from "@codemirror/autocomplete"

// The cursor is where the `|` is. The helper finishes the parse before
// completing, because under load `EditorState.create` may leave it half done.
function complete(doc: string, explicit = false) {
  const pos = doc.indexOf("|")
  const text = doc.slice(0, pos) + doc.slice(pos + 1)
  let state = EditorState.create({doc: text, extensions: [emacsLisp()]})
  ensureSyntaxTree(state, text.length, 5000)
  state = state.update({}).state
  const context = new CompletionContext(state, pos, explicit)
  const sources = state.languageDataAt<CompletionSource>("autocomplete", pos)
  const results = sources.map(source => source(context) as CompletionResult | null).filter(r => r)
  return results.flatMap(r => r!.options.map(o => ({...o, from: r!.from})))
}

function labels(doc: string, explicit = false) {
  return complete(doc, explicit).map(o => o.label)
}

test("built-in Emacs Lisp names are offered", () => {
  const options = complete("(seq-|")
  const byLabel = (label: string) => options.find(o => o.label == label)
  assert.equal(byLabel("seq-filter")?.type, "function")
  assert.equal(byLabel("seq-filter")?.from, 1)
  const more = complete("(s|")
  assert.equal(more.find(o => o.label == "string-join")?.type, "function")
  assert.equal(more.find(o => o.label == "setq")?.detail, "special form")
  assert.equal(complete("(p|").find(o => o.label == "pcase")?.detail, "macro")
  assert.ok(labels("(cl-|").includes("cl-reduce"))
  assert.ok(labels("(def|").includes("defcustom"))
  assert.ok(!labels("(def|").includes("defparameter"))
})

test("a function quote completes the name after it", () => {
  assert.ok(complete("(mapcar #'up|").some(o => o.label == "upcase" && o.from == 10))
})

test("snippets are offered, without parentheses after an open one", () => {
  const inParens = complete("(ert|").find(o => o.label == "ert-deftest" && o.detail == "test")
  const bare = complete("ert|").find(o => o.label == "ert-deftest" && o.detail == "test")
  assert.ok(inParens && bare)
  assert.notEqual(inParens!.apply, bare!.apply)
})

test("names defined in the file are offered everywhere", () => {
  const found = complete(`(defconst max-size 10)
(defcustom greeting "hi" "The greeting." :type 'string)
(defun square (n) (* n n))
(cl-defun area (w &key (h 1)) (* w h))
(defalias 'sq #'square)
(defun main () (m|))`)
  const byLabel = (label: string) => found.find(o => o.label == label)
  assert.equal(byLabel("max-size")?.type, "constant")
  assert.equal(byLabel("greeting")?.type, "variable")
  assert.equal(byLabel("square")?.type, "function")
  assert.equal(byLabel("area")?.type, "function")
  assert.equal(byLabel("sq")?.detail, "alias")
})

test("parameters and local variables are offered only in their form", () => {
  const doc = "(cl-defun area (width &key (height 1)) (* w|))\n(defun other () x)"
  assert.ok(labels(doc).includes("width"))
  assert.ok(labels(doc).includes("height"))
  assert.ok(!labels("(defun area (width) width)\n(defun other () (w|))").includes("width"))
  assert.ok(labels("(when-let* ((first (car xs))) (f|))").includes("first"))
  assert.ok(labels("(seq-let (a b) pair (+ a|))").includes("a"))
  const dolist = labels("(dolist (item items) (i|))")
  assert.ok(dolist.includes("item"))
  assert.ok(!dolist.includes("items"))
})

test("cl-labels and cl-flet functions are offered in the form", () => {
  const found = complete("(cl-labels ((walk (n) (walk n))) (w|))")
  assert.equal(found.find(o => o.label == "walk")?.type, "function")
  assert.ok(labels("(cl-flet ((twice (x) (* 2 x|))) 1)").includes("x"))
})

test("cl-loop variables and the condition-case variable are in scope", () => {
  const loop = labels("(cl-loop for word in words collect (w|))")
  assert.ok(loop.includes("word"))
  assert.ok(!labels("(cl-loop for word in words collect word)\n(w|)").includes("word"))
  assert.ok(labels("(condition-case err (f) (error (message \"%s\" e|)))").includes("err"))
  assert.ok(!labels("(condition-case err (f) (error err))\n(e|)").includes("err"))
})

test("cl-defstruct defines its functions", () => {
  const found = labels("(cl-defstruct point x y)\n(p|)")
  for (const name of ["make-point", "copy-point", "point-p", "point-x", "point-y"])
    assert.ok(found.includes(name), name)
})

test("nothing is offered in strings, comments, characters or new names", () => {
  assert.equal(complete('(message "ma|")').length, 0)
  assert.equal(complete(";; ma|").length, 0)
  assert.equal(complete("(list ?a|)").length, 0)
  assert.equal(complete("(f :ma|)").length, 0)
  assert.equal(complete("(defun ma|").length, 0)
  assert.equal(complete("(let ((ma| 1)))").length, 0)
})

test("an explicit request on empty text offers everything", () => {
  assert.equal(complete("(f |)").length, 0)
  assert.ok(labels("(f |)", true).includes("mapcar"))
})
