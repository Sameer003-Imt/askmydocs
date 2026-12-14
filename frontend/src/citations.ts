export type Part = {kind: 'text'; text:string} | {kind:'cite'; n:number}

export const CHIP_CLASSES = ['bg-hl-1', 'bg-hl-2','bg-hl-3','bg-hl-4']
export const MARK_CLASSES = ['bg-hl-1/60','bg-hl-2/60','bg-hl-3/60','bg-hl-4/60']

export function colorIndex(n:number):number{
    return (n-1) % CHIP_CLASSES.length
}
export function parseCitations(text:string,sourceCount:number):Part[]{
    const parts: Part[] = []
    const pattern = /\[(\d+(?:\s*,\s*\d+)*)\]/g
    let last = 0

    for (const match of text.matchAll(pattern)) {
        const numbers = match[1].split(',').map((s) => Number(s.trim()))
        if (numbers.some((n) => n < 1 || n > sourceCount)) continue

        if (match.index > last) parts.push({kind:'text',text:text.slice(last,match.index)})
        for (const n of numbers) parts.push({kind:'cite',n})
        last = match.index + match[0].length

    }
    if (last < text.length) parts.push({kind:'text',text:text.slice(last)})
    return parts
}