import {getWorkspaceConnection} from "attio/server"
import {AutomatioError, goalFor, startTask} from "./api"
import {keepQuestion, questionKey, type RecordRef} from "./question"
import {MAX_QUESTION} from "./starter"

export type Asked = {ok: true} | {ok: false; message: string}

/** Starts a task. `intent` is made when the dialog opens, so a second click cannot start a second one. */
export default async function ask(
    record: RecordRef,
    question: string,
    intent: string
): Promise<Asked> {
    const key = getWorkspaceConnection().value
    const text = question.trim()
    if (!text || text.length > MAX_QUESTION) {
        return {ok: false, message: `Write a question of at most ${MAX_QUESTION} characters.`}
    }
    try {
        const task = await startTask(key, goalFor(text), `attio:${questionKey(record)}:${intent}`)
        if (!task.jobId) return {ok: false, message: "Automatio did not start the task. Try again."}
        await keepQuestion(record, {jobId: task.jobId, question: text})
        return {ok: true}
    } catch (error) {
        if (error instanceof AutomatioError) return {ok: false, message: error.message}
        throw error
    }
}
