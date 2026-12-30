import {forgetQuestion, type RecordRef} from "./question"

/** Clears the answer from the dialog, so that a new question can be asked. */
export default async function forget(record: RecordRef): Promise<void> {
    await forgetQuestion(record)
}
