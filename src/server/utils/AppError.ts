// Custom error class carrying an HTTP status code, so services can signal failures without knowing about HTTP.
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message = "Bad request", details?: Record<string, string[]>) {
    return new AppError(400, message, details);
  }
  static unauthorized(message = "Authentication required") {
    return new AppError(401, message);
  }
  static notFound(message = "Resource not found") {
    return new AppError(404, message);
  }
  static conflict(message = "Conflict") {
    return new AppError(409, message);
  }
}