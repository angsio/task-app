import mongoose from 'mongoose'

const themeSchema = new mongoose.Schema({
    owner: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    color: { type: String, default: null },
    visible: { type: Boolean, default: true },
}, { timestamps: true })

themeSchema.index({ owner: 1, name: 1 })

export const Theme = mongoose.model('Theme', themeSchema)
