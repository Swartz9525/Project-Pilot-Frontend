import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Observable, map, startWith } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Backend_url } from '../../../env';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    CommonModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatFormFieldModule
  ],
  templateUrl: './profile.html',
  styleUrls: ['./profile.scss']
})
export class Profile implements OnInit {
  @ViewChild('chipList') chipList: any; // works without MatChipGrid type

  user: any = {}; // entire user object
  skillCtrl = new FormControl(''); // input for skills
  separatorKeysCodes: number[] = [ENTER, COMMA];
  allSkills: string[] = [
    'JavaScript', 'TypeScript', 'Angular', 'React', 'Node.js', 'Python', 'Java', 'CSS', 'HTML'
  ];
  filteredSkills: Observable<string[]> = new Observable();

  constructor(private http: HttpClient) { }

  ngOnInit() {
    const localUser = localStorage.getItem('user');
    if (localUser) {
      this.user = JSON.parse(localUser);
      if (!this.user.skills) this.user.skills = [];
    }

    this.filteredSkills = this.skillCtrl.valueChanges.pipe(
      startWith(''),
      map((skill: string | null) => skill ? this._filter(skill) : this.allSkills.slice())
    );
  }

  addSkill(event: any) {
    const value = (event.value || '').trim();
    if (value && !this.user.skills.includes(value)) this.user.skills.push(value);
    if (event.chipInput) event.chipInput.clear();
    this.skillCtrl.setValue(null);
  }

  removeSkill(skill: string) {
    const index = this.user.skills.indexOf(skill);
    if (index >= 0) this.user.skills.splice(index, 1);
  }

  selectedSkill(event: MatAutocompleteSelectedEvent) {
    const value = event.option.viewValue;
    if (!this.user.skills.includes(value)) this.user.skills.push(value);
    this.skillCtrl.setValue(null);
  }

  private _filter(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.allSkills.filter(
      skill => skill.toLowerCase().includes(filterValue) && !this.user.skills.includes(skill)
    );
  }

  onSave() {
    // Save only editable fields
    const updatePayload = {
      mobile: this.user.mobile,
      bio: this.user.bio,
      skills: this.user.skills
    };

    this.http.put(`${Backend_url}/profiles/${this.user.user_Id}`, updatePayload)
      .subscribe({
        next: () => {
          alert('Profile updated successfully!');
          // Update local storage
          const localUser = { ...this.user, ...updatePayload };
          localStorage.setItem('user', JSON.stringify(localUser));
          this.user = localUser;
        },
        error: err => {
          console.error('Profile update failed:', err);
          alert('Failed to update profile. Try again.');
        }
      });
  }
}
