import {z} from "zod"

/** Calls to the Automatio API, for server functions. https://automatio.ai/api-docs */
const BASE = "https://automatio.ai/api/v1"

const taskSchema = z.object({
    jobId: z.string().optional(),
    status: z.enum(["running", "completed", "awaiting_input", "failed", "cancelled"]),
    result: z.string().nullish(),
    resultWithheld: z.boolean().nullish(),
    creditsSpent: z.number().nullish(),
})

export type Task = z.infer<typeof taskSchema>

/** `gone` means the same call will never work: the key, the budget or the task is not there. */
export class AutomatioError extends Error {
    readonly gone: boolean

    constructor(message: string, gone: boolean) {
        super(message)
        this.gone = gone
    }
}

const REASONS: Record<number, string> = {
    401: "Automatio does not accept this API key. Set a new one under the connections of this app.",
    402: "The Automatio account has no credits left, or the spend budget of the key is used up.",
    403: 'This API key cannot run tasks. Tick "Agent runs" on the key in Automatio.',
    404: "Automatio does not know this task any more.",
    429: "Too many questions at once. Try again in a minute.",
}

async function call(key: string, path: string, body?: Record<string, string>): Promise<Task> {
    let response: Response
    try {
        response = await fetch(BASE + path, {
            method: body ? "POST" : "GET",
            headers: {
                Authorization: `Bearer ${key.trim()}`,
                Accept: "application/json",
                "Content-Type": "application/json",
                "User-Agent": "automatio-attio/1.0.0",
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(20000),
        })
    } catch {
        throw new AutomatioError("Automatio could not be reached. Try again.", false)
    }
    if (!response.ok) {
        const known = REASONS[response.status]
        throw new AutomatioError(
            known ?? `Automatio answered with an error (code ${response.status}). Try again.`,
            response.status < 500 && response.status !== 429
        )
    }
    const task = taskSchema.safeParse(await response.json().catch(() => null))
    if (!task.success) {
        throw new AutomatioError("Automatio answered in a way this app does not know.", false)
    }
    return task.data
}

/** The same idempotency key again gives the same task and never starts a second one. */
export const startTask = (key: string, goal: string, idempotencyKey: string) =>
    call(key, "/agent", {goal, idempotencyKey})

export const getTask = (key: string, id: string) => call(key, `/agent/${encodeURIComponent(id)}`)

export function goalFor(question: string): string {
    return [
        "Research the question below and answer it for a person who works with customers in a CRM.",
        "The first paragraph is the short answer, without a label. Then come the details and at the end a list of the sources. Stay under 300 words unless the question asks for more.",
        "Use only public web pages. Do not sign in anywhere, do not fill in or send forms, do not send messages and do not change anything.",
        "Give the address of the page behind each fact as a Markdown link. Say plainly what you could not find or confirm.",
        "Use short paragraphs, headings and lists, and no tables. Write in the language of the question.",
        "",
        "---",
        question.trim(),
    ].join("\n")
}
