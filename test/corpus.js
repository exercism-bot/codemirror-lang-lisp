// Parses a directory of Lisp files and counts the error nodes the grammar
// leaves behind. This is the measurement that decides whether the grammar is
// finished, and it is the one thing about this package that is hard to copy: a
// grammar author usually has their own test cases and nothing else.
//
//   node test/corpus.ts path/to/lisp/files
//
// No corpus ships with the package. Ours is 5618 snippets from Rosetta Code,
// which are CC BY-SA and cannot be redistributed under this package's licence,
// so point the script at your own directory. Files are grouped by their parent
// directory, which is how the per-dialect numbers below are produced: put
// Racket in one subdirectory and Common Lisp in another and the report tells
// you which dialect is dragging the total down.
var _a;
import { parser } from "../dist/index.js";
import { readdirSync, readFileSync, statSync } from "fs";
import { basename, dirname, join } from "path";
const root = process.argv[2];
if (!root) {
    console.error("usage: node test/corpus.ts <directory of lisp files>");
    process.exit(1);
}
const extensions = [".lisp", ".lsp", ".cl", ".el", ".scm", ".ss", ".rkt", ".fnl", ".jl"];
function lispFiles(dir) {
    return readdirSync(dir).flatMap(entry => {
        const path = join(dir, entry);
        if (statSync(path).isDirectory())
            return lispFiles(path);
        return extensions.some(e => entry.endsWith(e)) ? [path] : [];
    });
}
const files = lispFiles(root);
const failures = [];
const groups = new Map();
let totalErrors = 0, totalBytes = 0, clean = 0;
for (const file of files) {
    const source = readFileSync(file, "utf8");
    totalBytes += source.length;
    const tree = parser.parse(source);
    let errors = 0, firstAt = -1;
    tree.iterate({
        enter(node) {
            if (node.type.isError) {
                errors++;
                if (firstAt < 0)
                    firstAt = node.from;
            }
        }
    });
    totalErrors += errors;
    const key = basename(dirname(file));
    const group = (_a = groups.get(key)) !== null && _a !== void 0 ? _a : { files: 0, clean: 0 };
    group.files++;
    if (!errors) {
        clean++;
        group.clean++;
    }
    else {
        const lineStart = source.lastIndexOf("\n", firstAt) + 1;
        let lineEnd = source.indexOf("\n", firstAt);
        if (lineEnd < 0)
            lineEnd = source.length;
        const line = source.slice(0, firstAt).split("\n").length;
        failures.push({
            file,
            errors,
            first: `${line}: ${source.slice(lineStart, lineEnd).trim().slice(0, 90)}`
        });
    }
    groups.set(key, group);
}
failures.sort((a, b) => b.errors - a.errors);
const pct = (n, of) => ((n / of) * 100).toFixed(2) + "%";
console.log(`files          ${files.length}`);
console.log(`bytes          ${totalBytes}`);
console.log(`clean parses   ${clean} (${pct(clean, files.length)})`);
console.log(`with errors    ${failures.length}`);
console.log(`error nodes    ${totalErrors}`);
console.log(`errors / 1kB   ${((totalErrors / totalBytes) * 1000).toFixed(3)}`);
if (groups.size > 1) {
    console.log(`\nby dialect:`);
    for (const [name, g] of [...groups].sort((a, b) => b[1].files - a[1].files))
        console.log(`  ${name.padEnd(18)} ${String(g.files).padStart(5)}  ${pct(g.clean, g.files)}`);
}
if (failures.length) {
    console.log(`\nworst files, and the line the first error sits on:`);
    for (const f of failures.slice(0, 25))
        console.log(`  ${String(f.errors).padStart(4)}  ${f.file.split("/").pop()}  ${f.first}`);
}
