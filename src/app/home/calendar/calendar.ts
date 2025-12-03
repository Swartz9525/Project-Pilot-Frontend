import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Backend_url } from '../../env';
type CategoryKey = 'work' | 'meeting' | 'deadline' | 'personal' | 'other';
type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

interface User {
  id: number;
  name: string;
}

interface EventItem {
  _id?: string;
  users: number[];
  eventName: string;
  type: CategoryKey;
  date: string;
  time?: string;
  repeat?: RepeatType;
  repeatEnd?: string;
}

interface CalendarDay {
  date: Date;
  otherMonth: boolean;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  users?: any[];
  events?: EventItem[];
  event?: EventItem;
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './calendar.html',
  styleUrls: ['./calendar.scss'],
})
export class Calendar implements OnInit {
  today = new Date();
  currentMonth = this.today.getMonth();
  currentYear = this.today.getFullYear();

  selectedMonth = this.currentMonth;
  selectedYear = this.currentYear;

  availableYears: number[] = [];
  monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  calendarDays: CalendarDay[] = [];
  events: Record<string, EventItem[]> = {};
  selectedDate: Date | null = null;

  popupMode: 'list' | 'add' | 'edit' = 'list';
  editingEventId: string | null = null;

  newEventTitle = '';
  newEventCategory: CategoryKey = 'work';
  newEventTime = '';
  newEventRepeat: RepeatType = 'none';
  newEventRepeatEnd: string = '';
  selectedUsers: number[] = [];

  showUserDropdown = false;

  categories = [
    { key: 'work', label: 'Work', color: '#1e88e5' },
    { key: 'meeting', label: 'Meeting', color: '#6a1b9a' },
    { key: 'deadline', label: 'Deadline', color: '#f44336' },
    { key: 'personal', label: 'Personal', color: '#2e7d32' },
    { key: 'other', label: 'Other', color: '#ffb300' },
  ];

  users: User[] = [];
  noUsers: boolean = false;
  noEvents: boolean = false;

  isLoading = false;
  errorMessage = '';

  private userId: number = 0;
  private API = `${Backend_url}/calendar`;

  constructor(private http: HttpClient) { }

  ngOnInit() {
    this.initializeCalendar();
    this.loadInitialData();
  }

  private initializeCalendar() {
    const startYear = this.currentYear - 10;
    for (let i = 0; i < 20; i++) this.availableYears.push(startYear + i);
    this.generateCalendar(this.selectedMonth, this.selectedYear);
  }

  private loadInitialData() {
    const userData = localStorage.getItem('user');
    const user = userData ? JSON.parse(userData) : null;
    this.userId = user?.user_Id || 1;

    this.loadUsers();
    this.loadEvents();
  }

  // ----------------- API Methods -----------------
  async loadUsers() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const data: ApiResponse = await firstValueFrom(
        this.http.get<ApiResponse>(`${this.API}/users`)
      );

      if (data.success && Array.isArray(data.users) && data.users.length > 0) {
        this.users = data.users.map((u: any) => ({
          id: u.user_Id,
          name: u.username
        }));
        this.noUsers = false;
      } else {
        this.users = [];
        this.noUsers = true;
        this.errorMessage = data.message || 'No users available';
      }
    } catch (error) {
      console.error('Error loading users:', error);
      this.users = [];
      this.noUsers = true;
      this.errorMessage = 'Failed to load users. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  async loadEvents() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const data: ApiResponse = await firstValueFrom(
        this.http.get<ApiResponse>(`${this.API}/user/${this.userId}`)
      );

      if (data.success && Array.isArray(data.events)) {
        this.processEvents(data.events);
        this.noEvents = Object.keys(this.events).length === 0;
      } else {
        this.events = {};
        this.noEvents = true;
        this.errorMessage = data.message || 'No events found';
      }
    } catch (error) {
      console.error('Error loading events:', error);
      this.events = {};
      this.noEvents = true;
      this.errorMessage = 'Failed to load events. Please check your connection.';
    } finally {
      this.isLoading = false;
    }
  }

  async saveEvent() {
    if (!this.validateEventForm()) return;

    this.isLoading = true;
    this.errorMessage = '';

    // FIX: Ensure all user IDs are numbers
    const members = Array.from(new Set([
      Number(this.userId),
      ...this.selectedUsers.map(id => Number(id))
    ]));

    const eventData = {
      eventName: this.newEventTitle.trim(),
      type: this.newEventCategory,
      date: this.formatKey(this.selectedDate!),
      time: this.newEventTime || undefined,
      repeat: this.newEventRepeat,
      repeatEnd: this.newEventRepeatEnd || undefined,
      users: members,
    };

    console.log('📤 Sending event data to backend:', eventData);

    const isEditing = this.popupMode === 'edit';
    const eventId = this.editingEventId;
    const url = isEditing ? `${this.API}/${eventId}` : this.API;

    try {
      const data: ApiResponse = await firstValueFrom(
        isEditing
          ? this.http.put<ApiResponse>(url, eventData)
          : this.http.post<ApiResponse>(url, eventData)
      );

      console.log('📥 Server response:', data);

      if (data.success) {
        this.showNotification(
          isEditing ? 'Event updated successfully!' : 'Event added successfully!',
          'success'
        );
        this.loadEvents();
        this.popupMode = 'list';
        this.resetForm();
      } else {
        this.errorMessage = data.message || 'Failed to save event';
        this.showNotification(this.errorMessage, 'error');
      }
    } catch (error) {
      console.error('❌ Error saving event:', error);
      this.errorMessage = 'Failed to save event. Please check your connection.';
      this.showNotification(this.errorMessage, 'error');
    } finally {
      this.isLoading = false;
    }
  }

  async deleteEvent(ev: EventItem) {
    const eventId = this.getEventId(ev);
    console.log(eventId);
    if (!eventId) {
      this.showNotification('Invalid event ID', 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const data: ApiResponse = await firstValueFrom(
        this.http.delete<ApiResponse>(`${this.API}/${eventId}`)
      );

      if (data.success) {
        this.showNotification('Event deleted successfully!', 'success');
        this.loadEvents();
      } else {
        this.errorMessage = data.message || 'Failed to delete event';
        this.showNotification(this.errorMessage, 'error');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      this.errorMessage = 'Failed to delete event. Please check your connection.';
      this.showNotification(this.errorMessage, 'error');
    } finally {
      this.isLoading = false;
    }
  }

  // ----------------- Validation Methods -----------------
  private validateEventForm(): boolean {
    if (!this.selectedDate) {
      this.showNotification('Please select a date!', 'error');
      return false;
    }

    if (!this.newEventTitle.trim()) {
      this.showNotification('Event title is required!', 'error');
      return false;
    }

    if (this.newEventTitle.trim().length > 100) {
      this.showNotification('Event title cannot exceed 100 characters!', 'error');
      return false;
    }

    // REMOVED: Frontend date validation to avoid conflicts
    // Let backend handle all validation

    // Validate time format if provided
    if (this.newEventTime && !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(this.newEventTime)) {
      this.showNotification('Please enter a valid time in HH:MM format!', 'error');
      return false;
    }

    return true;
  }

  // ----------------- Calendar Methods -----------------
  generateCalendar(month: number, year: number) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();
    this.calendarDays = [];

    // Previous month days
    for (let i = 0; i < startDay; i++) {
      this.calendarDays.push({
        date: new Date(year, month, 1 - (startDay - i)),
        otherMonth: true
      });
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      this.calendarDays.push({
        date: new Date(year, month, i),
        otherMonth: false
      });
    }

    // Next month days to complete the grid
    const remainingDays = 42 - this.calendarDays.length;
    for (let i = 1; i <= remainingDays; i++) {
      this.calendarDays.push({
        date: new Date(year, month + 1, i),
        otherMonth: true
      });
    }
  }

  prevMonth() {
    if (this.selectedMonth === 0) {
      this.selectedMonth = 11;
      this.selectedYear--;
    } else {
      this.selectedMonth--;
    }
    this.generateCalendar(this.selectedMonth, this.selectedYear);
  }

  nextMonth() {
    if (this.selectedMonth === 11) {
      this.selectedMonth = 0;
      this.selectedYear++;
    } else {
      this.selectedMonth++;
    }
    this.generateCalendar(this.selectedMonth, this.selectedYear);
  }

  onMonthChange(monthIndex: number) {
    this.selectedMonth = monthIndex;
    this.generateCalendar(this.selectedMonth, this.selectedYear);
  }

  onYearChange(year: number) {
    this.selectedYear = year;
    this.generateCalendar(this.selectedMonth, this.selectedYear);
  }

  formatKey(date: Date): string {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getEventsForDate(date: Date): EventItem[] {
    return this.events[this.formatKey(date)] || [];
  }

  processEvents(rawEvents: EventItem[]) {
    this.events = {};
    rawEvents.forEach(ev => {
      const dates = this.getRepeatedDates(ev);
      dates.forEach(dateStr => {
        this.addEventToMap(ev, dateStr);
      });
    });
  }


  addEventToMap(ev: EventItem, dateStr: string) {
    if (!this.events[dateStr]) this.events[dateStr] = [];
    this.events[dateStr].push(ev);
  }

  // ----------------- Popup Methods -----------------
  openDatePopup(day: Date) {
    this.selectedDate = day;
    this.popupMode = 'list';
    this.resetForm();
    this.errorMessage = '';
  }

  goToDate(date: Date) {
    this.openDatePopup(date);
  }

  startAddEvent() {
    if (!this.selectedDate) {
      this.selectedDate = new Date();
      this.openDatePopup(this.selectedDate);
      setTimeout(() => {
        this.popupMode = 'add';
        // ✅ Auto-select the creator
        this.selectedUsers = [this.userId];
      }, 50);
    } else {
      this.popupMode = 'add';
      // ✅ Auto-select the creator
      this.selectedUsers = [this.userId];
    }
    this.errorMessage = '';
  }


  startEditEvent(ev: EventItem) {
    this.popupMode = 'edit';
    this.editingEventId = this.getEventId(ev);
    this.newEventTitle = ev.eventName;
    this.newEventCategory = ev.type;
    this.newEventTime = ev.time || '';
    this.newEventRepeat = ev.repeat || 'none';
    this.newEventRepeatEnd = ev.repeatEnd || '';

    // FIX: Ensure user IDs are numbers
    this.selectedUsers = ev.users.map(id => Number(id));

    this.errorMessage = '';
  }

  cancelForm() {
    this.popupMode = 'list';
    this.resetForm();
    this.errorMessage = '';
  }

  closePopup() {
    this.selectedDate = null;
    this.resetForm();
    this.errorMessage = '';
  }

  resetForm() {
    this.newEventTitle = '';
    this.newEventCategory = 'work';
    this.newEventTime = '';
    this.newEventRepeat = 'none';
    this.newEventRepeatEnd = '';
    this.selectedUsers = [];
    this.showUserDropdown = false;
    this.editingEventId = null;
  }

  // ----------------- Helper Methods -----------------
  getCategory(key: CategoryKey) {
    return this.categories.find(c => c.key === key) || null;
  }

  getMemberNames(userIds: number[] | undefined): string {
    if (!userIds || userIds.length === 0) return 'No members';
    return userIds.map(id => {
      const user = this.users.find(u => u.id === id);
      return user ? user.name : 'Unknown User';
    }).join(', ');
  }

  get eventsForSelectedDate(): EventItem[] {
    if (!this.selectedDate) return [];
    return this.getEventsForDate(this.selectedDate);
  }

  isToday(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate()
      && date.getMonth() === today.getMonth()
      && date.getFullYear() === today.getFullYear();
  }

  previewForDate(date: Date, limit: number = 3): EventItem[] {
    return this.getEventsForDate(date).slice(0, limit);
  }

  countEventsForDate(date: Date): number {
    return this.getEventsForDate(date).length;
  }

  toggleUserSelection(userId: number) {
    const numericUserId = Number(userId);
    if (numericUserId === this.userId) return;


    const index = this.selectedUsers.indexOf(numericUserId);
    if (index > -1) {
      this.selectedUsers.splice(index, 1);
    } else {
      this.selectedUsers.push(numericUserId);
    }
    console.log('👥 Selected Users:', this.selectedUsers);
  }

  isUserSelected(userId: number): boolean {
    return this.selectedUsers.includes(Number(userId));
  }

  getSelectedUserLabels(): string {
    if (!this.selectedUsers.length) return 'Select Members';
    return this.users
      .filter(u => this.selectedUsers.includes(u.id))
      .map(u => u.name)
      .join(', ');
  }

  // Helper to get event ID (handles both _id and id)
  private getEventId(ev: EventItem): string | null {
    return ev._id || null;
  }

  // Notification helper
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info') {
    if (type === 'error') {
      alert(`Error: ${message}`);
    } else {
      alert(message);
    }
  }

  private getRepeatedDates(ev: EventItem): string[] {
    if (!ev.repeat || ev.repeat === 'none' || !ev.repeatEnd) return [ev.date];

    const dates: string[] = [];
    const startDate = new Date(ev.date);
    const endDate = new Date(ev.repeatEnd);

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    let current = new Date(startDate);

    while (current <= endDate) {
      dates.push(this.formatKey(current));

      // Increment date based on repeat type
      switch (ev.repeat) {
        case 'daily':
          current.setDate(current.getDate() + 1);
          break;
        case 'weekly':
          current.setDate(current.getDate() + 7);
          break;
        case 'monthly':
          current.setMonth(current.getMonth() + 1);
          break;
        case 'yearly':
          current.setFullYear(current.getFullYear() + 1);
          break;
        default:
          current = new Date(endDate.getTime() + 1); // break loop
      }
    }

    return dates;
  }


}