import express from 'express'

import { Item, Task, Event, Reminder, Theme } from '../models/index.js'
import { ApiError } from '../errors.js'

const router = express.Router()

const MODELS = { Task, Event, Reminder }

// (req) -> { _id, owner }
const ownedBy = (req) => ({ _id: req.params.id, owner: req.user.id })

// (body: object) -> object without `owner`
const withoutOwner = ({ owner, ...fields }) => fields

// (themeId, owner) -> Promise<void>, throws 400 if theme does not belong to owner
const assertOwnsTheme = async (themeId, owner) => {
    if (themeId === undefined) return

    const exists = await Theme.exists({ _id: themeId, owner })
    if (!exists) throw new ApiError(400, 'That theme does not exist.')
}

router.get('/', async (req, res) => {
    const filter = { owner: req.user.id }
    if (req.query.theme) filter.theme = req.query.theme
    if (req.query.itemType) filter.itemType = req.query.itemType

    const items = await Item.find(filter)
    res.status(200).json(items)
})

router.post('/', async (req, res) => {
    const Model = MODELS[req.body.itemType]
    if (!Model) throw new ApiError(400, `Unknown item type: ${req.body.itemType}`)

    await assertOwnsTheme(req.body.theme, req.user.id)

    const item = await Model.create({ ...withoutOwner(req.body), owner: req.user.id })
    res.status(201).json(item)
})

router.patch('/:id', async (req, res) => {
    const item = await Item.findOne(ownedBy(req))
    if (!item) throw new ApiError(404, 'Item not found.')

    await assertOwnsTheme(req.body.theme, req.user.id)

    item.set(withoutOwner(req.body))
    await item.save()

    res.status(200).json(item)
})

router.delete('/:id', async (req, res) => {
    const item = await Item.findOneAndDelete(ownedBy(req))
    if (!item) throw new ApiError(404, 'Item not found.')

    res.status(200).json(item)
})

export { router as itemsRouter }
