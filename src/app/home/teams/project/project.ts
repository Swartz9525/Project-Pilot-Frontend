import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { UserDetail } from '../user-detail/user-detail';
import { Backend_url } from '../../../env';

// -------------------------
// Interfaces
// -------------------------
interface Member {
  user_Id: number;
  username: string;
  email?: string;
}

interface Task {
  taskId: number;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  createdDate?: string;
  dueDate: string;
  completeDate?: string;
  assignedTo: number[];
  completed: boolean;
}

interface Project {
  projectId: number;
  name: string;
  description: string;
  clientName: string;
  priority: string;
  dueDate: string;
  startDate: string;
  status: string;
  teamMembers: number[];
  members: Member[];
  tasks: Task[];
  progressPercentage?: number;
}

@Component({
  selector: 'app-project',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, UserDetail],
  templateUrl: './project.html',
  styleUrls: ['./project.scss']
})
export class ProjectPage implements OnInit {

  projectId!: number;
  project: Project | null = null;
  allUsers: Member[] = [];
  loading = true;

  newMemberId: number | null = null;
  newTask: Partial<Task> = { assignedTo: [], priority: 'low' };

  editingTaskId: number | null = null;
  editCache: Partial<Task> = {};

  // Project editing
  editingProject: boolean = false;
  editProjectCache: { status?: string; priority?: string } = {};

  today: string = '';

  private api = Backend_url;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.today = new Date().toISOString().split('T')[0];

    const idFromURL = this.route.snapshot.paramMap.get('id');
    if (!idFromURL) {
      console.error('Project ID missing');
      this.router.navigate(['/projects']);
      return;
    }
    this.projectId = Number(idFromURL);

    this.fetchAllUsers();
    this.fetchProject();
  }

  /** Helper to get Authorization headers */
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return { headers: new HttpHeaders({ Authorization: `Bearer ${token || ''}` }) };
  }

  /** Fetch all users */
  fetchAllUsers(): void {
    this.http.get<{ success: boolean; message: string; users: Member[] }>(
      `${this.api}/users/`, this.getAuthHeaders()
    ).subscribe({
      next: (res) => {
        this.allUsers = Array.isArray(res.users) ? res.users : [];
        if (this.project) this.mapMembers();
      },
      error: (err) => console.error('Failed to fetch users:', err)
    });
  }

  /** Fetch project */
  fetchProject(): void {
    this.loading = true;
    this.http.get<Project>(`${this.api}/projects/${this.projectId}`, this.getAuthHeaders())
      .subscribe({
        next: (proj) => {
          this.project = proj;
          if (!this.project.tasks) this.project.tasks = [];
          if (!this.project.teamMembers) this.project.teamMembers = [];
          this.mapMembers();
          this.fetchTasks();
          this.loading = false;
        },
        error: (err) => {
          console.error(err);
          this.loading = false;
        }
      });
  }

  /** Map teamMembers to full users */
  mapMembers(): void {
    if (!this.project || !Array.isArray(this.project.teamMembers)) return;

    this.project.members = this.project.teamMembers.map(id => {
      const user = this.allUsers.find(u => u.user_Id === id);
      return user ? user : { user_Id: id, username: 'Unknown', email: '' };
    });
  }

  /** Fetch tasks */
  fetchTasks(): void {
    this.http.get<{ success: boolean; tasks: Task[] }>(
      `${this.api}/tasks/${this.projectId}`, this.getAuthHeaders()
    ).subscribe({
      next: (res) => {
        if (this.project) {
          this.project.tasks = Array.isArray(res.tasks) ? res.tasks : [];
          this.calculateProjectProgress();
        }
      },
      error: (err) => console.error(err)
    });
  }

  /** Calculate project progress based on completed tasks */
  calculateProjectProgress(): void {
    if (!this.project || !this.project.tasks || this.project.tasks.length === 0) {
      if (this.project) this.project.progressPercentage = 0;
      return;
    }

    const totalTasks = this.project.tasks.length;
    const completedTasks = this.project.tasks.filter(t => t.completed).length;
    const percentage = Math.round((completedTasks / totalTasks) * 100);

    this.project.progressPercentage = percentage;
    console.log(`Project progress: ${completedTasks}/${totalTasks} tasks completed (${percentage}%)`);
  }

  /** Enable project editing mode */
  editProject(): void {
    if (!this.project) return;
    this.editingProject = true;
    this.editProjectCache = {
      status: this.project.status,
      priority: this.project.priority
    };
  }

  /** Cancel project editing */
  cancelProjectEdit(): void {
    this.editingProject = false;
    this.editProjectCache = {};
  }

  /** Save project details - with API call to persist changes */
  updateProjectDetails(): void {
    if (!this.project || !this.editProjectCache.status) {
      alert('Please select a status');
      return;
    }

    const ok = confirm('Are you sure you want to update project details?');
    if (!ok) return;

    // Prepare update payload
    const updatePayload: any = {
      status: this.editProjectCache.status
    };

    if (this.editProjectCache.priority) {
      updatePayload.priority = this.editProjectCache.priority;
    }

    // Make API call to persist changes
    this.http.put(`${this.api}/projects/${this.projectId}`, updatePayload, this.getAuthHeaders())
      .subscribe({
        next: () => {
          // Update local project object after successful backend update
          this.project!.status = this.editProjectCache.status!;
          if (this.editProjectCache.priority) {
            this.project!.priority = this.editProjectCache.priority;
          }

          this.editingProject = false;
          this.editProjectCache = {};

          alert('Project details updated successfully!');
        },
        error: (err) => {
          console.error('Failed to update project:', err);
          alert('Failed to update project details. Please try again.');
          this.editingProject = false;
          this.editProjectCache = {};
        }
      });
  }

  /** Add member */
  addMember(): void {
    if (!this.newMemberId) return;

    this.http.put(
      `${this.api}/projects/${this.projectId}/add-member`,
      { user_Id: this.newMemberId },
      this.getAuthHeaders()
    ).subscribe({
      next: () => {
        this.newMemberId = null;
        this.fetchProject();
      },
      error: (err) => console.error(err)
    });
  }

  /** Remove member */
  removeMember = async (userId: number) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    try {
      const res: any = await this.http.put(
        `${this.api}/projects/${this.projectId}/remove-member`,
        { user_Id: userId },
        this.getAuthHeaders()
      ).toPromise();
      console.log(res);
      this.fetchProject();
    } catch (err: any) {
      if (err.status === 403 && err.error?.message) {
        alert(err.error.message);
      } else {
        console.error(err);
        alert('Failed to remove member.');
      }
    }
  };

  /** Add task */
  addTask(): void {
    if (!this.newTask.title || !this.newTask.description || !this.newTask.dueDate) {
      alert('Please fill title, description and due date.');
      return;
    }

    const payload = {
      projectId: this.projectId,
      title: this.newTask.title,
      description: this.newTask.description,
      priority: this.newTask.priority || 'low',
      dueDate: this.newTask.dueDate,
      assignedTo: this.newTask.assignedTo || []
    };

    this.http.post(`${this.api}/tasks`, payload, this.getAuthHeaders()).subscribe({
      next: () => {
        this.newTask = { assignedTo: [], priority: 'low' };
        this.fetchTasks();
        alert('Task added successfully!');
      },
      error: (err) => console.error(err)
    });
  }

  /** Edit task */
  editTask(t: Task): void {
    this.editingTaskId = t.taskId;
    this.editCache = {
      title: t.title,
      description: t.description,
      priority: t.priority,
      dueDate: t.dueDate,
      assignedTo: Array.isArray(t.assignedTo) ? [...t.assignedTo] : [],
      completed: t.completed
    };
  }

  cancelEdit(): void {
    this.editingTaskId = null;
    this.editCache = {};
  }

  saveUpdatedTask(taskId: number): void {
    if (!this.editCache.title || !this.editCache.description || !this.editCache.dueDate) {
      alert('Title, description, and due date are required.');
      return;
    }

    const ok = confirm('Are you sure you want to update this task?');
    if (!ok) return;

    const payload: any = {
      title: this.editCache.title,
      description: this.editCache.description,
      priority: this.editCache.priority,
      dueDate: this.editCache.dueDate,
      assignedTo: this.editCache.assignedTo || [],
      completed: !!this.editCache.completed
    };

    this.http.put(`${this.api}/tasks/${this.projectId}/${taskId}`, payload, this.getAuthHeaders())
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.fetchTasks();
          alert('Task updated successfully!');
        },
        error: (err) => console.error(err)
      });
  }

  confirmDelete(taskId: number): void {
    const ok = confirm('Are you sure you want to delete this task?');
    if (!ok) return;
    this.deleteTask(taskId);
  }

  deleteTask(taskId: number): void {
    this.http.delete(`${this.api}/tasks/${this.projectId}/${taskId}`, this.getAuthHeaders())
      .subscribe({
        next: () => {
          this.fetchTasks();
          alert('Task deleted successfully!');
        },
        error: (err) => console.error(err)
      });
  }

  /** Get username safely */
  getUsername(userId: number): string {
    if (!this.project?.members) return 'Unknown';
    const member = this.project.members.find(m => m.user_Id === userId);
    return member ? member.username : 'Unknown';
  }

  getProgressStyle(percentage?: number): string {
    const value = percentage ?? 0;
    return `conic-gradient(#4CAF50 ${value * 3.6}deg, #e6e6e6 0deg)`;
  }
}
