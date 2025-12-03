import { inject } from '@angular/core';
import {
    HttpRequest,
    HttpHandlerFn,
    HttpInterceptorFn,
    HttpErrorResponse
} from '@angular/common/http';

import { AuthService } from './auth.service';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const AuthInterceptor: HttpInterceptorFn = (
    req: HttpRequest<any>,
    next: HttpHandlerFn
) => {

    const auth = inject(AuthService);
    const router = inject(Router);
    const token = auth.getToken();

    console.log('🔍 AuthInterceptor - Token exists:', !!token);

    // Attach token only if it exists
    if (token) {
        console.log('🔑 Attaching token to request:', req.url);

        req = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
    } else {
        console.log('⚠️ No token available for request:', req.url);
    }

    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {

            if (error.status === 401) {
                console.error('❌ 401 Unauthorized - Token invalid/expired');
                console.log('🧹 Clearing localStorage & redirecting to login');

                auth.logout(); // remove token
                router.navigate(['/login']); // redirect to login
            }

            return throwError(() => error);
        })
    );
};
