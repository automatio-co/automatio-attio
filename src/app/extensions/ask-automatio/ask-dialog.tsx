import {Banner, LoadingState, Typography} from "attio/client"
import {Suspense, useCallback, useEffect, useState} from "react"
import look, {type Look} from "../../../automatio/look.server"
import {AnswerView} from "./answer-view"
import {QuestionForm} from "./question-form"

const EVERY = 5000

interface Props {
    object: string
    recordId: string
    hideDialog: () => void
}

/** The question goes on in Automatio when this dialog is closed. Opening it again shows how it is doing. */
export default function AskDialog({object, recordId, hideDialog}: Props) {
    const [current, setCurrent] = useState<Look | null>(null)
    const [asked, setAsked] = useState(0)
    const refresh = useCallback(() => setAsked((count) => count + 1), [])

    useEffect(() => {
        let open = true
        let timer: ReturnType<typeof setTimeout> | undefined
        const next = async () => {
            let found: Look
            try {
                found = await look({object, recordId})
            } catch {
                found = {state: "ended", question: "", message: "Please try again.", again: true}
            }
            if (!open) return
            setCurrent(found)
            if (found.state === "running") timer = setTimeout(next, EVERY)
        }
        void next()
        return () => {
            open = false
            if (timer) clearTimeout(timer)
        }
    }, [object, recordId, asked])

    if (!current) return <LoadingState />

    if (current.state === "running") {
        return (
            <>
                <Typography.Body variant="strong">{current.question}</Typography.Body>
                <LoadingState>The agent is reading the web. This takes a few minutes.</LoadingState>
                <Typography.Caption>
                    You can close this window. The answer waits here when you open it again.
                </Typography.Caption>
            </>
        )
    }

    if (current.state === "answered") {
        return (
            <AnswerView
                record={{object, recordId}}
                answer={current}
                onCleared={refresh}
                onSaved={hideDialog}
            />
        )
    }

    if (current.state === "ended" && current.again) {
        return (
            <Banner
                variant="warning"
                actions={[{label: "Look again", variant: "secondary", onTrigger: refresh}]}
            >
                {current.message}
            </Banner>
        )
    }

    return (
        <>
            {current.state === "ended" && <Banner variant="warning">{current.message}</Banner>}
            <Suspense fallback={<LoadingState />}>
                <QuestionForm
                    record={{object, recordId}}
                    before={current.state === "ended" ? current.question : ""}
                    onAsked={refresh}
                />
            </Suspense>
        </>
    )
}
