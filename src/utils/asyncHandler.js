/**
 * Async Handler Wrapper
 * Wraps async route handlers to catch errors automatically
 * Eliminates the need for try-catch in every controller
 */

const responseHelper = require('./response.helper');

/**
 * Wraps an async function to catch errors
 * @param {Function} fn - Async function to wrap
 * @returns {Function} - Wrapped function
 */
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch((error) => {
            console.error('❌ Error in async handler:', error);

            // Handle specific error types
            if (error.name === 'ValidationError') {
                return responseHelper.validationError(
                    res,
                    'Validation failed',
                    error.message
                );
            }

            if (error.name === 'CastError') {
                return responseHelper.error(
                    res,
                    'Invalid data format',
                    error.message,
                    400
                );
            }

            // Handle operational errors vs programming errors
            if (error.isOperational) {
                return responseHelper.error(
                    res,
                    error.message,
                    error.details || null,
                    error.statusCode || 500
                );
            }

            // Default error response
            return responseHelper.error(
                res,
                'Internal server error',
                process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
                500
            );
        });
    };
};

module.exports = asyncHandler;