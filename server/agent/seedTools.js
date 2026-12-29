import 'dotenv/config'

import { embed } from './useBedrock.js'
import { saveTools } from './toolIndex.js'
import { RETRIEVABLE } from './tools/index.js'

// (tool) -> Promise<{ name, description, embedding }>
const seed = async (tool) => ({
    name: tool.name,
    description: tool.description,
    embedding: await embed(tool.description),
})

// (error) -> string, formats error with underlying cause
const detail = (error) => {
    const cause = error?.cause
    if (!cause) return error?.message ?? String(error)

    const code = cause.code ? ` [${cause.code}]` : ''
    const hint = cause.hint ? `\n     hint: ${cause.hint}` : ''

    return `${error.message}\n     ${cause.message}${code}${hint}`
}

const tools = Object.values(RETRIEVABLE)
const results = await Promise.allSettled(tools.map(seed))

const failed = results.filter(result => result.status === 'rejected')

results.forEach((result, index) => {
    const name = tools[index].name
    console.log(result.status === 'fulfilled' ? `  ok    ${name}` : `  FAIL  ${name}: ${detail(result.reason)}`)
})

if (!failed.length) {
    saveTools(results.map(result => result.value))
}

console.log(`\n${tools.length - failed.length} of ${tools.length} tools seeded.`)

process.exit(failed.length ? 1 : 0)
