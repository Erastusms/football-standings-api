/**
 * Centralized Error Handling Middleware
 * Catches all errors and sends consistent error responses
 */

const responseHelper = require('../utils/response.helper');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
    // Log error for debugging
    console.error('❌ Error Handler Caught:', {
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
        path: req.path,
        method: req.method
    });

    // Default values
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal server error';
    let details = err.details || null;

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation failed';
    }

    if (err.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid data format';
    }

    if (err.code === '23505') { // PostgreSQL unique violation
        statusCode = 409;
        message = 'Duplicate entry';
    }

    if (err.code === '23503') { // PostgreSQL foreign key violation
        statusCode = 400;
        message = 'Referenced record does not exist';
    }

    // Database connection errors
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
        statusCode = 503;
        message = 'Database connection failed';
    }

    // Send error response
    return responseHelper.error(
        res,
        message,
        process.env.NODE_ENV === 'development' ? err.message : details,
        statusCode
    );
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res, next) => {
    return responseHelper.notFound(
        res,
        `Endpoint not found: ${req.method} ${req.path}`
    );
};

module.exports = {
    errorHandler,
    notFoundHandler
};