import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Course, Enrollment } from '../models/course.model';
import { User } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { CourseService } from '../services/course.service';

@Component({
  selector: 'app-instructor-dashboard',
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
          <h2>Instructor studio</h2>
          <p>Create courses, attach lesson content, and watch enrollments grow.</p>
        </div>
      </div>

      <div class="stats-grid">
        <mat-card class="stat-card"><span>My courses</span><strong>{{ myCourses.length }}</strong></mat-card>
        <mat-card class="stat-card"><span>Approved</span><strong>{{ approvedCount }}</strong></mat-card>
        <mat-card class="stat-card"><span>Students</span><strong>{{ enrolledStudents }}</strong></mat-card>
        <mat-card class="stat-card"><span>Average rating</span><strong>{{ averageRating }}</strong></mat-card>
      </div>

      <div class="content-grid">
        <section class="panel">
          <div class="panel-head">
            <h3>{{ editingCourseId ? 'Edit course' : 'Create course' }}</h3>
            <span>New courses stay pending until an admin approves them</span>
          </div>

          <form [formGroup]="courseForm" (ngSubmit)="saveCourse()" class="form-grid">
            <mat-form-field appearance="outline"><mat-label>Title</mat-label><input matInput formControlName="title" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Category</mat-label><input matInput formControlName="category" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Level</mat-label><mat-select formControlName="level"><mat-option value="beginner">Beginner</mat-option><mat-option value="intermediate">Intermediate</mat-option><mat-option value="advanced">Advanced</mat-option></mat-select></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Duration</mat-label><input matInput formControlName="duration" /></mat-form-field>
            <mat-form-field appearance="outline" class="full"><mat-label>Description</mat-label><textarea matInput rows="3" formControlName="description"></textarea></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Thumbnail URL</mat-label><input matInput formControlName="thumbnail" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Tags</mat-label><input matInput formControlName="tags" /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Primary video URL</mat-label><input matInput formControlName="videoUrl" /></mat-form-field>
            <button mat-flat-button color="primary">{{ editingCourseId ? 'Update course' : 'Publish draft' }}</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h3>My courses</h3>
            <span>{{ myCourses.length }} total</span>
          </div>

          <div class="course-list">
            @for (course of myCourses; track course.id) {
              <mat-card class="course-card">
                <img [src]="course.thumbnail" [alt]="course.title" />
                <div>
                  <h4>{{ course.title }}</h4>
                  <p>{{ course.description }}</p>
                  <small>{{ course.enrolled }} students | {{ course.quizzes.length }} quizzes | {{ statusLabel(course.status) }}</small>
                  <div class="row-actions">
                    <button mat-stroked-button (click)="editCourse(course)">Edit</button>
                    <button mat-stroked-button (click)="showStudents(course)">Students</button>
                    <button mat-stroked-button (click)="deleteCourse(course.id)">Delete</button>
                  </div>
                </div>
              </mat-card>
            }
          </div>
        </section>
      </div>

      @if (selectedCourse) {
        <section class="panel">
          <div class="panel-head">
            <h3>Enrolled students for {{ selectedCourse.title }}</h3>
            <span>{{ selectedEnrollments.length }} learners</span>
          </div>
          <div class="table-list">
            @for (enrollment of selectedEnrollments; track enrollment.id) {
              <div class="table-row">
                <div>
                  <strong>{{ lookupUser(enrollment.studentId)?.name || enrollment.studentId }}</strong>
                  <p>{{ enrollment.progress }}% progress</p>
                </div>
                <span>{{ enrollment.completed ? 'Completed' : 'In progress' }}</span>
              </div>
            }
          </div>
        </section>
      }
    </section>
  `,
  styles: `
    .dashboard-grid { display: grid; gap: 1.25rem; }
    .hero, .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 1.25rem; }
    .hero h2, .panel h3 { margin: 0; }
    .hero p, .panel-head span, .course-card p, .table-row p { margin: 0.4rem 0 0; color: var(--muted); }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .stat-card { padding: 1rem; border-radius: 8px; }
    .stat-card span { color: var(--muted); display: block; }
    .stat-card strong { font-size: 2rem; margin-top: 0.4rem; display: block; }
    .content-grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 1rem; }
    .form-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
    .full { grid-column: 1 / -1; }
    .course-list, .table-list { display: grid; gap: 0.75rem; }
    .course-card { display: grid; grid-template-columns: 160px 1fr; gap: 1rem; padding: 1rem; border-radius: 8px; }
    .course-card img { width: 100%; height: 140px; object-fit: cover; border-radius: 8px; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
    .panel-head, .table-row { gap: 0.75rem; }
    .table-row { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 0; border-top: 1px solid var(--line); }
    .table-row:first-child { border-top: 0; }
    @media (max-width: 1100px) { .stats-grid, .content-grid, .form-grid, .course-card { grid-template-columns: 1fr; } }
    @media (max-width: 720px) {
      .hero, .panel { padding: 1rem; }
      .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .panel-head, .table-row { flex-direction: column; align-items: flex-start; }
      .row-actions { width: 100%; }
      .row-actions button { flex: 1 1 auto; }
      .course-card img { height: 180px; }
    }
    @media (max-width: 520px) {
      .stats-grid { grid-template-columns: 1fr; }
      .stat-card strong { font-size: 1.7rem; }
      .form-grid button { width: 100%; }
    }
  `
})
export class InstructorDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private fb = inject(FormBuilder);

  protected currentUser = this.authService.getCurrentUser();
  protected myCourses: Course[] = [];
  protected approvedCount = 0;
  protected enrolledStudents = 0;
  protected averageRating = '0.0';
  protected editingCourseId: string | null = null;
  protected selectedCourse: Course | null = null;
  protected selectedEnrollments: Enrollment[] = [];
  protected users = this.authService.getUsers();

  protected courseForm = this.fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    category: ['', Validators.required],
    level: ['beginner' as Course['level'], Validators.required],
    duration: ['8h'],
    thumbnail: ['https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80'],
    tags: ['Angular, TypeScript'],
    videoUrl: ['https://www.youtube.com/embed/3qBXWUpoPHo']
  });

  ngOnInit(): void {
    if (!this.currentUser) {
      return;
    }

    this.courseService.getInstructorCourses(this.currentUser.id).subscribe((courses) => {
      this.myCourses = courses;
      this.approvedCount = courses.filter((course) => course.status === 'approved').length;
      this.enrolledStudents = courses.reduce((sum, course) => sum + course.enrolled, 0);
      const rating = courses.length ? courses.reduce((sum, course) => sum + course.rating, 0) / courses.length : 0;
      this.averageRating = rating.toFixed(1);
      if (this.selectedCourse) {
        this.showStudents(this.selectedCourse);
      }
    });
  }

  protected saveCourse(): void {
    if (this.courseForm.invalid || !this.currentUser) {
      return;
    }

    const value = this.courseForm.getRawValue();
    const tags = (value.tags ?? '').split(',').map((item) => item.trim()).filter(Boolean);
    const existing = this.editingCourseId ? this.myCourses.find((course) => course.id === this.editingCourseId) : null;

    this.courseService.saveCourse({
      id: existing?.id ?? '',
      title: value.title ?? '',
      description: value.description ?? '',
      instructorId: this.currentUser.id,
      instructor: this.currentUser.name,
      category: value.category ?? '',
      duration: value.duration ?? '8h',
      level: value.level ?? 'beginner',
      enrolled: existing?.enrolled ?? 0,
      rating: existing?.rating ?? 0,
      status: existing?.status ?? 'pending',
      thumbnail: value.thumbnail ?? '',
      tags,
      lessons: existing?.lessons ?? [{
        id: `lesson-${Date.now()}`,
        title: 'Kickoff lesson',
        summary: 'Starter lesson for the course.',
        type: 'video',
        duration: '12 min',
        videoUrl: value.videoUrl ?? ''
      }],
      resources: existing?.resources ?? [{
        id: `resource-${Date.now()}`,
        name: 'Course outline',
        type: 'pdf',
        url: '#',
        downloadable: true
      }],
      quizzes: existing?.quizzes ?? [{
        id: `quiz-${Date.now()}`,
        title: 'Welcome quiz',
        passingScore: 70,
        questions: [{
          id: `question-${Date.now()}`,
          question: 'What is the focus of this course?',
          options: ['Frontend', 'Backend', 'Design', 'Security'],
          answerIndex: 0
        }]
      }],
      assignments: existing?.assignments ?? [{
        id: `assignment-${Date.now()}`,
        title: 'First project brief',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        submissions: 0
      }],
      reviews: existing?.reviews ?? [],
      createdAt: existing?.createdAt ?? new Date().toISOString()
    });

    this.courseForm.reset({
      level: 'beginner',
      duration: '8h',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      tags: 'Angular, TypeScript',
      videoUrl: 'https://www.youtube.com/embed/3qBXWUpoPHo'
    });
    this.editingCourseId = null;
  }

  protected editCourse(course: Course): void {
    this.editingCourseId = course.id;
    this.courseForm.patchValue({
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      duration: course.duration,
      thumbnail: course.thumbnail,
      tags: course.tags.join(', '),
      videoUrl: course.lessons.find((lesson) => lesson.videoUrl)?.videoUrl ?? ''
    });
  }

  protected showStudents(course: Course): void {
    this.selectedCourse = course;
    this.selectedEnrollments = this.courseService.getEnrolledStudents(course.id);
  }

  protected deleteCourse(courseId: string): void {
    this.courseService.deleteCourse(courseId);
    if (this.selectedCourse?.id === courseId) {
      this.selectedCourse = null;
      this.selectedEnrollments = [];
    }
  }

  protected lookupUser(userId: string): User | undefined {
    return this.users.find((user) => user.id === userId);
  }

  protected statusLabel(status: Course['status']): string {
    switch (status) {
      case 'approved': return 'Approved';
      case 'rejected': return 'Rejected';
      default: return 'Pending approval';
    }
  }
}
