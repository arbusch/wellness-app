// api/middleware/errorHandler.js
// COMPREHENSIVE ERROR HANDLING FOR ALL REQUIREMENTS

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.message
    });
  }

  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      error: 'Database validation error',
      details: err.errors.map(e => e.message)
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      error: 'Duplicate entry',
      details: 'This record already exists'
    });
  }

  // OpenAI API errors
  if (err.response?.status === 429) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      details: 'Please try again in a few moments',
      retry_after: err.response.headers['retry-after']
    });
  }

  if (err.response?.status === 401) {
    return res.status(500).json({
      error: 'AI service configuration error',
      details: 'Please contact support'
    });
  }

  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      error: 'Service unavailable',
      details: 'Unable to connect to required services'
    });
  }

  if (err.code === 'ETIMEDOUT') {
    return res.status(504).json({
      error: 'Request timeout',
      details: 'The operation took too long to complete'
    });
  }

  // Default error
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

module.exports = errorHandler;