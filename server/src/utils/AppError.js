/**
 * An error we expect and want to show to the user.
 * `errors` is optional and maps a form field to its message, e.g. { value: '...' }.
 */
class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

module.exports = AppError;
