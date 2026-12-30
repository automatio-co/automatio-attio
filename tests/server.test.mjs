import assert from "node:assert/strict"
import {beforeEach, test} from "node:test"
import "./attio.mjs"

const load = async (name) => (await import(`../src/automatio/${name}.server.ts`)).default
const [ask, look, forget, saveNote] = await Promise.all(
    ["ask", "look", "forget", "save-note"].map(load)
)

const company = {object: "companies", recordId: "record-1"}
let calls
let replies

beforeEach(() => {
    calls = []
    replies = []
    attio.user = "user-1"
    attio.store.clear()
    globalThis.fetch = async (url, options = {}) => {
        calls.push({url, ...options, body: options.body && JSON.parse(options.body)})
        const reply = replies.shift()
        if (reply instanceof Error) throw reply
        return new Response(JSON.stringify(reply.body), {status: reply.status ?? 200})
    }
})

const started = {body: {jobId: "job 1", status: "running"}}
const done = {
    body: {status: "completed", result: "# Acme\n\nIt sells *tools*.", creditsSpent: 81.2},
}

test("a question starts one task and is kept for its user and record", async () => {
    replies = [started]
    assert.deepEqual(await ask(company, " What does Acme sell? ", "intent"), {ok: true})
    const [call] = calls
    assert.equal(call.url, "https://automatio.ai/api/v1/agent")
    assert.equal(call.headers.Authorization, "Bearer aut_test")
    assert.match(call.body.goal, /---\nWhat does Acme sell\?$/)
    assert.match(call.body.idempotencyKey, /user-1:companies:record-1:intent$/)

    replies = [{body: {status: "running"}}]
    assert.deepEqual(await look(company), {state: "running", question: "What does Acme sell?"})
    assert.equal(calls[1].url, "https://automatio.ai/api/v1/agent/job%201")

    attio.user = "user-2"
    assert.deepEqual(await look(company), {state: "none"})
    assert.equal(calls.length, 2)
})

test("a second click sends the same idempotency key", async () => {
    replies = [started, started]
    await ask(company, "Q", "same")
    await ask(company, "Q", "same")
    assert.equal(calls[0].body.idempotencyKey, calls[1].body.idempotencyKey)
})

test("an empty or too long question is never sent", async () => {
    for (const text of ["  ", "x".repeat(12001)]) {
        assert.equal((await ask(company, text, "i")).ok, false)
    }
    assert.equal(calls.length, 0)
})

test("the answer becomes a note on the record", async () => {
    replies = [started, done, done, {body: {}}]
    await ask(company, "Q", "i")
    const found = await look(company)
    assert.equal(found.state, "answered")
    assert.equal(found.credits, 82)
    assert.deepEqual(await saveNote(company), {ok: true})
    const {data} = calls.at(-1).body
    assert.equal(calls.at(-1).url, "https://api.attio.com/v2/notes")
    assert.equal(data.parent_object, "companies")
    assert.equal(data.parent_record_id, "record-1")
    assert.equal(data.title, "Acme")
    assert.match(data.content, /^It sells \*tools\*\.\n\nWritten by an AI agent/)
    assert.equal((await saveNote(company)).ok, false)
})

test("the answer stays when Attio does not save the note", async () => {
    replies = [started, done, {status: 403, body: {}}, done]
    await ask(company, "Q", "i")
    assert.match((await saveNote(company)).message, /code 403/)
    assert.equal((await look(company)).state, "answered")
})

test("a wrong key, no credits and an outage are said in plain words", async () => {
    replies = [
        {status: 401, body: {}},
        {status: 402, body: {}},
        {status: 503, body: {}},
        new Error("private detail"),
    ]
    const said = []
    for (let i = 0; i < 4; i++) said.push((await ask(company, "Q", "i")).message)
    assert.match(said[0], /does not accept this API key/)
    assert.match(said[1], /no credits left/)
    assert.match(said[2], /code 503/)
    assert.equal(said[3], "Automatio could not be reached. Try again.")
    assert.equal(attio.store.size, 0)
})

test("a short outage keeps the question, a lost task offers it again", async () => {
    replies = [started, {status: 502, body: {}}, {status: 404, body: {}}]
    await ask(company, "Q", "i")
    assert.equal((await look(company)).again, true)
    const lost = await look(company)
    assert.equal(lost.again, false)
    assert.equal(lost.question, "Q")
})

test("a task without an answer gives the question back", async () => {
    for (const [body, words] of [
        [{status: "awaiting_input"}, /one more detail/],
        [{status: "failed"}, /did not finish/],
        [{status: "completed", resultWithheld: true}, /private data/],
    ]) {
        replies = [started, {body}]
        await ask(company, "Q", "i")
        const found = await look(company)
        assert.match(found.message, words)
        assert.equal(found.question, "Q")
        assert.deepEqual(await look(company), {state: "none"})
    }
})

test("asking something else removes the answer", async () => {
    replies = [started]
    await ask(company, "Q", "i")
    await forget(company)
    assert.deepEqual(await look(company), {state: "none"})
})
