import { readFileSync, writeFileSync } from 'node:fs'

import { ApiError } from '../errors.js'

const INDEX_FILE = new URL('./toolEmbeddings.json', import.meta.url)

let cache = null

// (a: number[], b: number[]) -> number, cosine similarity in [-1, 1]
const cosine = (a, b) => {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0

    let dot = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i]
        normA += a[i] * a[i]
        normB += b[i] * b[i]
    }

    if (!normA || !normB) return 0

    return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

// () -> { name, description, embedding }[], reads and caches index from disk
const loadIndex = () => {
    if (cache) return cache

    let parsed
    try {
        parsed = JSON.parse(readFileSync(INDEX_FILE, 'utf8'))
    } catch (error) {
        throw new ApiError(502, 'Tool retrieval index could not be loaded.', { cause: error })
    }

    if (!Array.isArray(parsed) || !parsed.length) {
        throw new ApiError(502, 'Tool retrieval index is empty. Run npm run seed.')
    }

    cache = parsed
    return cache
}

// (embedding: number[], count?: number) -> Promise<{ name, description, similarity }[]>
export const matchTools = async (embedding, count = 3) => {
    const tools = loadIndex()

    return tools
        .map(({ name, description, embedding: vector }) => ({
            name,
            description,
            similarity: cosine(embedding, vector),
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, count)
}

// (entries: { name, description, embedding }[]) -> void, writes tool index to disk
export const saveTools = (entries) => {
    writeFileSync(INDEX_FILE, `${JSON.stringify(entries, null, 2)}\n`, 'utf8')
    cache = entries
}
