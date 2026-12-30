import {getWorkspaceConnection} from "attio/server"
import {AutomatioError, getTask, type Task} from "./api"
import {forgetQuestion, readQuestion, type RecordRef} from "./question"

export type Look =
    | {state: "none"}
    | {state: "running"; question: string}
    | {state: "answered"; question: string; answer: string; credits: number}
    | {state: "ended"; question: string; message: string; again: boolean}

function ending(task: Task): string {
    if (task.resultWithheld) {
        return "The answer uses private data of the account owner. Read it in Automatio."
    }
    if (task.status === "awaiting_input") {
        return "The agent needs one more detail before it can go on. Ask again and add it."
    }
    if (task.status === "cancelled") return "The task was stopped."
    return "The task did not finish. Try again, or ask for less at once."
}

/** How the user's question beside this record is doing. */
export default async function look(record: RecordRef): Promise<Look> {
    const stored = await readQuestion(record)
    if (!stored) return {state: "none"}
    const {question, jobId} = stored
    try {
        const task = await getTask(getWorkspaceConnection().value, jobId)
        if (task.status === "running") return {state: "running", question}
        if (task.status === "completed" && task.result) {
            const credits = Math.ceil(task.creditsSpent ?? 0)
            return {state: "answered", question, answer: task.result, credits}
        }
        await forgetQuestion(record)
        return {state: "ended", question, message: ending(task), again: false}
    } catch (error) {
        if (!(error instanceof AutomatioError)) throw error
        return {state: "ended", question, message: error.message, again: !error.gone}
    }
}
