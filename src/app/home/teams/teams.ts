import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpClientModule } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { Backend_url } from '../../env';

interface Member {
  user_Id: number;
  username: string;
  email?: string;
  role: string;
  position: string;
  avatar?: string;
  bio?: string;
  skills?: string[];
  mobile?: string;
  dob?: string;
  gender?: string;
}

interface Project {
  projectId?: number;
  name: string;
  description: string;
  status: string;
  category: string;
  priority: string;
  startDate: string;
  dueDate: string;
  clientName: string;
  budget: number;
  projectManager: number;
  progressPercentage?: number;
  teamMembers?: number[];
  expanded?: boolean;
  fullTeam?: Member[];
}

@Component({
  selector: 'app-teams',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './teams.html',
  styleUrls: ['./teams.scss']
})
export class Teams implements OnInit {
  constructor(private http: HttpClient, private router: Router) { }

  user: any = {};
  searchText = '';
  filterStatus = 'all';
  viewMode: 'grid' | 'list' = 'list';
  loading = true;
  projects: Project[] = [];
  filteredProjects: Project[] = [];
  showAddProject = false;
  isSubmitting = false;
  newProject: Project = this.getEmptyProject();

  // For selected team member
  selectedMember: Member | null = null;
  memberLoading = false;
  memberError: string | null = null;

  private apiUrl = `${Backend_url}/projects`;
  private userApi = `${Backend_url}/users`;

  ngOnInit() {
    this.user = JSON.parse(localStorage.getItem('user') || '{}');
    const today = new Date().toISOString().split('T')[0];
    this.newProject.projectManager = this.user.user_Id;
    this.newProject.startDate = today;
    this.newProject.dueDate = today;

    this.fetchProjectsByUser(this.user.user_Id);
  }

  private getEmptyProject(): Project {
    const today = new Date().toISOString().split('T')[0];
    return {
      name: '',
      description: '',
      category: 'Web Development',
      status: 'Planning',
      priority: 'Medium',
      startDate: today,
      dueDate: today,
      clientName: '',
      budget: 0,
      projectManager: this.user?.user_Id || 1,
      progressPercentage: 0,
      teamMembers: [],
      fullTeam: []
    };
  }

  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({ Authorization: `Bearer ${token || ''}` })
    };
  }

  async fetchProjectsByUser(userId: number) {
    this.loading = true;
    try {
      const projects = await firstValueFrom(
        this.http.get<Project[]>(`${this.apiUrl}/user/${userId}`, this.getAuthHeaders())
      );

      const projectsWithMembers = await Promise.all(
        projects.map(async p => {
          const fullTeam: Member[] = p.teamMembers
            ? await Promise.all(p.teamMembers.map(id => this.fetchUserById(id)))
            : [];
          return { ...p, expanded: false, progressPercentage: p.progressPercentage || 0, fullTeam };
        })
      );

      this.projects = projectsWithMembers;
      this.filteredProjects = [...this.projects];
    } catch (err) {
      console.error('Error fetching projects:', err);
      this.projects = [];
      this.filteredProjects = [];
    } finally {
      this.loading = false;
    }
  }

  async fetchUserById(userId: number): Promise<Member> {
    try {
      const response: any = await firstValueFrom(
        this.http.get(`${this.userApi}/${userId}`, this.getAuthHeaders())
      );
      return response.user; // Extract the user object from the response
    } catch {
      return {
        user_Id: userId,
        username: 'Unknown User',
        role: 'Team Member',
        position: 'Developer',
        email: 'unknown@example.com'
      };
    }
  }

  // Fetch selected team member
  async fetchTeamMember(userId: number) {
    if (!userId) return;

    this.memberLoading = true;
    this.memberError = null;
    this.selectedMember = null;

    try {
      const response: any = await firstValueFrom(
        this.http.get(`${this.userApi}/${userId}`, this.getAuthHeaders())
      );
      this.selectedMember = response.user; // Extract the user object from the response
    } catch (err) {
      console.error('Error fetching member:', err);
      this.memberError = 'Failed to fetch team member';
    } finally {
      this.memberLoading = false;
    }
  }

  toggleExpand(project: Project) {
    project.expanded = !project.expanded;
  }

  applyFilters() {
    const text = this.searchText.toLowerCase();
    this.filteredProjects = this.projects.filter(project => {
      const matchesStatus = this.filterStatus === 'all' || project.status === this.filterStatus;
      const matchesSearch =
        project.name.toLowerCase().includes(text) ||
        project.description.toLowerCase().includes(text) ||
        project.clientName.toLowerCase().includes(text);
      return matchesStatus && matchesSearch;
    });
  }

  switchView(mode: 'grid' | 'list') {
    this.viewMode = mode;
  }

  openAddProject() {
    this.newProject = this.getEmptyProject();
    this.showAddProject = true;
  }

  async submitProject() {
    if (!this.newProject.name || !this.newProject.description || !this.newProject.startDate || !this.newProject.dueDate) {
      alert('Please fill all required fields.');
      return;
    }

    if (new Date(this.newProject.dueDate) < new Date(this.newProject.startDate)) {
      alert('Due Date cannot be before Start Date.');
      return;
    }

    this.isSubmitting = true;

    const payload = {
      ...this.newProject,
      startDate: new Date(this.newProject.startDate).toISOString(),
      dueDate: new Date(this.newProject.dueDate).toISOString(),
      teamMembers: [this.newProject.projectManager]
    };

    try {
      const createdProject = await firstValueFrom(
        this.http.post<Project>(this.apiUrl, payload, this.getAuthHeaders())
      );

      const fullTeam: Member[] = createdProject.teamMembers
        ? await Promise.all(createdProject.teamMembers.map(id => this.fetchUserById(id)))
        : [];

      this.projects.unshift({ ...createdProject, expanded: false, progressPercentage: createdProject.progressPercentage || 0, fullTeam });
      this.filteredProjects = [...this.projects];

      alert('Project created successfully!');
      this.showAddProject = false;
      this.fetchProjectsByUser(this.user.user_Id);
    } catch (err: any) {
      console.error('Error creating project:', err);
      alert(err.error?.message || 'Server error. Please try again.');
    } finally {
      this.isSubmitting = false;
    }
  }

  closeAddProject() {
    if (!this.isSubmitting) this.showAddProject = false;
  }

  getProgressStyle(progress: number = 0): any {
    return {
      background: `conic-gradient(#0b84ff 0deg, #0b84ff ${progress * 3.6}deg, #eee 0deg)`
    };
  }

  openProject(projectId?: number) {
    if (!projectId) return;
    this.router.navigate(['/project', projectId]);
  }
}
