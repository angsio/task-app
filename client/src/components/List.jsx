import { useBreakpoint } from '../hooks'

const FLOW = { x: 'grid-flow-row', y: 'grid-flow-col' }

const ORDER = ['base', 'md', 'lg']

// (count: number | { base, md, lg }, breakpoint) -> number
const countAt = (count, breakpoint) => {
    if (typeof count !== 'object') return count

    const reachable = ORDER.slice(0, ORDER.indexOf(breakpoint) + 1)

    return reachable.reduce((chosen, at) => count[at] ?? chosen, undefined)
}

// Responsive grid that computes track sizes from `across` and `visible` counts.
export const List = ({ items, keyExtractor, children, flow = 'x', across = 1, visible, className = '', itemClassName = '', trailing }) => {
    const breakpoint = useBreakpoint()

    const lanes = countAt(across, breakpoint)
    const size = visible ? `calc(100% / ${countAt(visible, breakpoint)})` : 'auto'

    const tracks = flow === 'x'
        ? { gridTemplateColumns: `repeat(${lanes}, minmax(0, 1fr))`, gridAutoRows: size }
        : { gridTemplateRows: `repeat(${lanes}, minmax(0, 1fr))`, gridAutoColumns: size }

    return (
        <div className={`grid ${FLOW[flow]} ${className}`} style={tracks}>
            {items.map(item => (
                <div key={keyExtractor(item)} className={itemClassName}>
                    {children(item)}
                </div>
            ))}
            {trailing && <div className={itemClassName}>{trailing}</div>}
        </div>
    )
}
