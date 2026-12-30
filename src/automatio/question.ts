import {getCurrentUser, kv} from "attio/server"
import {z} from "zod"

/** The open question of one user beside one record. Only its owner can reach it. */
const schema = z.object({jobId: z.string(), question: z.string()})

export type StoredQuestion = z.infer<typeof schema>
export type RecordRef = {object: string; recordId: string}

const WEEK = 60 * 60 * 24 * 7

export function questionKey({object, recordId}: RecordRef): string {
    const user = getCurrentUser()
    if (!user) throw new Error("Nobody is signed in.")
    return `question:${user.id}:${object}:${recordId}`
}

export async function readQuestion(record: RecordRef): Promise<StoredQuestion | null> {
    const stored = schema.safeParse((await kv.get(questionKey(record)))?.value)
    return stored.success ? stored.data : null
}

export const keepQuestion = (record: RecordRef, question: StoredQuestion) =>
    kv.set(questionKey(record), question, {ttlInSeconds: WEEK})

export const forgetQuestion = (record: RecordRef) => kv.delete(questionKey(record))
