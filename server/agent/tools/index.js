import { findTools } from './findTools.js'
import { listItems } from './listItems.js'
import { listThemes } from './listThemes.js'
import { createItems } from './createItems.js'
import { createThemes } from './createThemes.js'
import { updateItems } from './updateItems.js'
import { updateThemes } from './updateThemes.js'
import { deleteItems } from './deleteItems.js'
import { deleteThemes } from './deleteThemes.js'

export const RETRIEVABLE = {
    [listItems.name]: listItems,
    [listThemes.name]: listThemes,
    [createItems.name]: createItems,
    [createThemes.name]: createThemes,
    [updateItems.name]: updateItems,
    [updateThemes.name]: updateThemes,
    [deleteItems.name]: deleteItems,
    [deleteThemes.name]: deleteThemes,
}

export const TOOLS = { [findTools.name]: findTools, ...RETRIEVABLE }

export const ENTRY_TOOL = findTools.name

const ORDER = {
    [createThemes.name]: 0,
    [updateThemes.name]: 0,
    [createItems.name]: 1,
    [updateItems.name]: 1,
    [deleteItems.name]: 1,
    [deleteThemes.name]: 2,
}

// (calls) -> toolCall[], sorted so theme creates precede items and theme deletes run last
export const inRunOrder = (calls) => [...calls].sort((a, b) => (
    (ORDER[a.function.name] ?? 0) - (ORDER[b.function.name] ?? 0)
))

// (schema, value, path) -> string | null, first schema validation error
const misfit = (schema, value, path) => {
    if (schema.type === 'object') {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return `${path} has to be an object`

        for (const field of schema.required ?? []) {
            if (value[field] === undefined || value[field] === null) return `${path}.${field} is required and was missing`
        }

        for (const [field, property] of Object.entries(schema.properties ?? {})) {
            if (value[field] === undefined) continue

            const wrong = misfit(property, value[field], `${path}.${field}`)
            if (wrong) return wrong
        }

        return null
    }

    if (schema.type === 'array') {
        if (!Array.isArray(value)) return `${path} has to be a list`
        if (schema.minItems && value.length < schema.minItems) return `${path} needs at least ${schema.minItems}`

        for (const [index, entry] of value.entries()) {
            const wrong = misfit(schema.items ?? {}, entry, `${path}[${index}]`)
            if (wrong) return wrong
        }

        return null
    }

    if (schema.enum && !schema.enum.includes(value)) return `${path} has to be one of: ${schema.enum.join(', ')}`
    if (schema.type === 'string' && typeof value !== 'string') return `${path} has to be text`
    if (schema.type === 'boolean' && typeof value !== 'boolean') return `${path} has to be true or false`
    if (schema.type === 'number' && typeof value !== 'number') return `${path} has to be a number`

    return null
}

// (call) -> { args } | { error }, parses and validates tool call arguments
export const argumentsOf = (call) => {
    let args

    try {
        args = JSON.parse(call.function.arguments)
    } catch {
        return { error: 'the arguments were not valid JSON' }
    }

    const tool = TOOLS[call.function.name]
    const wrong = misfit(tool?.parameters ?? {}, args, 'arguments') ?? tool?.check?.(args) ?? null

    return wrong ? { error: wrong, args } : { args }
}

// (tool) -> the OpenAI-style function spec the model is shown
export const toModelSpec = (tool) => ({
    type: 'function',
    function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
    },
})
