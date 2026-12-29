import mongoose from 'mongoose'

const itemSchema = new mongoose.Schema({
    owner: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    theme: { type: mongoose.Schema.Types.ObjectId, ref: 'Theme', required: true },
}, { timestamps: true, discriminatorKey: 'itemType' })

itemSchema.index({ owner: 1, itemType: 1 })
itemSchema.index({ owner: 1, theme: 1 })

export const Item = mongoose.model('Item', itemSchema)

export const Task = Item.discriminator('Task', new mongoose.Schema({
    completed: { type: Boolean, default: false },
    hasDeadline: { type: Boolean, default: false },
    deadline: { type: Date, default: null }
}))

export const Event = Item.discriminator('Event', new mongoose.Schema({
    timeStart: { type: Date, required: true },
    timeEnd: { type: Date, required: true }
}))

export const Reminder = Item.discriminator('Reminder', new mongoose.Schema({
    reminderTime: { type: Date, required: true }
}))
