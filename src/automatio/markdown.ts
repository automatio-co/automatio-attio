/** Turns the agent's Markdown into blocks the dialog can draw, and into a note. */

export type Piece = {text: string; href?: string}
export type Block = {kind: "heading" | "item" | "text"; pieces: Piece[]}

const INLINE =
    /\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)|(https?:\/\/[^\s<>()\]]+[^\s<>()\].,;:!?])/g
/** A line of bold words only, with or without a source in brackets behind it, is a heading too. */
const BOLD_LINE = /^(\*\*[^*]{1,100}\*\*:?(?:\s*\(.*\))?)$/
const plain = (text: string) => text.replace(/\*\*|__|`/g, "")

export function pieces(line: string): Piece[] {
    const found: Piece[] = []
    let from = 0
    for (const match of line.matchAll(INLINE)) {
        const [all, label, href, bare] = match
        const before = plain(line.slice(from, match.index))
        if (before) found.push({text: before})
        if (href) found.push({text: plain(label), href})
        else found.push({text: bare, href: bare})
        from = match.index + all.length
    }
    const rest = plain(line.slice(from))
    if (rest) found.push({text: rest})
    return found
}

export function blocks(markdown: string): Block[] {
    const found: Block[] = []
    let open = false
    for (const raw of markdown.split(/\r?\n/)) {
        const line = raw.trim()
        const heading = /^#{1,6}\s+(.+?)\s*#*$/.exec(line) ?? BOLD_LINE.exec(line)
        const item = /^(?:[-*+]|(\d{1,3})[.)])\s+(.+)$/.exec(line)
        if (!line || /^(-{3,}|\*{3,}|_{3,}|```.*)$/.test(line)) {
            open = false
        } else if (heading) {
            found.push({kind: "heading", pieces: pieces(heading[1])})
            open = false
        } else if (item) {
            const mark = item[1] ? `${item[1]}. ` : "• "
            found.push({kind: "item", pieces: [{text: mark}, ...pieces(item[2])]})
            open = false
        } else if (open) {
            found[found.length - 1].pieces.push({text: " "}, ...pieces(line))
        } else {
            found.push({kind: "text", pieces: pieces(line)})
            open = true
        }
    }
    return found
}

/** The first heading becomes the title. Without one, the question does. */
export function noteFrom(markdown: string, question: string): {title: string; content: string} {
    const text = markdown.trim()
    const heading = /^#{1,6}\s+(.+?)\s*#*(?:\r?\n|$)/.exec(text)
    const title = plain(heading ? heading[1] : question.trim().split(/\r?\n/)[0])
    const body = heading ? text.slice(heading[0].length).trim() : text
    return {
        title: title.length > 120 ? `${title.slice(0, 119)}…` : title,
        content: `${body}\n\nWritten by an AI agent (Automatio). Check it before you use it.`,
    }
}
