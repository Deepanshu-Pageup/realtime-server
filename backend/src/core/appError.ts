export interface AppErrorOptions {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
  details?: unknown;
}

/**
 * Application-level error with HTTP status code, machine-readable code, and optional details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message);
    this.name = new.target.name;
    this.statusCode = options.statusCode ?? 500;
    this.code = options.code ?? "INTERNAL_ERROR";
    this.isOperational = options.isOperational ?? true;

    if (options.details !== undefined) {
      this.details = options.details;
    }

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, new.target);
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(message, {
      statusCode: 400,
      code: "BAD_REQUEST",
      details,
    });
  }

  static unauthorized(message = "Unauthorized"): AppError {
    return new AppError(message, {
      statusCode: 401,
      code: "UNAUTHORIZED",
    });
  }

  static forbidden(message = "Forbidden"): AppError {
    return new AppError(message, {
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  static notFound(message = "Resource not found"): AppError {
    return new AppError(message, {
      statusCode: 404,
      code: "NOT_FOUND",
    });
  }

  static conflict(message: string, details?: unknown): AppError {
    return new AppError(message, {
      statusCode: 409,
      code: "CONFLICT",
      details,
    });
  }

  static internal(message = "Internal server error"): AppError {
    return new AppError(message, {
      statusCode: 500,
      code: "INTERNAL_ERROR",
      isOperational: false,
    });
  }
}
