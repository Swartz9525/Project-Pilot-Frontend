import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Backend_url } from '../../env';

interface Project {
  projectId: number; // matches backend
  name: string;
  description: string;
  status: 'Planning' | 'In Progress' | 'Testing' | 'On Hold' | 'Completed' | 'Cancelled';
  priority: 'High' | 'Medium' | 'Low';
  progressPercentage: number;
  startDate: string;
  dueDate: string;
  createdAt: string;
  budget: number;
  teamMembers: number[]; // array of user IDs
  expanded?: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class Dashboard implements OnInit {
  searchText = '';
  filterStatus: Project['status'] | 'all' = 'all';
  isGrid = true;
  projects: Project[] = [];
  filtered: Project[] = [];
  loading = true;
  API = `${Backend_url}/projects`;

  // stats
  totalProjects = 0;
  planning = 0;
  holdProjects = 0;
  inProgress = 0;
  testing = 0;
  completed = 0;
  cancelled = 0;

  user_Id: number = 0;

  constructor(private http: HttpClient, private router: Router) { }

  ngOnInit(): void {
    const userData = localStorage.getItem('user');
    if (!userData) {
      console.error('User not found in localStorage');
      return;
    }
    const userObj = JSON.parse(userData);
    this.user_Id = userObj.user_Id;

    this.loadProjects();
  }

  loadProjects() {
    this.loading = true;
    this.http.get<Project[]>(`${this.API}/user/${this.user_Id}`).subscribe({
      next: (res) => {
        this.projects = res;      // already filtered by backend
        this.filtered = [...this.projects];
        this.calculateStats();
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load projects', err);
        this.loading = false;
      }
    });
  }


  applyFilters() {
    const q = this.searchText.trim().toLowerCase();
    this.filtered = this.projects
      .filter(p => this.filterStatus === 'all' || p.status === this.filterStatus)
      .filter(p => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }

  toggleGrid() {
    this.isGrid = !this.isGrid;
  }

  goToProject(projectId: number) {
    this.router.navigate([`/project/${projectId}`]);
  }

  calculateStats() {
    this.totalProjects = this.projects.length;

    this.planning = this.projects.filter(p => p.status === 'Planning').length;
    this.holdProjects = this.projects.filter(p => p.status === 'On Hold').length;
    this.inProgress = this.projects.filter(p => p.status === 'In Progress').length;
    this.testing = this.projects.filter(p => p.status === 'Testing').length;
    this.completed = this.projects.filter(p => p.status === 'Completed').length;
    this.cancelled = this.projects.filter(p => p.status === 'Cancelled').length;
  }
}
