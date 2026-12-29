import { useQuery } from './useQuery'

// (fetchFn, deps?) -> { data, loading, error, refetch, upsert, remove }
export const useCollection = (fetchFn, deps = []) => {
    const { data, setData, loading, error, refetch } = useQuery(fetchFn, deps)

    const upsert = (...docs) => setData(current => {
        const list = [...(current ?? [])]

        for (const doc of docs) {
            const at = list.findIndex(existing => existing._id === doc._id)
            if (at === -1) list.push(doc)
            else list[at] = doc
        }

        return list
    })

    const remove = (...docs) => setData(current => {
        const dropped = new Set(docs.map(doc => doc._id))
        return (current ?? []).filter(existing => !dropped.has(existing._id))
    })

    return { data, loading, error, refetch, upsert, remove }
}
