import 'dotenv/config'
import mongoose from 'mongoose'

import { Item, Theme } from '../models/index.js'
import { ToolCall } from '../agent/ledger.js'

// (model) -> Promise<string[]>, returns sorted index names on collection
const namesOn = async (model) => {
    const indexes = await model.collection.indexes()
    return indexes.map(index => index.name).sort()
}

// (model, name) -> Promise<void>, drops that index if it is still there
const drop = async (model, name) => {
    const names = await namesOn(model)
    if (!names.includes(name)) return

    await model.collection.dropIndex(name)
    console.log(`dropped ${model.collection.collectionName}.${name}`)
}

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'task-app' })

await Item.createIndexes()
await Theme.createIndexes()
await ToolCall.createIndexes()

console.log('items: ', await namesOn(Item))
console.log('themes:', await namesOn(Theme))
console.log('toolcalls:', await namesOn(ToolCall))

if (process.argv.includes('--drop')) {
    await drop(Item, 'owner_1')
    await drop(Item, 'theme_1')
    await drop(Theme, 'owner_1')

    console.log('items: ', await namesOn(Item))
    console.log('themes:', await namesOn(Theme))
}

await mongoose.disconnect()
