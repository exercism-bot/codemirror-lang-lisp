import {test} from "node:test"
import assert from "node:assert"
import {commonLisp, lisp} from "../dist/index.js"
import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import type {CompletionResult, CompletionSource} from "@codemirror/autocomplete"

// The cursor is where the `|` is. `EditorState.create` parses for a short time
// only, so under load a test could see a half-parsed tree. The helper finishes
// the parse and then takes the updated state, because `ensureSyntaxTree` alone
// does not change the tree that `syntaxTree(state)` returns.
function stateFor(doc: string, support = commonLisp()) {
  const pos = doc.indexOf("|")
  const text = doc.slice(0, pos) + doc.slice(pos + 1)
  let state = EditorState.create({doc: text, extensions: [support]})
  ensureSyntaxTree(state, text.length, 5000)
  state = state.update({}).state
  return {state, pos}
}

function complete(doc: string, explicit = false, support = commonLisp()) {
  const {state, pos} = stateFor(doc, support)
  const context = new CompletionContext(state, pos, explicit)
  const sources = state.languageDataAt<CompletionSource>("autocomplete", pos)
  const results = sources.map(source => source(context) as CompletionResult | null).filter(r => r)
  return results.flatMap(r => r!.options.map(o => ({...o, from: r!.from})))
}

function labels(doc: string, explicit = false) {
  return complete(doc, explicit).map(o => o.label)
}

test("standard Common Lisp symbols are offered", () => {
  const options = complete("(mapc|")
  const byLabel = (label: string) => options.find(o => o.label == label)
  assert.equal(byLabel("mapcar")?.type, "function")
  assert.equal(byLabel("defun")?.type, "keyword")
  assert.equal(byLabel("let")?.detail, "special operator")
  assert.equal(byLabel("mapcar")?.from, 1)
})

test("a function quote completes the name after it", () => {
  const options = complete("(funcall #'ma|")
  assert.ok(options.some(o => o.label == "mapcar" && o.from == 11))
})

test("snippets are offered, without parentheses after an open one", () => {
  const inParens = complete("(def|").find(o => o.label == "defun" && o.detail == "function")
  assert.ok(inParens)
  const bare = complete("def|").find(o => o.label == "defun" && o.detail == "function")
  assert.ok(bare)
  assert.notEqual(inParens!.apply, bare!.apply)
})

test("functions and variables defined in the file are offered everywhere", () => {
  const found = labels(`(defparameter *limit* 10)
(defun square (n) (* n n))
(defmacro swap! (a b) a)
(defun main () (sq|))`)
  assert.ok(found.includes("square"))
  assert.ok(found.includes("*limit*"))
  assert.ok(found.includes("swap!"))
  const square = complete("(defun square (n) n)\n(s|)").find(o => o.label == "square")
  assert.equal(square?.type, "function")
})

test("parameters are offered only inside their function", () => {
  const doc = "(defun area (width &optional (height 1)) (* w|))\n(defun other () x)"
  const inside = labels(doc)
  assert.ok(inside.includes("width"))
  assert.ok(inside.includes("height"))
  const optional = complete(doc).filter(o => o.label == "&optional")
  assert.deepEqual(optional.map(o => o.type), ["keyword"])
  const outside = labels("(defun area (width) width)\n(defun other () (w|))")
  assert.ok(!outside.includes("width"))
})

test("let, dolist and multiple-value-bind names are in scope in their body", () => {
  assert.ok(labels("(let ((total 0) count) (t|))").includes("total"))
  assert.ok(labels("(let ((total 0) count) (t|))").includes("count"))
  const dolist = labels("(dolist (item items) (i|))")
  assert.ok(dolist.includes("item"))
  assert.ok(!dolist.includes("items"))
  assert.ok(labels("(multiple-value-bind (q r) (floor 7 2) (q|))").includes("q"))
  assert.ok(!labels("(let ((total 0)) total)\n(t|)").includes("total"))
})

test("local functions from flet and labels are offered in the form", () => {
  const found = complete("(labels ((twice (x) (* 2 x))) (tw|))")
  assert.equal(found.find(o => o.label == "twice")?.type, "function")
  assert.ok(!found.some(o => o.label == "x"))
  assert.ok(labels("(labels ((twice (x) (* 2 x|))) 1)").includes("x"))
})

test("loop variables are offered inside the loop", () => {
  const found = labels("(loop for word in words with (a b) = pair collect (w|))")
  assert.ok(found.includes("word"))
  assert.ok(found.includes("a"))
  assert.ok(!labels("(loop for word in words collect word)\n(w|)").includes("word"))
})

test("defstruct and defclass define their functions", () => {
  const found = labels(`(defstruct point x y)
(defstruct (cell (:conc-name c-)) value)
(defclass circle () ((radius :initarg :radius :accessor circle-radius)))
(p|)`)
  for (const name of ["make-point", "copy-point", "point-p", "point-x", "point-y", "make-cell", "c-value", "circle-radius", "circle"])
    assert.ok(found.includes(name), name)
})

test("nothing is offered in strings, comments, keywords or new names", () => {
  assert.equal(complete('(print "ma|")').length, 0)
  assert.equal(complete("; ma|").length, 0)
  assert.equal(complete("#| ma| |#").length, 0)
  assert.equal(complete("(f :ma|)").length, 0)
  assert.equal(complete("(defun ma|").length, 0)
  assert.equal(complete("(let ((ma| 1)))").length, 0)
})

test("an explicit request on empty text offers everything", () => {
  assert.equal(complete("(f |)").length, 0)
  assert.ok(labels("(f |)", true).includes("mapcar"))
})

test("the generic lisp() offers the names declared in the file", () => {
  const found = complete("(defun square (n) (* n n))\n(sq|)", false, lisp()).map(o => o.label)
  assert.ok(found.includes("square"))
  assert.ok(!found.includes("mapcar"))
})
