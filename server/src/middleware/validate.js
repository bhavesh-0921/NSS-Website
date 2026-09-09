const ApiError = require('../utils/ApiError');

// Zod validation middleware: parses req[source] and replaces it with the
// coerced/cleaned result, or fails with a 400.
const validate = (schema, source = 'body') => (req, res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const msg = first ? first.message : 'Invalid input';
    return next(ApiError.badRequest(msg, parsed.error.flatten()));
  }
  req[source] = parsed.data;
  next();
};

module.exports = validate;
