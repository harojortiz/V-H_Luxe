/**
 * Pagination utility for cursor-based pagination
 */

export interface PaginationParams {
    cursor?: string;
    limit?: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        nextCursor: string | null;
        hasMore: boolean;
        total?: number;
    };
}

/**
 * Default pagination limit
 */
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

/**
 * Parse pagination parameters from request
 */
export function parsePaginationParams(query: any): {
    cursor: string | undefined;
    limit: number;
} {
    const cursor = query.cursor as string | undefined;
    let limit = parseInt(query.limit as string) || DEFAULT_LIMIT;

    // Ensure limit is within bounds
    if (limit > MAX_LIMIT) {
        limit = MAX_LIMIT;
    }
    if (limit < 1) {
        limit = DEFAULT_LIMIT;
    }

    return { cursor, limit };
}

/**
 * Create paginated response
 */
export function createPaginatedResponse<T extends { id: string }>(
    data: T[],
    limit: number,
    total?: number
): PaginatedResponse<T> {
    const hasMore = data.length > limit;
    const items = hasMore ? data.slice(0, limit) : data;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return {
        data: items,
        pagination: {
            nextCursor,
            hasMore,
            total,
        },
    };
}

/**
 * Build Prisma cursor pagination options
 */
export function buildCursorPagination(
    cursor: string | undefined,
    limit: number
) {
    return {
        take: limit + 1, // Fetch one extra to determine if there are more
        ...(cursor && {
            skip: 1, // Skip the cursor
            cursor: {
                id: cursor,
            },
        }),
    };
}
