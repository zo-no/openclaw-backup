/**
 * ProductBoard API Error Handling
 */
export declare class ProductBoardError extends Error {
    readonly code: string;
    readonly statusCode: number;
    readonly details?: Record<string, unknown>;
    constructor(message: string, code: string, statusCode: number, details?: Record<string, unknown>);
    toJSON(): {
        name: string;
        message: string;
        code: string;
        statusCode: number;
        details: Record<string, unknown> | undefined;
    };
}
export declare class AuthenticationError extends ProductBoardError {
    constructor(message?: string);
}
export declare class AuthorizationError extends ProductBoardError {
    constructor(message?: string);
}
export declare class NotFoundError extends ProductBoardError {
    constructor(resource: string, id: string);
}
export declare class RateLimitError extends ProductBoardError {
    readonly retryAfter: number;
    constructor(retryAfter?: number);
}
export declare class ValidationError extends ProductBoardError {
    constructor(message: string, details?: Record<string, unknown>);
}
export declare class ServerError extends ProductBoardError {
    constructor(message?: string);
}
/**
 * Check if an error is retryable
 */
export declare function isRetryableError(error: unknown): boolean;
/**
 * Get retry delay for an error
 */
export declare function getRetryDelay(error: unknown, attempt: number): number;
/**
 * Parse API error response into appropriate error class
 */
export declare function parseApiError(statusCode: number, responseData?: unknown, retryAfterHeader?: string): ProductBoardError;
