import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';

@Injectable({ providedIn: 'root' })
export class AuthService {
    getToken() {
        return localStorage.getItem('token');
    }

    decodeToken(token: string): any {
        try {
            return jwtDecode(token);
        } catch (err) {
            console.error('❌ Failed to decode token:', err);
            return null;
        }
    }

    isTokenExpired(token: string): boolean {
        const decoded = this.decodeToken(token);
        if (!decoded || !decoded.exp) {
            console.log('⚠️ Token has no expiration or is invalid');
            return true;
        }

        const now = Math.floor(Date.now() / 1000);
        const isExpired = decoded.exp < now;

        if (isExpired) {
            console.log('⚠️ Token expired at:', new Date(decoded.exp * 1000));
        }

        return isExpired;
    }

    isLoggedIn(): boolean {
        const token = this.getToken();
        if (!token) {
            console.log('⚠️ No token found in localStorage');
            return false;
        }

        const expired = this.isTokenExpired(token);
        if (expired) {
            console.log('⚠️ Token is expired, clearing localStorage');
            this.logout();
            return false;
        }

        return true;
    }

    validateToken(): boolean {
        const token = this.getToken();
        if (!token) {
            console.error('❌ No token available');
            this.logout();
            return false;
        }

        // Check JWT format (3 parts)
        const parts = token.split('.');
        if (parts.length !== 3) {
            console.error('❌ Invalid token format');
            this.logout();
            return false;
        }

        if (this.isTokenExpired(token)) {
            console.error('❌ Token is expired');
            this.logout();
            return false;
        }

        return true;
    }

    logout() {
        console.log('🚪 Logging out and clearing localStorage');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
}
