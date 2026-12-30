import {Banner, Forms, Typography, useForm, useQuery} from "attio/client"
import {useState} from "react"
import ask from "../../../automatio/ask.server"
import type {RecordRef} from "../../../automatio/question"
import {MAX_QUESTION, starterFor} from "../../../automatio/starter"
import getCompany from "./get-company.graphql"
import getDealCompany from "./get-deal-company.graphql"
import getPersonCompany from "./get-person-company.graphql"

interface Props {
    record: RecordRef
    before: string
    onAsked: () => void
}

/** Finds the company of the record and offers a question about it. */
export function QuestionForm(props: Props) {
    if (props.record.object === "people") return <FromPerson {...props} />
    if (props.record.object === "deals") return <FromDeal {...props} />
    return <FromCompany {...props} />
}

function FromCompany(props: Props) {
    const {company} = useQuery(getCompany, {recordId: props.record.recordId})
    return <Question {...props} starter={starterFor(company)} />
}

function FromPerson(props: Props) {
    const {person} = useQuery(getPersonCompany, {recordId: props.record.recordId})
    return <Question {...props} starter={starterFor(person?.company)} />
}

function FromDeal(props: Props) {
    const {deal} = useQuery(getDealCompany, {recordId: props.record.recordId})
    return <Question {...props} starter={starterFor(deal?.associated_company)} />
}

function Question({record, before, onAsked, starter}: Props & {starter: string}) {
    const [intent] = useState(() => Math.random().toString(36).slice(2))
    const [trouble, setTrouble] = useState("")
    const {Form, TextArea, SubmitButton} = useForm(
        {question: Forms.string().maxLength(MAX_QUESTION)},
        {question: before || starter}
    )
    return (
        <Form
            onSubmit={async ({question}) => {
                setTrouble("")
                const asked = await ask(record, question, intent)
                if (asked.ok) onAsked()
                else setTrouble(asked.message)
            }}
        >
            {trouble && <Banner variant="warning">{trouble}</Banner>}
            <TextArea
                name="question"
                label="What should the agent find out?"
                placeholder="Which tools does this company use for its support?"
                resizable
            />
            <Typography.Caption>
                Only this text goes to Automatio. The agent reads public web pages and answers with
                links to its sources. A question costs credits of the connected Automatio account.
            </Typography.Caption>
            <SubmitButton label="Ask" />
        </Form>
    )
}
