import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Chart } from 'chart.js/auto';
import { NgFor } from '@angular/common';
import { Backend_url } from '../../env';

interface ProjectSummary {
  projectId: number;
  name?: string;
  summary: {
    total: number;
    completed: number;
    pending: number;
  };
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [NgFor],
  templateUrl: './analytics.html',
  styleUrls: ['./analytics.scss']
})
export class Analytics implements OnInit {

  projects: ProjectSummary[] = [];
  filter: 'today' | 'week' | 'month' | 'all' = 'all';

  totalTasks = 0;
  completedTasks = 0;
  pendingTasks = 0;

  chart: Chart | null = null;

  private API = Backend_url;
  private userId = 0;

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    const userData = localStorage.getItem('user');
    if (!userData) return console.error('User not found in localStorage');

    const parsedUser = JSON.parse(userData);
    if (!parsedUser.user_Id) return console.error('Invalid user data in localStorage');

    this.userId = parsedUser.user_Id;
    this.loadData();
  }

  // -------------------------
  // LOAD ANALYTICS DATA
  // -------------------------
  loadData() {
    this.http.get<{ success: boolean; projects: ProjectSummary[] }>(`${this.API}/analytics/${this.userId}`)
      .subscribe({
        next: (res) => {
          if (!res.success) return console.error('Failed to fetch analytics data');
          this.projects = res.projects || [];
          this.computeSummary();
        },
        error: (err) => console.error('Failed to fetch analytics', err)
      });
  }

  // -------------------------
  // APPLY FILTER (just updates UI)
  // -------------------------
  applyFilter(type: 'today' | 'week' | 'month' | 'all') {
    this.filter = type;
    console.log("Filter applied:", type);

    // If later you add date-based analytics, apply logic here
  }

  // -------------------------
  // CALCULATE TOTAL SUMMARY
  // -------------------------
  private computeSummary() {
    this.totalTasks = this.projects.reduce((sum, p) => sum + p.summary.total, 0);
    this.completedTasks = this.projects.reduce((sum, p) => sum + p.summary.completed, 0);
    this.pendingTasks = this.projects.reduce((sum, p) => sum + p.summary.pending, 0);

    this.renderChart();
  }

  // -------------------------
  // RENDER CHART
  // -------------------------
  private renderChart() {
    const labels = ['Completed', 'Pending'];
    const data = [this.completedTasks, this.pendingTasks];

    if (this.chart) {
      this.chart.data.datasets[0].data = data;
      this.chart.update();
      return;
    }

    const canvas = document.getElementById('taskChart') as HTMLCanvasElement;
    if (!canvas) return;

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Tasks',
          data,
          backgroundColor: ['#4caf50', '#f44336']
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }
}
