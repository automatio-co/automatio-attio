// Lets Node run the server functions as they are, with a small stand-in for "attio/server".
import {registerHooks} from "node:module"

globalThis.attio = {user: "user-1", key: " aut_test ", store: new Map()}

const FAKE = `
    const attio = globalThis.attio
    export const ATTIO_API_TOKEN = "workspace-token"
    export const getCurrentUser = () => (attio.user ? {id: attio.user} : null)
    export const getWorkspaceConnection = () => ({value: attio.key})
    export const kv = {
        get: async (key) => (attio.store.has(key) ? {value: attio.store.get(key)} : null),
        set: async (key, value) => void attio.store.set(key, value),
        delete: async (key) => void attio.store.delete(key),
    }
`

registerHooks({
    resolve(name, context, next) {
        if (name === "attio/server") {
            return {url: `data:text/javascript,${encodeURIComponent(FAKE)}`, shortCircuit: true}
        }
        return next(
            /^\.\.?\//.test(name) && !/\.m?[jt]s$/.test(name) ? `${name}.ts` : name,
            context
        )
    },
})
