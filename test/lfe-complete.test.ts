import {test} from "node:test"
import assert from "node:assert"
import {lfe} from "../dist/index.js"
import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree, getIndentation} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import type {CompletionResult, CompletionSource} from "@codemirror/autocomplete"

// The cursor is where the `|` is. The helper finishes the parse before
// completing, because under load `EditorState.create` may leave it half done.
function stateFor(doc: string) {
  const pos = doc.indexOf("|")
  const text = doc.slice(0, pos) + doc.slice(pos + 1)
  let state = EditorState.create({doc: text, extensions: [lfe()]})
  ensureSyntaxTree(state, text.length, 5000)
  state = state.update({}).state
  return {state, pos}
}

function complete(doc: string, explicit = false) {
  const {state, pos} = stateFor(doc)
  const context = new CompletionContext(state, pos, explicit)
  const sources = state.languageDataAt<CompletionSource>("autocomplete", pos)
  const results = sources.map(source => source(context) as CompletionResult | null).filter(r => r)
  return results.flatMap(r => r!.options.map(o => ({...o, from: r!.from})))
}

function labels(doc: string, explicit = false) {
  return complete(doc, explicit).map(o => o.label)
}

test("LFE forms, Erlang BIFs and module names are offered", () => {
  const options = complete("(defun f (x) (le|))")
  const byLabel = (label: string) => options.find(o => o.label == label)
  assert.equal(byLabel("length")?.type, "function")
  assert.equal(byLabel("length")?.detail, "/1")
  assert.equal(byLabel("let")?.detail, "core form")
  assert.equal(byLabel("length")?.from, 14)
  assert.equal(complete("(fl|").find(o => o.label == "fletrec")?.detail, "macro")
  assert.equal(complete("(li|").find(o => o.label == "lists")?.type, "namespace")
  assert.ok(labels("(rec|").includes("receive"))
  assert.ok(!labels("(def|").includes("defparameter"))
})

test("a module's functions are offered after its name and a colon", () => {
  const options = complete("(lists:fo|)")
  const foldl = options.find(o => o.label == "foldl")
  assert.equal(foldl?.from, 7)
  assert.equal(foldl?.detail, "lists /3")
  assert.ok(labels("(maps:|)", true).includes("get"))
  assert.ok(labels("(string:upp|)").includes("uppercase"))
  assert.ok(!complete("(lists:fo|)").some(o => o.label == "get" && o.from == 7))
})

test("a module's functions are offered after `(: module`", () => {
  const options = complete("(: lists rev|)")
  assert.equal(options.find(o => o.label == "reverse")?.from, 9)
  assert.ok(labels("(: io |)", true).includes("format"))
})

test("an unknown module offers no functions", () => {
  assert.ok(!labels("(nosuch:fo|)").includes("foldl"))
})

test("snippets are offered, including a function with clauses", () => {
  const defuns = complete("(def|").filter(o => o.label == "defun").map(o => o.detail)
  assert.ok(defuns.includes("function"))
  assert.ok(defuns.includes("function with clauses"))
  for (const label of ["defmodule", "case", "receive", "let", "lambda"])
    assert.ok(complete(label.slice(0, 2) + "|").some(o => o.label == label && o.boost == -1), label)
})

test("functions, records and modules defined in the file are offered", () => {
  const found = complete(`(defmodule shapes (export all))
(defrecord person name (age 0))
(defun square (n) (* n n))
(defun main () (|))`, true)
  const byLabel = (label: string) => found.find(o => o.label == label)
  assert.equal(byLabel("square")?.type, "function")
  assert.equal(byLabel("shapes")?.type, "namespace")
  assert.equal(byLabel("make-person")?.detail, "constructor")
  assert.ok(byLabel("person-age"))
  assert.ok(byLabel("set-person-name"))
  assert.ok(byLabel("is-person"))
})

test("the variables in a clause's patterns are offered in that clause", () => {
  const doc = (body1: string, body2: string) => `(defun go
  (('() acc) ${body1})
  (((cons c rest) \`#(,total ,_)) ${body2}))`
  const first = labels(doc("(a|)", "1"))
  assert.ok(first.includes("acc"))
  assert.ok(!first.includes("rest"))
  const second = labels(doc("1", "(r|)"))
  assert.ok(second.includes("rest"))
  assert.ok(second.includes("c"))
  assert.ok(second.includes("total"))
  assert.ok(!second.includes("acc"))
  assert.ok(!second.includes("_"))
  assert.ok(!complete(doc("1", "(r|)")).some(o => o.label == "cons" && o.type == "variable"))
})

test("plain parameters are offered in the function body", () => {
  assert.ok(labels("(defun add (x y) (+ x |))", true).includes("y"))
})

test("case and receive patterns bind in their own clause", () => {
  const doc = `(defun f (m)
  (case m
    ((tuple 'ok value) (g|))
    (\`#(error ,reason) reason)))`
  const found = labels(doc)
  assert.ok(found.includes("m"))
  assert.ok(!found.includes("reason"))
  assert.ok(labels(doc.replace("(g|)", "(v|)")).includes("value"))
  const received = labels("(receive ((tuple 'ping from) (! f|)) (after 100 'timeout))")
  assert.ok(received.includes("from"))
})

test("let patterns and comprehension generators bind their names", () => {
  assert.ok(labels("(let (((tuple a b) (pair)) (n 1)) (+ a |))", true).includes("b"))
  assert.ok(labels("(let (((tuple a b) (pair)) (n 1)) (+ a |))", true).includes("n"))
  assert.ok(labels("(lc ((<- (tuple k v) pairs)) (list k |))", true).includes("v"))
})

test("local functions in fletrec and their clause variables are offered", () => {
  const found = labels(`(fletrec ((loop (n acc) (lo|))
          (digits ([0 acc] acc) ([n acc] acc)))
  (loop 5 1))`)
  assert.ok(found.includes("loop"))
  assert.ok(labels(`(fletrec ((digits ([0 acc] acc) ([num acc] (+ n|))))
  (digits 5 1))`).includes("num"))
})

test("nothing is offered in strings or comments", () => {
  assert.equal(complete(`(io:format "li|")`).length, 0)
  assert.equal(complete("; li|").length, 0)
})

test("clauses indent their body under their patterns", () => {
  const {state} = stateFor(`(defun f
  ((n)
(g n)))|`)
  assert.equal(getIndentation(state, state.doc.line(2).from), 2)
  assert.equal(getIndentation(state, state.doc.line(3).from), 3)
})
