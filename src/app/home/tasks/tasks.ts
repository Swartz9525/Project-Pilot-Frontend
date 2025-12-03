import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DatePipe, NgFor, NgIf, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Backend_url } from '../../env';

interface Task {
  taskId: number;
  title: string;
  description: string;
  priority: string;
  createdDate: string;
  dueDate: string;
  completeDate?: string;
  assignedTo: number[];
  completed: boolean;
}

interface ProjectTaskGroup {
  projectId: number;
  tasks: Task[];
  summary?: { total: number; pending: number; completed: number };
}

@Component({
  selector: 'app-your-tasks',
  standalone: true,
  imports: [DatePipe, TitleCasePipe, NgFor, NgIf, FormsModule],
  templateUrl: './tasks.html',
  styleUrls: ['./tasks.scss']
})
export class Tasks implements OnInit {

  projectTasks: ProjectTaskGroup[] = [];
  filteredProjects: ProjectTaskGroup[] = [];

  API = `${Backend_url}/tasks`;
  user_Id: number = 0;

  // Filter state
  filters = {
    search: '',
    priority: '',
    status: ''
  };

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    const userData = localStorage.getItem("user");
    if (!userData) return console.error("User not found in localStorage");

    const userObj = JSON.parse(userData);
    this.user_Id = userObj.user_Id;

    this.loadUserTasks();
  }

  // -----------------------------
  // Load tasks from API
  // -----------------------------
  loadUserTasks() {
    this.http.get<ProjectTaskGroup[]>(`${this.API}/user/${this.user_Id}`).subscribe({
      next: (res) => {
        this.projectTasks = res;

        // Compute summary for each project
        this.applyProjectSummary();

        // Initialize filteredProjects
        this.filteredProjects = JSON.parse(JSON.stringify(this.projectTasks));
      },
      error: (err) => console.error('Error loading user tasks', err)
    });
  }

  // -----------------------------
  // Compute summary counts
  // -----------------------------
  applyProjectSummary() {
    this.projectTasks.forEach(project => {
      const tasks = project.tasks ?? [];
      project.summary = {
        total: tasks.length,
        pending: tasks.filter(t => !t.completed).length,
        completed: tasks.filter(t => t.completed).length
      };
    });
  }

  // -----------------------------
  // Apply filters
  // -----------------------------
  applyFilters() {
    this.filteredProjects = this.projectTasks.map(project => {
      const filteredTasks = project.tasks.filter(task => {
        const matchesSearch =
          !this.filters.search ||
          task.title.toLowerCase().includes(this.filters.search.toLowerCase()) ||
          (task.description ?? '').toLowerCase().includes(this.filters.search.toLowerCase());

        const matchesPriority =
          !this.filters.priority || task.priority.toLowerCase() === this.filters.priority.toLowerCase();

        const matchesStatus =
          !this.filters.status ||
          (this.filters.status === 'completed' && task.completed) ||
          (this.filters.status === 'pending' && !task.completed);

        return matchesSearch && matchesPriority && matchesStatus;
      });

      return {
        ...project,
        tasks: filteredTasks,
        summary: {
          total: project.tasks.length,
          pending: project.tasks.filter(t => !t.completed).length,
          completed: project.tasks.filter(t => t.completed).length
        }
      };
    });
  }

  // -----------------------------
  // Toggle task completed
  // -----------------------------
  toggleTask(projectId: number, task: Task) {
    if (!task.taskId) return console.error('taskId is undefined');

    const newStatus = !task.completed;

    this.http.put(`${this.API}/toggle/${projectId}/${task.taskId}`, { completed: newStatus }).subscribe({
      next: () => {
        task.completed = newStatus;
        task.completeDate = newStatus ? new Date().toISOString() : undefined;

        // Update summary and filtered tasks instantly
        this.applyProjectSummary();
        this.applyFilters();
      },
      error: (err) => console.error('Failed to toggle task', err)
    });
  }
}
