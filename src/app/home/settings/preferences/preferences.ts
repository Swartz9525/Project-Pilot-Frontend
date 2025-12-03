import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-preferences',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './preferences.html',
  styleUrls: ['./preferences.scss'],
})
export class Preferences {
  theme = 'system';
  emailNotifications = true;
  pushNotifications = false;
  language = 'English';

  savePreferences() {
    alert('Preferences saved successfully!');
  }
}
