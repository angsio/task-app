import { useState, useEffect, useCallback } from 'react'

// (asyncFn, deps?) -> { data, setData, loading, error, refetch }
export const useQuery = (asyncFn, deps = []) => {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [nonce, setNonce] = useState(0)

    useEffect(() => {
        let live = true

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true)
        setError(null)

        asyncFn()
            .then(result => {
                if (!live) return
                setData(result)
                setLoading(false)
            })
            .catch(err => {
                if (!live) return
                setError(err)
                setLoading(false)
            })

        return () => { live = false }
        // asyncFn is intentionally not a dependency, see above.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, nonce])

    const refetch = useCallback(() => setNonce(current => current + 1), [])

    return { data, setData, loading, error, refetch }
}
