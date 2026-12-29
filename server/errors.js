export class ApiError extends Error {
    constructor(statusCode, message, options) {
        super(message, options)
        this.statusCode = statusCode
    }
}

// Express error handler mapping ApiError and Mongoose validation/cast errors to JSON responses.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
    if (error instanceof ApiError) {
        return res.status(error.statusCode).json({ error: error.message })
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message })
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ error: `Invalid ${error.path}: ${error.value}` })
    }
    console.error(error)
    return res.status(500).json({ error: 'Something went wrong.' })
}
