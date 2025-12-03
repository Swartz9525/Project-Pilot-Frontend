import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient, HttpClientModule, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { Backend_url } from '../../../env';

interface User {
  user_Id: number;
  username: string;
  email?: string;
  role: string;
  position?: string;
  avatar?: string;
  bio?: string;
  skills?: string[];
  mobile?: string;
  dob?: string;
  gender?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  user: User;
}

@Component({
  selector: 'app-user-detail',
  standalone: true,
  templateUrl: './user-detail.html',
  styleUrls: ['./user-detail.scss'],
  imports: [CommonModule, DatePipe, HttpClientModule]
})
export class UserDetail implements OnChanges {

  @Input() id: number | null = null; // ID passed from parent
  user: User | null = null;
  showFullDetails: boolean = false;
  loading: boolean = false;
  errorMessage: string | null = null;

  private apiBase = `${Backend_url}/users`;

  constructor(private http: HttpClient) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['id'] && this.id != null) {
      this.fetchUser();
    }
  }

  /** Helper to get Authorization header */
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({ Authorization: `Bearer ${token || ''}` })
    };
  }

  fetchUser() {
    if (!this.id) return;

    this.loading = true;
    this.errorMessage = null;

    const url = `${this.apiBase}/${this.id}`;

    this.http.get<ApiResponse>(url, this.getAuthHeaders())
      .pipe(
        catchError((error: HttpErrorResponse) => {
          this.errorMessage = 'Failed to fetch user data';
          console.error('API Error:', error);
          this.loading = false;
          return throwError(() => error);
        })
      )
      .subscribe((res) => {
        if (res.success && res.user) {
          this.user = res.user;
        } else {
          this.errorMessage = res.message || 'Invalid response from server';
        }
        this.loading = false;
        console.log('User fetched:', this.user);
      });
  }

  toggleDetails() {
    this.showFullDetails = !this.showFullDetails;
  }
}
