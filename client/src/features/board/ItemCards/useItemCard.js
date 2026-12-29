import { useState } from 'react'

import { updateItem, deleteItem } from '../../../api'
import { useMutation } from '../../../hooks'
import { useItems } from '../../../data'

// (item) -> { renaming, startRename, submitRename, cancelRename, runDelete, patch, busy }
export const useItemCard = (item) => {
    const [renaming, setRenaming] = useState(false)

    const { mutate: updateItemMutation, loading: updating } = useMutation(updateItem)
    const { mutate: deleteItemMutation, loading: deleting } = useMutation(deleteItem)

    const { upsert: upsertItem, remove: removeItem } = useItems()

    const patch = async (fields) => {
        const updated = await updateItemMutation(item._id, fields)
        if (!updated) return

        upsertItem(updated)
    }

    const submitRename = async (title) => {
        if (!title.trim()) {
            setRenaming(false)
            return
        }

        const updated = await updateItemMutation(item._id, { title })
        if (!updated) return

        upsertItem(updated)
        setRenaming(false)
    }

    const runDelete = async () => {
        const deleted = await deleteItemMutation(item._id)
        if (!deleted) return

        removeItem(deleted)
    }

    return {
        renaming,
        startRename: () => setRenaming(true),
        submitRename,
        cancelRename: () => setRenaming(false),
        runDelete,
        patch,
        busy: updating || deleting,
    }
}
