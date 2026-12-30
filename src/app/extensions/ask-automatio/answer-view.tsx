import {Button, Divider, Link, showToast, Stack, TextBlock, Typography} from "attio/client"
import {Fragment, useMemo, useState} from "react"
import forget from "../../../automatio/forget.server"
import {type Block, blocks, type Piece} from "../../../automatio/markdown"
import type {RecordRef} from "../../../automatio/question"
import saveNote from "../../../automatio/save-note.server"

interface Props {
    record: RecordRef
    answer: {question: string; answer: string; credits: number}
    onCleared: () => void
    onSaved: () => void
}

export function AnswerView({record, answer, onCleared, onSaved}: Props) {
    const [busy, setBusy] = useState(false)
    const [saving, setSaving] = useState(false)
    const lines = useMemo(() => numbered(blocks(answer.answer)), [answer.answer])

    const save = async () => {
        setBusy(true)
        setSaving(true)
        try {
            const saved = await saveNote(record)
            if (saved.ok) {
                await showToast({variant: "success", title: "Saved as a note"})
                onSaved()
                return
            }
            await showToast({variant: "error", title: "Not saved", text: saved.message})
        } catch {
            await showToast({variant: "error", title: "Not saved", text: "Please try again."})
        }
        setSaving(false)
        setBusy(false)
    }

    const clear = async () => {
        setBusy(true)
        try {
            await forget(record)
            onCleared()
        } catch {
            await showToast({variant: "error", title: "Not removed", text: "Please try again."})
            setBusy(false)
        }
    }

    return (
        <>
            <Stack gap="small">
                <Typography.Caption>{answer.question}</Typography.Caption>
                {lines.map(({id, block}) => (
                    <Line key={id} block={block} />
                ))}
                <Divider />
                <Typography.Caption>
                    {`Written by an AI agent. Check it before you use it. Used ${answer.credits} credits.`}
                </Typography.Caption>
            </Stack>
            <Button label="Ask something else" onClick={clear} disabled={busy} />
            <Button label={saving ? "Saving..." : "Save as note"} onClick={save} disabled={busy} />
        </>
    )
}

const numbered = (found: Block[]) => found.map((block, at) => ({id: `line-${at}`, block}))

function Line({block}: {block: Block}) {
    const text = block.pieces.map((piece, at) => ({id: `piece-${at}`, piece}))
    const content = text.map(({id, piece}) => (
        <Fragment key={id}>
            <Words piece={piece} />
        </Fragment>
    ))
    if (block.kind === "heading")
        return <Typography.Title variant="small">{content}</Typography.Title>
    return <TextBlock align="left">{content}</TextBlock>
}

function Words({piece}: {piece: Piece}) {
    if (piece.href) return <Link href={piece.href}>{piece.text}</Link>
    return <>{piece.text}</>
}
