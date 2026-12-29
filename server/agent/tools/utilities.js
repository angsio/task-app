import { isValidObjectId } from 'mongoose'

import { Theme, Item } from '../../models/index.js'

const SERVER_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

// (text: string) -> string, escapes regex metacharacters
const escapeRegexChars = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// (name: string) -> RegExp, case-insensitive exact match
export const exactNameRegex = (name) => new RegExp(`^${escapeRegexChars(name.trim())}$`, 'i')

// (names: string[], ctx) -> Promise<Map<string, theme>>, keyed by lowercased name
export const findThemes = async (names, { owner, session }) => {
    const wanted = [...new Set(names.map(name => name?.trim()).filter(Boolean))]
    if (!wanted.length) return new Map()

    const themes = await Theme.find({ owner, name: { $in: wanted.map(exactNameRegex) } }).session(session)

    return new Map(themes.map(theme => [theme.name.toLowerCase(), theme]))
}

// (names: string[], ctx) -> Promise<Map<string, ObjectId>>, keyed by lowercased name
export const findThemeIds = async (names, ctx) => {
    const themes = await findThemes(names, ctx)

    return new Map([...themes].map(([name, theme]) => [name, theme._id]))
}

// (name: string, ctx) -> Promise<ObjectId | null>
export const findThemeId = async (name, { owner, session }) => {
    const theme = await Theme.findOne({ name: exactNameRegex(name), owner }).session(session).lean()

    return theme?._id ?? null
}

// (locators, ctx) -> Promise<({ doc } | { error })[]>, resolves item locators for owner
export const findItems = async (locators, ctx) => {
    const titles = [...new Set(locators.map(locator => locator.title?.trim()).filter(Boolean))]
    const ids = [...new Set(locators.map(locator => locator.id).filter(isValidObjectId))]

    const wanted = []
    if (titles.length) wanted.push({ title: { $in: titles.map(exactNameRegex) } })
    if (ids.length) wanted.push({ _id: { $in: ids } })

    const themes = await findThemes(locators.map(locator => locator.theme), ctx)
    const found = wanted.length
        ? await Item.find({ owner: ctx.owner, $or: wanted }).session(ctx.session)
        : []

    const byId = new Map(found.map(item => [String(item._id), item]))
    const byTitle = new Map()
    for (const item of found) {
        const group = byTitle.get(item.title.toLowerCase())

        if (group) group.push(item)
        else byTitle.set(item.title.toLowerCase(), [item])
    }

    return locators.map(({ id, title, itemType, theme }) => {
        if (id) {
            const doc = byId.get(String(id))

            return doc ? { doc } : { error: `No item with id ${id} is on the schedule.` }
        }

        if (!title?.trim()) return { error: 'Every item has to be named by its title or its id.' }

        const themeId = theme && themes.get(theme.trim().toLowerCase())?._id
        if (theme && !themeId) return { error: `No theme named "${theme}" exists.` }

        const matches = (byTitle.get(title.trim().toLowerCase()) ?? []).filter(item => (
            (!itemType || item.itemType === itemType) && (!themeId || item.theme.equals(themeId))
        ))

        if (!matches.length) return { error: `Nothing on the schedule is called "${title}".` }
        if (matches.length > 1) {
            return { error: `"${title}" matches ${matches.length} items that are alike in type and theme, so naming those cannot narrow it. List the items, then give the id of the one you mean, or one entry per id if you mean all of them.` }
        }

        return { doc: matches[0] }
    })
}

// (locator: { title, itemType?, theme? }) -> string, the item as the model named it
export const namedAs = ({ title, itemType, theme }) => {
    const qualifiers = [itemType, theme && `in ${theme}`].filter(Boolean)

    return qualifiers.length ? `${title} (${qualifiers.join(' ')})` : title
}

// (zone?: string) -> string, valid IANA timezone or SERVER_ZONE fallback
export const resolveTimeZone = (zone) => {
    if (!zone) return SERVER_ZONE

    try {
        new Intl.DateTimeFormat('en-US', { timeZone: zone })
        return zone
    } catch {
        return SERVER_ZONE
    }
}

// (value: string | Date | null, timeZone: string) -> string | null
export const formatInZone = (value, timeZone) => {
    if (!value) return null

    return new Date(value).toLocaleString('en-US', {
        timeZone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
    })
}

const TIME_FIELDS = new Set(['deadline', 'timeStart', 'timeEnd', 'reminderTime'])

// (changes: object, timeZone: string) -> string, human-readable summary of field updates
export const changesText = (changes = {}, timeZone) => Object.entries(changes)
    .map(([field, value]) => `${field} to ${TIME_FIELDS.has(field) ? formatInZone(value, timeZone) : value}`)
    .join(', ')

const REQUIRED_BY_TYPE = { Event: ['timeStart', 'timeEnd'], Reminder: ['reminderTime'] }

// (fields, where: string) -> string | null, validates type-specific timing fields
export const timingProblem = (fields, where) => {
    const missing = (REQUIRED_BY_TYPE[fields.itemType] ?? []).find(field => !fields[field])
    if (missing) return `${where}.${missing} is required for ${fields.itemType} items and was missing`

    if (fields.hasDeadline && !fields.deadline) return `${where}.deadline is required when hasDeadline is true`

    const unreadable = [...TIME_FIELDS].find(field => fields[field] && Number.isNaN(Date.parse(fields[field])))
    if (unreadable) return `${where}.${unreadable} is not a date that can be read`

    return null
}

// (date: Date, timeZone: string) -> string like "-04:00"
export const utcOffsetIn = (date, timeZone) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(date)
    const name = parts.find(part => part.type === 'timeZoneName')?.value ?? 'GMT'

    return name.replace('GMT', '') || '+00:00'
}
