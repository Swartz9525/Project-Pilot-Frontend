import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { isValidPassword } from '../../../utils/validators';
import { Backend_url } from '../../../env';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './security.html',
  styleUrls: ['./security.scss'],
})
export class Security {
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  twoFAEnabled = false;

  loading = false;

  recentLogins = [
    { device: 'Chrome on Windows', location: 'Delhi, India', time: '2 hours ago' },
    { device: 'Safari on iPhone', location: 'Mumbai, India', time: 'Yesterday' },
    { device: 'Edge on Laptop', location: 'Bangalore, India', time: '3 days ago' },
  ];

  private apiUrl = Backend_url;

  constructor(private http: HttpClient) { }

  /** Change user password */
  async changePassword() {
    // 🔒 Validate all fields are filled
    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      alert('Please fill all fields.');
      return;
    }

    // 🔒 Validate passwords match
    if (this.newPassword !== this.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }

    // 🔒 Validate new password is different from current
    if (this.currentPassword === this.newPassword) {
      alert('New password must be different from current password');
      return;
    }

    // 🔒 Validate password strength
    const passwordValidation = isValidPassword(this.newPassword);
    if (!passwordValidation.valid) {
      alert(passwordValidation.message);
      return;
    }

    this.loading = true;

    try {
      const payload = {
        currentPassword: this.currentPassword,
        newPassword: this.newPassword
      };

      const response: any = await firstValueFrom(
        this.http.put(`${this.apiUrl}/change-password`, payload)
      );

      alert(response.message || 'Password updated successfully!');
      this.currentPassword = this.newPassword = this.confirmPassword = '';
    } catch (err: any) {
      console.error(err);
      alert(err.error?.message || 'Failed to update password');
    } finally {
      this.loading = false;
    }
  }

  /** Toggle 2FA status */
  async toggle2FA() {
    this.twoFAEnabled = !this.twoFAEnabled;
  }
}
