import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { isValidEmail } from '../../utils/validators';
import { Backend_url } from '../../env';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.scss'],
})
export class Login {
  email = '';
  password = '';
  loading = false;

  constructor(private router: Router, private http: HttpClient) { }

  onLogin() {
    // 🔒 Validate email format
    if (!this.email || this.email.trim() === '') {
      alert('Please enter your email');
      return;
    }

    if (!isValidEmail(this.email)) {
      alert('Please enter a valid email address');
      return;
    }

    // 🔒 Validate password
    if (!this.password || this.password.trim() === '') {
      alert('Please enter your password');
      return;
    }

    if (this.password.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    this.loading = true;

    this.http.post(`${Backend_url}/login`, {
      email: this.email.trim(),
      password: this.password,
    }).subscribe({
      next: (res: any) => {
        this.loading = false;

        // 🔥 Verify response has the token
        const token = res.token || res.accessToken;
        if (!token) {
          alert('Login succeeded but no token returned from server');
          console.error('❌ No token in login response:', res);
          return;
        }

        console.log('✅ Login successful:', res);
        console.log('🔑 Storing JWT token in localStorage:', token);

        // Save JWT token
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(res.user));

        alert(`Welcome back, ${res.user.username || 'User'}!`);

        // Navigate to dashboard or home
        this.router.navigate(['']);
      },
      error: (err) => {
        this.loading = false;
        console.error('❌ Login failed:', err);
        alert(err.error?.message || 'Login failed. Please check your credentials.');
      }
    });
  }
}
