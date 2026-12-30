import {ATTIO_API_TOKEN, getWorkspaceConnection} from "attio/server"
import {AutomatioError, getTask} from "./api"
import {noteFrom} from "./markdown"
import {forgetQuestion, readQuestion, type RecordRef} from "./question"

export type Saved = {ok: true} | {ok: false; message: string}

/** Writes the answer as a note on the record. The text comes from Automatio again and not from the browser. */
export default async function saveNote(record: RecordRef): Promise<Saved> {
    const stored = await readQuestion(record)
    if (!stored) return {ok: false, message: "This answer is already saved or removed."}
    try {
        const task = await getTask(getWorkspaceConnection().value, stored.jobId)
        if (!task.result) return {ok: false, message: "This task has no finished answer."}
        const {title, content} = noteFrom(task.result, stored.question)
        const response = await fetch("https://api.attio.com/v2/notes", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${ATTIO_API_TOKEN}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                data: {
                    parent_object: record.object,
                    parent_record_id: record.recordId,
                    title,
                    format: "markdown",
                    content,
                },
            }),
            signal: AbortSignal.timeout(20000),
        })
        if (!response.ok) {
            return {ok: false, message: `Attio could not save the note (code ${response.status}).`}
        }
        await forgetQuestion(record)
        return {ok: true}
    } catch (error) {
        if (error instanceof AutomatioError) return {ok: false, message: error.message}
        throw error
    }
}
