import { useSyncExternalStore } from 'react'

const WIDTHS = { md: '48rem', lg: '64rem' }

// (width: string) -> MediaQueryList
const query = (width) => window.matchMedia(`(width >= ${width})`)

// () -> 'base' | 'md' | 'lg', the widest breakpoint the window satisfies now
const read = () => {
    if (query(WIDTHS.lg).matches) return 'lg'
    if (query(WIDTHS.md).matches) return 'md'
    return 'base'
}

// (onChange: () => void) -> () => void, subscribes to breakpoint crossings
const listen = (onChange) => {
    const queries = Object.values(WIDTHS).map(query)
    queries.forEach(media => media.addEventListener('change', onChange))

    return () => queries.forEach(media => media.removeEventListener('change', onChange))
}

// () -> 'base' | 'md' | 'lg', current responsive breakpoint
export const useBreakpoint = () => useSyncExternalStore(listen, read)
