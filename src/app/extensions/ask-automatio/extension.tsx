import {Extensions, showDialog} from "attio/client"
import AskDialog from "./ask-dialog"

export default Extensions.defineExtension({
    id: "ask-automatio",
    type: "record-action",
    label: "Ask Automatio",
    objects: ["companies", "people", "deals"],
    onTrigger: async ({recordId, object}) => {
        await showDialog({
            title: "Ask Automatio",
            Dialog: ({hideDialog}) => (
                <AskDialog object={object} recordId={recordId} hideDialog={hideDialog} />
            ),
        })
    },
})
