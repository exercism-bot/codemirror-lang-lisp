// The grammar tests prove the tree is right. These prove the things a tree is
// for: that the highlighter attaches tags to it, and that the indenter can
// work out where a form's body sits. A styleTags entry naming a node that does
// not exist is the classic silent failure here, so it is worth a test that
// looks at the classes rather than at the tree.

import {test} from "node:test"
import assert from "node:assert"
import {lisp, lispLanguage} from "../dist/index.js"
import {highlightTree, tagHighlighter, tags as t} from "@lezer/highlight"
import {EditorState} from "@codemirror/state"
import {getIndentation} from "@codemirror/language"

const probe = tagHighlighter([
  {tag: t.keyword, class: "keyword"},
  {tag: t.variableName, class: "variableName"},
  {tag: t.atom, class: "atom"},
  {tag: t.bool, class: "bool"},
  {tag: t.number, class: "number"},
  {tag: t.string, class: "string"},
  {tag: t.character, class: "character"},
  {tag: t.comment, class: "comment"},
  {tag: t.meta, class: "meta"},
  {tag: t.punctuation, class: "punctuation"},
  {tag: t.modifier, class: "modifier"}
])

function classesFor(code: string) {
  const tree = lispLanguage.parser.parse(code)
  const found: Array<[string, string]> = []
  highlightTree(tree, probe, (from, to, classes) => {
    found.push([code.slice(from, to), classes])
  })
  return found
}

function has(code: string, text: string, cls: string) {
  const found = classesFor(code)
  const hit = found.find(([slice]) => slice === text)
  assert.ok(hit, `nothing highlighted for ${JSON.stringify(text)} in ${JSON.stringify(code)}`)
  assert.ok(
    hit![1].split(" ").includes(cls),
    `${JSON.stringify(text)} got ${hit![1]}, expected to include ${cls}`
  )
}

test("a special form reads as a keyword, an ordinary symbol does not", () => {
  has("(defun f () 1)", "defun", "keyword")
  has("(define x 1)", "define", "keyword")
  has("(car xs)", "car", "variableName")
})

test("atoms carry their own tags", () => {
  has("(f 42)", "42", "number")
  has('(f "hi")', '"hi"', "string")
  has("(f #t)", "#t", "bool")
  has("(f #\\a)", "#\\a", "character")
  has("(f :name)", ":name", "atom")
  has("(f #:name)", "#:name", "atom")
})

test("both comment forms are comments", () => {
  has("; note", "; note", "comment")
  has("#| note |#", "#| note |#", "comment")
  has("#| a #| b |# c |#", "#| a #| b |# c |#", "comment")
})

test("reader marks are meta, and a dot is punctuation", () => {
  has("'(a)", "'", "meta")
  has("#lang racket", "#lang racket", "meta")
  has("'(a . b)", ".", "punctuation")
})

function indentAt(code: string, pos: number) {
  const state = EditorState.create({doc: code, extensions: [lisp()]})
  return getIndentation(state, pos)
}

test("a form's body indents by one unit", () => {
  assert.equal(indentAt("(defun f ()\n\n", 12), 2)
})

test("the line that closes a form comes back out", () => {
  const code = "(defun f ()\n  1\n)"
  assert.equal(indentAt(code, 16), 0)
})

test("brackets indent like parentheses", () => {
  assert.equal(indentAt("(let ([x 1]\n\n", 12), 6)
})

test("Common Lisp definitions and bound names carry definition tags", () => {
  has("(defparameter *x* 1)", "defparameter", "keyword")
  has("(defparameter *x* 1)", "*x*", "variableName")
  has("(dolist (x xs) x)", "dolist", "keyword")
  has("(defun f (a &rest b) a)", "&rest", "modifier")
})

test("the bodies of dolist, flet and defstruct indent by one unit", () => {
  assert.equal(indentAt("(dolist (x xs)\n\n", 15), 2)
  assert.equal(indentAt("(defstruct point\n\n", 17), 2)
  assert.equal(indentAt("(flet ((f (x)\n\n", 14), 9)
})

test("a form that starts partway along a line indents from its bracket", () => {
  assert.equal(indentAt("(print (let ((x 1))\n\n", 20), 9)
})

test("Emacs Lisp characters and the increment functions carry their tags", () => {
  has("(list ?a)", "?a", "character")
  has("(list ?\\()", "?\\(", "character")
  has("(1+ x)", "1+", "variableName")
  has("(cl-loop for x in xs)", "cl-loop", "keyword")
  has("(defconst max 1)", "defconst", "keyword")
})

test("Emacs Lisp bodies indent by one unit", () => {
  assert.equal(indentAt("(cl-defun f (x)\n\n", 16), 2)
  assert.equal(indentAt("(when-let* ((x 1))\n\n", 19), 2)
})
