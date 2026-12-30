import assert from "node:assert/strict"
import {test} from "node:test"
import "./attio.mjs"

const {blocks, noteFrom, pieces} = await import("../src/automatio/markdown.ts")
const {starterFor} = await import("../src/automatio/starter.ts")

test("headings, lists and paragraphs become blocks", () => {
    const found = blocks("## About\n\nAcme sells\ntools.\n\n- **Rome**\n2. Oslo\n\n---\nEnd")
    assert.deepEqual(
        found.map(({kind, pieces: all}) => [kind, all.map((piece) => piece.text).join("")]),
        [
            ["heading", "About"],
            ["text", "Acme sells tools."],
            ["item", "• Rome"],
            ["item", "2. Oslo"],
            ["text", "End"],
        ]
    )
})

test("a line of bold words only is a heading, a sentence that starts bold is not", () => {
    const found = blocks(
        "**Offices** ([page](https://a.example/x))\nIn Rome.\n\n**Rome** is the main office."
    )
    assert.deepEqual(
        found.map(({kind, pieces: all}) => [kind, all.map((piece) => piece.text).join("")]),
        [
            ["heading", "Offices (page)"],
            ["text", "In Rome."],
            ["text", "Rome is the main office."],
        ]
    )
})

test("links keep their address, also with brackets in it", () => {
    assert.deepEqual(pieces("See [the **page**](https://a.example/x_(y)) and https://b.example."), [
        {text: "See "},
        {text: "the page", href: "https://a.example/x_(y)"},
        {text: " and "},
        {text: "https://b.example", href: "https://b.example"},
        {text: "."},
    ])
})

test("only web addresses become links", () => {
    assert.ok(
        pieces("[a](javascript:alert(1)) [b](data:text/html,x)").every((piece) => !piece.href)
    )
})

test("a note without a heading is named after the question", () => {
    const note = noteFrom("Plain answer.", `${"long ".repeat(40)}\nsecond line`)
    assert.equal(note.title.length, 120)
    assert.match(note.content, /^Plain answer\./)
})

test("the first question names the company and nothing else", () => {
    assert.match(
        starterFor({name: "Acme", domains: ["acme.example"]}),
        /does Acme \(acme\.example\) sell/
    )
    assert.match(starterFor({name: null, domains: ["acme.example"]}), /does acme\.example sell/)
    assert.equal(starterFor(null), "")
    assert.equal(starterFor({name: "", domains: []}), "")
})
