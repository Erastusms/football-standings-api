/**
 * Response Helper
 * Centralized response formatting for consistent API responses
 */

class ResponseHelper {
    /**
     * Send success response
     * @param {Object} res - Express response object
     * @param {string} message - Success message
     * @param {Object} data - Response data
     * @param {number} statusCode - HTTP status code (default: 200)
     */
    success(res, message, data = null, statusCode = 200) {
        const response = {
            success: true,
            message: message
        };

        if (data !== null) {
            response.data = data;
        }

        return res.status(statusCode).json(response);
    }

    /**
     * Send error response
     * @param {Object} res - Express response object
     * @param {string} message - Error message
     * @param {string|Object} error - Error details
     * @param {number} statusCode - HTTP status code (default: 500)
     */
    error(res, message, error = null, statusCode = 500) {
        const response = {
            success: false,
            message: message
        };

        if (error !== null) {
            response.error = typeof error === 'string' ? error : error.message || 'Unknown error';
        }

        return res.status(statusCode).json(response);
    }

    /**
     * Send validation error response
     * @param {Object} res - Express response object
     * @param {string} message - Validation error message
     * @param {Object} errors - Validation errors object
     */
    validationError(res, message, errors = null) {
        const response = {
            success: false,
            message: message
        };

        if (errors !== null) {
            response.errors = errors;
        }

        return res.status(400).json(response);
    }

    /**
     * Send not found response
     * @param {Object} res - Express response object
     * @param {string} message - Not found message
     */
    notFound(res, message = 'Resource not found') {
        return res.status(404).json({
            success: false,
            message: message
        });
    }

    /**
     * Send created response
     * @param {Object} res - Express response object
     * @param {string} message - Success message
     * @param {Object} data - Created resource data
     */
    created(res, message, data = null) {
        return this.success(res, message, data, 201);
    }

    /**
     * Send unauthorized response
     * @param {Object} res - Express response object
     * @param {string} message - Unauthorized message
     */
    unauthorized(res, message = 'Unauthorized access') {
        return res.status(401).json({
            success: false,
            message: message
        });
    }

    /**
     * Send forbidden response
     * @param {Object} res - Express response object
     * @param {string} message - Forbidden message
     */
    forbidden(res, message = 'Access forbidden') {
        return res.status(403).json({
            success: false,
            message: message
        });
    }
}

module.exports = new ResponseHelper();