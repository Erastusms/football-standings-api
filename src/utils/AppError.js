/**
 * Custom Application Error Class
 * Extends Error with additional properties for better error handling
 */

class AppError extends Error {
    /**
     * Create an application error
     * @param {string} message - Error message
     * @param {number} statusCode - HTTP status code
     * @param {Object} details - Additional error details
     */
    constructor(message, statusCode = 500, details = null) {
        super(message);

        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;
        this.details = details;

        Error.captureStackTrace(this, this.constructor);
    }

    /**
     * Create a bad request error (400)
     */
    static badRequest(message, details = null) {
        return new AppError(message, 400, details);
    }

    /**
     * Create an unauthorized error (401)
     */
    static unauthorized(message = 'Unauthorized access') {
        return new AppError(message, 401);
    }

    /**
     * Create a forbidden error (403)
     */
    static forbidden(message = 'Access forbidden') {
        return new AppError(message, 403);
    }

    /**
     * Create a not found error (404)
     */
    static notFound(message = 'Resource not found') {
        return new AppError(message, 404);
    }

    /**
     * Create a conflict error (409)
     */
    static conflict(message, details = null) {
        return new AppError(message, 409, details);
    }

    /**
     * Create an internal server error (500)
     */
    static internal(message = 'Internal server error', details = null) {
        return new AppError(message, 500, details);
    }

    /**
     * Create a validation error (400)
     */
    static validation(message, details = null) {
        return new AppError(message, 400, details);
    }
}

module.exports = AppError;