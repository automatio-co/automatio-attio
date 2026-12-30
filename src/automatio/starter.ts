export const MAX_QUESTION = 12000

/** A question to start from. It names the company and never the person. */
export function starterFor(company?: {name?: string | null; domains?: string[]} | null): string {
    const domain = company?.domains?.[0]
    const name = company?.name?.trim() || domain
    if (!name) return ""
    const about = domain && domain !== name ? `${name} (${domain})` : name
    return `What does ${about} sell and to whom, where are its offices, and what is new there in the last 12 months?`
}
