import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { Course } from '../models/course.model';
import { AuthService } from '../services/auth.service';
import { CourseService } from '../services/course.service';

@Component({
  selector: 'app-course-catalog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <section class="dashboard-grid">
      <div class="hero">
        <div>
          <h2>Course catalog</h2>
          <p>Search, filter, review ratings, and enroll in the next thing worth learning.</p>
        </div>
      </div>

      <section class="panel filters">
        <form [formGroup]="filterForm" class="filter-grid">
          <mat-form-field appearance="outline"><mat-label>Search</mat-label><input matInput formControlName="query" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Category</mat-label><mat-select formControlName="category"><mat-option value="all">All</mat-option>@for (category of categories; track category) {<mat-option [value]="category">{{ category }}</mat-option>}</mat-select></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Level</mat-label><mat-select formControlName="level"><mat-option value="all">All</mat-option><mat-option value="beginner">Beginner</mat-option><mat-option value="intermediate">Intermediate</mat-option><mat-option value="advanced">Advanced</mat-option></mat-select></mat-form-field>
        </form>
      </section>

      <div class="catalog-grid">
        @for (course of filteredCourses; track course.id) {
          <mat-card class="course-card">
            <img [src]="course.thumbnail" [alt]="course.title" />
            <div class="card-copy">
              <div class="card-top">
                <div>
                  <h3>{{ course.title }}</h3>
                  <p>{{ course.instructor }} | {{ course.category }} | {{ course.level }}</p>
                </div>
                <span class="rating">{{ course.rating }} ★</span>
              </div>
              <p>{{ course.description }}</p>
              <div class="tags">
                @for (tag of course.tags; track tag) { <span>{{ tag }}</span> }
              </div>
              <div class="row-actions">
                <button mat-flat-button color="primary" (click)="viewCourse(course.id)">View course</button>
                @if (currentUser?.role === 'student') {
                  <button mat-stroked-button (click)="enroll(course.id)" [disabled]="isEnrolled(course.id)">{{ isEnrolled(course.id) ? 'Enrolled' : 'Enroll now' }}</button>
                }
              </div>
            </div>
          </mat-card>
        }
      </div>
    </section>
  `,
  styles: `
    .dashboard-grid { display: grid; gap: 1.25rem; }
    .hero, .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 1.25rem; }
    .hero h2 { margin: 0; }
    .hero p { margin: 0.4rem 0 0; color: var(--muted); }
    .filter-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }
    .catalog-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .course-card { overflow: hidden; border-radius: 8px; }
    .course-card img { width: 100%; height: 220px; object-fit: cover; }
    .card-copy { padding: 1rem; }
    .card-top { display: flex; justify-content: space-between; gap: 1rem; align-items: start; }
    .card-top h3, .card-top p, .card-copy > p { margin: 0; }
    .card-top p, .card-copy > p { color: var(--muted); margin-top: 0.35rem; }
    .rating { padding: 0.35rem 0.65rem; border-radius: 999px; background: rgba(245, 158, 11, 0.12); color: #b45309; font-weight: 600; white-space: nowrap; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.9rem; }
    .tags span { padding: 0.3rem 0.55rem; border-radius: 999px; background: var(--panel-alt); border: 1px solid var(--line); font-size: 0.85rem; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
    @media (max-width: 1100px) { .filter-grid, .catalog-grid { grid-template-columns: 1fr; } }
    @media (max-width: 720px) {
      .hero, .panel { padding: 1rem; }
      .card-top { flex-direction: column; }
      .row-actions button { flex: 1 1 auto; }
      .course-card img { height: 180px; }
    }
    @media (max-width: 520px) {
      .card-copy { padding: 0.9rem; }
      .row-actions { flex-direction: column; }
      .row-actions button { width: 100%; }
    }
  `
})
export class CourseCatalogComponent implements OnInit {
  private courseService = inject(CourseService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  protected currentUser = this.authService.getCurrentUser();
  protected courses: Course[] = [];
  protected filteredCourses: Course[] = [];
  protected categories: string[] = [];
  protected enrolledCourseIds = new Set<string>();

  protected filterForm = this.fb.group({
    query: [''],
    category: ['all'],
    level: ['all']
  });

  ngOnInit(): void {
    this.courseService.getCourses().subscribe((courses) => {
      this.courses = courses.filter((course) => course.status === 'approved');
      this.categories = [...new Set(this.courses.map((course) => course.category))];
      this.applyFilters();
    });

    if (this.currentUser?.role === 'student') {
      this.courseService.getStudentEnrollments(this.currentUser.id).subscribe((items) => {
        this.enrolledCourseIds = new Set(items.map((item) => item.courseId));
      });
    }

    this.filterForm.valueChanges.subscribe(() => this.applyFilters());
  }

  protected enroll(courseId: string): void {
    if (!this.currentUser) {
      return;
    }

    this.courseService.enrollInCourse(courseId, this.currentUser.id);
  }

  protected isEnrolled(courseId: string): boolean {
    return this.enrolledCourseIds.has(courseId);
  }

  protected viewCourse(courseId: string): void {
    this.router.navigate(['/courses', courseId]);
  }

  private applyFilters(): void {
    const { query, category, level } = this.filterForm.getRawValue();
    const q = (query ?? '').toLowerCase();
    this.filteredCourses = this.courses.filter((course) => {
      const matchesQuery = !q || [course.title, course.description, course.instructor, ...course.tags].join(' ').toLowerCase().includes(q);
      const matchesCategory = category === 'all' || course.category === category;
      const matchesLevel = level === 'all' || course.level === level;
      return matchesQuery && matchesCategory && matchesLevel;
    });
  }
}
