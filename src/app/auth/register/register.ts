import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Backend_url } from '../../env';
import {
  isValidEmail,
  isValidPassword,
  isValidMobile,
  isValidUsername,
  validateAge
} from '../../utils/validators';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrls: ['./register.scss'],
})
export class Register {

  // Form Fields
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  mobile = '';
  dob: string = '';
  gender = '';
  role = '';

  loading = false;
  maxDate: string; // Maximum date for DOB (today)

  constructor(private router: Router, private http: HttpClient) {
    // Set max date to today
    const today = new Date();
    this.maxDate = today.toISOString().split('T')[0];
  }

  /**
   * Restrict mobile input to numbers only and max 10 digits
   */
  onMobileInput(event: any) {
    const input = event.target as HTMLInputElement;
    // Remove any non-digit characters
    let value = input.value.replace(/\D/g, '');
    // Limit to 10 digits
    if (value.length > 10) {
      value = value.slice(0, 10);
    }
    this.mobile = value;
    input.value = value;
  }

  onRegister() {
    // ===== VALIDATION ===== //
    if (
      !this.username ||
      !this.email ||
      !this.password ||
      !this.confirmPassword ||
      !this.mobile ||
      !this.dob ||
      !this.gender ||
      !this.role
    ) {
      alert('Please fill all fields');
      return;
    }

    // 🔒 Validate email format
    if (!isValidEmail(this.email)) {
      alert('Please enter a valid email address');
      return;
    }

    // 🔒 Validate username
    const usernameValidation = isValidUsername(this.username);
    if (!usernameValidation.valid) {
      alert(usernameValidation.message);
      return;
    }

    // 🔒 Validate password strength
    const passwordValidation = isValidPassword(this.password);
    if (!passwordValidation.valid) {
      alert(passwordValidation.message);
      return;
    }

    if (this.password !== this.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    // 🔒 Validate mobile number
    if (!isValidMobile(this.mobile)) {
      alert('Mobile number must be exactly 10 digits');
      return;
    }

    // 🔒 Validate age (must be at least 18 years old)
    const ageValidation = validateAge(this.dob, 18);
    if (!ageValidation.valid) {
      alert(ageValidation.message);
      return;
    }

    // ===== API CALL ===== //
    this.loading = true;

    const payload = {
      username: this.username.trim(),
      email: this.email.trim(),
      password: this.password,
      mobile: this.mobile.trim(),
      dob: this.dob,
      gender: this.gender,
      role: this.role
    };
    this.http.post(`${Backend_url}/register`, payload)

      .subscribe({
        next: (res: any) => {
          this.loading = false;

          alert(`Welcome, ${res.user.username || this.username}! Your account has been created.`);

          // Save in localStorage
          localStorage.setItem('user', JSON.stringify(res.user));

          // Redirect
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.loading = false;
          console.error('❌ Registration failed:', err);
          alert(err.error?.message || 'Registration failed. Please try again.');
        }
      });
  }
}
