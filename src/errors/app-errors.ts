// Business exceptions thrown by services and repositories.
// They know nothing about HTTP: errorHandler maps each class to a status code.
// The message is meant for the user and is sent as is in { error }.

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

// Invalid input data → 400
export class ValidationError extends AppError {}

// No valid session → 401
export class UnauthorizedError extends AppError {}

// Logged in, but not allowed to access this resource → 403
export class ForbiddenError extends AppError {}

// Resource not found → 404
export class NotFoundError extends AppError {}

// Conflict with existing data (e.g. duplicate) → 409
export class ConflictError extends AppError {}

// External dependency disabled or unavailable (e.g. file storage) → 503
export class ServiceUnavailableError extends AppError {}
