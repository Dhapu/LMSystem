import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Course } from '../models/course.model';
import { User } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { CourseService } from '../services/course.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <section class="dashboard-grid">
      <div class="hero">
        <div>
          <h2>Admin command center</h2>
          <p>Manage users, review course submissions, and keep the whole platform healthy.</p>
        </div>
      </div>

      <div class="stats-grid">
        <mat-card class="stat-card"><span>Total users</span><strong>{{ users.length }}</strong></mat-card>
        <mat-card class="stat-card"><span>Total courses</span><strong>{{ courses.length }}</strong></mat-card>
        <mat-card class="stat-card"><span>Pending approvals</span><strong>{{ pendingCourses.length }}</strong></mat-card>
        <mat-card class="stat-card"><span>Total enrollments</span><strong>{{ totalEnrollments }}</strong></mat-card>
      </div>

      <div class="content-grid">
        <section class="panel">
          <div class="panel-head">
            <h3>User management</h3>
            <span>{{ users.length }} records</span>
          </div>

          <form [formGroup]="userForm" (ngSubmit)="saveUser()" class="form-grid">
            <mat-form-field appearance="outline"><mat-label>Name</mat-label><input matInput formControlName="name" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Email</mat-label><input matInput formControlName="email" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Role</mat-label><mat-select formControlName="role"><mat-option value="student">Student</mat-option><mat-option value="instructor">Instructor</mat-option><mat-option value="admin">Admin</mat-option></mat-select></mat-form-field>
            <button mat-flat-button color="primary">{{ editingUserId ? 'Update user' : 'Add user' }}</button>
          </form>

          <div class="table-list">
            @for (user of users; track user.id) {
              <div class="table-row">
                <div>
                  <strong>{{ user.name }}</strong>
                  <p>{{ user.email }} | {{ user.role }}</p>
                </div>
                <div class="row-actions">
                  <button type="button" mat-icon-button (click)="editUser(user)"><mat-icon>edit</mat-icon></button>
                  <button type="button" mat-icon-button (click)="deleteUser(user.id)"><mat-icon>delete</mat-icon></button>
                </div>
              </div>
            }
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h3>Course approvals</h3>
            <span>{{ pendingCourses.length }} waiting</span>
          </div>

          @if (pendingCourses.length) {
            <div class="table-list">
              @for (course of pendingCourses; track course.id) {
                <div class="table-row course-row">
                  <div>
                    <strong>{{ course.title }}</strong>
                    <p>{{ course.instructor }} | {{ course.category }} | {{ course.status }}</p>
                  </div>
                  <div class="row-actions">
                    <button type="button" mat-flat-button color="primary" (click)="updateStatus(course, 'approved')">Approve</button>
                    <button type="button" mat-stroked-button (click)="updateStatus(course, 'rejected')">Reject</button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="empty-state">
              <strong>All caught up.</strong>
              <p>There are no courses waiting for approval right now.</p>
            </div>
          }
        </section>
      </div>
    </section>
  `,
  styles: `
    .dashboard-grid { display: grid; gap: 1.25rem; }
    .hero, .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 1.25rem; }
    .hero h2, .panel h3 { margin: 0; }
    .hero p, .panel-head span, .table-row p, .empty-state p { margin: 0.4rem 0 0; color: var(--muted); }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .stat-card { padding: 1rem; border-radius: 8px; }
    .stat-card span { color: var(--muted); display: block; }
    .stat-card strong { font-size: 2rem; margin-top: 0.4rem; display: block; }
    .content-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 1rem; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; gap: 0.75rem; }
    .form-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
    .table-list { display: grid; gap: 0.75rem; }
    .table-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.85rem 0; border-top: 1px solid var(--line); }
    .table-row:first-child { border-top: 0; }
    .row-actions { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .empty-state { padding: 1rem; border: 1px dashed var(--line); border-radius: 8px; background: var(--panel-alt); }
    @media (max-width: 1100px) { .stats-grid, .content-grid, .form-grid { grid-template-columns: 1fr; } }
    @media (max-width: 720px) {
      .hero, .panel { padding: 1rem; }
      .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .panel-head, .table-row { flex-direction: column; align-items: flex-start; }
      .row-actions { width: 100%; }
      .row-actions button { flex: 1 1 auto; }
    }
    @media (max-width: 520px) {
      .stats-grid { grid-template-columns: 1fr; }
      .stat-card strong { font-size: 1.7rem; }
      .form-grid button { width: 100%; }
    }
  `
})
export class AdminDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private fb = inject(FormBuilder);

  protected users: User[] = [];
  protected courses: Course[] = [];
  protected pendingCourses: Course[] = [];
  protected totalEnrollments = 0;
  protected editingUserId: string | null = null;

  protected userForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['student' as User['role'], Validators.required]
  });

  ngOnInit(): void {
    this.refreshUsers();
    this.courseService.getCourses().subscribe((courses) => {
      this.courses = courses;
      this.pendingCourses = courses.filter((course) => course.status === 'pending');
    });
    this.courseService.enrollments$.subscribe((items) => {
      this.totalEnrollments = items.length;
    });
  }

  protected saveUser(): void {
    if (this.userForm.invalid) {
      return;
    }

    const value = this.userForm.getRawValue();
    this.authService.upsertUser({
      id: this.editingUserId ?? `user-${Date.now()}`,
      name: value.name ?? '',
      email: value.email ?? '',
      role: value.role ?? 'student',
      title: value.role === 'instructor' ? 'Instructor' : value.role === 'admin' ? 'Administrator' : 'Student',
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(value.name ?? 'User')}`,
      active: true,
      joinedAt: new Date().toISOString()
    });

    this.userForm.reset({ role: 'student' });
    this.editingUserId = null;
    this.refreshUsers();
  }

  protected editUser(user: User): void {
    this.editingUserId = user.id;
    this.userForm.patchValue({ name: user.name, email: user.email, role: user.role });
  }

  protected deleteUser(userId: string): void {
    this.authService.deleteUser(userId);
    this.refreshUsers();
  }

  protected updateStatus(course: Course, status: 'approved' | 'rejected'): void {
    this.courseService.updateCourseStatus(course.id, status);
  }

  private refreshUsers(): void {
    this.users = this.authService.getUsers();
  }
}
