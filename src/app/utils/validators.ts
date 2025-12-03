/**
 * Frontend Validation Utilities
 * Reusable validation functions for Angular components
 */

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
}

/**
 * Validate password strength
 */
export function isValidPassword(password: string): { valid: boolean; message: string } {
    if (!password) {
        return { valid: false, message: 'Password is required' };
    }

    if (password.length < 6) {
        return { valid: false, message: 'Password must be at least 6 characters long' };
    }

    if (!/\d/.test(password)) {
        return { valid: false, message: 'Password must contain at least one number' };
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one special character' };
    }

    return { valid: true, message: 'Password is strong' };
}

/**
 * Validate mobile number (10 digits)
 */
export function isValidMobile(mobile: string): boolean {
    if (!mobile) return false;
    const mobileRegex = /^[0-9]{10}$/;
    return mobileRegex.test(mobile.trim());
}

/**
 * Validate date format (YYYY-MM-DD)
 */
export function isValidDate(date: string): boolean {
    if (!date) return false;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) return false;

    const parsedDate = new Date(date);
    return parsedDate instanceof Date && !isNaN(parsedDate.getTime());
}

/**
 * Validate age from date of birth
 */
export function validateAge(dob: string, minAge: number): { valid: boolean; message: string } {
    if (!isValidDate(dob)) {
        return { valid: false, message: 'Invalid date format' };
    }

    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    if (age < minAge) {
        return { valid: false, message: `You must be at least ${minAge} years old` };
    }

    return { valid: true, message: 'Age is valid' };
}

/**
 * Validate date range
 */
export function validateDateRange(startDate: string, endDate: string): { valid: boolean; message: string } {
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
        return { valid: false, message: 'Invalid date format' };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
        return { valid: false, message: 'Start date must be before end date' };
    }

    return { valid: true, message: 'Date range is valid' };
}

/**
 * Validate username
 */
export function isValidUsername(username: string): { valid: boolean; message: string } {
    if (!username) {
        return { valid: false, message: 'Username is required' };
    }

    const trimmed = username.trim();

    if (trimmed.length < 3) {
        return { valid: false, message: 'Username must be at least 3 characters' };
    }

    if (trimmed.length > 30) {
        return { valid: false, message: 'Username must not exceed 30 characters' };
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
        return { valid: false, message: 'Username can only contain letters, numbers, underscore, and hyphen' };
    }

    return { valid: true, message: 'Username is valid' };
}

/**
 * Check if passwords match
 */
export function passwordsMatch(password: string, confirmPassword: string): boolean {
    return password === confirmPassword && password.length > 0;
}
