import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

/**
 * Generate a test JWT token
 */
export function generateTestToken(payload: {
    userId: string;
    email: string;
    role: string;
}) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

/**
 * Create a test user payload
 */
export function createTestUser(role: 'ADMIN' | 'USER' = 'USER') {
    return {
        userId: 'test-user-id-123',
        email: 'test@example.com',
        role,
    };
}

/**
 * Create admin test token
 */
export function createAdminToken() {
    const adminUser = createTestUser('ADMIN');
    return generateTestToken(adminUser);
}

/**
 * Create regular user test token
 */
export function createUserToken() {
    const regularUser = createTestUser('USER');
    return generateTestToken(regularUser);
}

/**
 * Get authorization header with Bearer token
 */
export function getAuthHeader(token: string) {
    return {
        Authorization: `Bearer ${token}`,
    };
}
