import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Course, Enrollment, Lesson, Review } from '../models/course.model';
import { AuthService } from '../services/auth.service';
import { CourseService } from '../services/course.service';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule
  ],
  template: `
    @if (course) {
      <section class="dashboard-grid">
        <div class="hero detail-hero">
          <img [src]="course.thumbnail" [alt]="course.title" />
          <div>
            <p class="eyebrow">{{ course.category }} | {{ course.level }}</p>
            <h2>{{ course.title }}</h2>
            <p>{{ course.description }}</p>
            <div class="meta-row">
              <span>{{ course.instructor }}</span>
              <span>{{ course.duration }}</span>
              <span>{{ course.rating }} ★</span>
            </div>
            <div class="row-actions">
              @if (currentUser?.role === 'student') {
                <button mat-flat-button color="primary" (click)="enroll()" [disabled]="!!enrollment">{{ enrollment ? 'Already enrolled' : 'Enroll in course' }}</button>
              }
              <a mat-stroked-button routerLink="/courses">Back to catalog</a>
            </div>
          </div>
        </div>

        <div class="content-grid">
          <section class="panel">
            <div class="panel-head"><h3>Lessons</h3><span>{{ course.lessons.length }} total</span></div>
            <div class="lesson-list">
              @for (lesson of course.lessons; track lesson.id) {
                <mat-card class="lesson-card">
                  <div>
                    <strong>{{ lesson.title }}</strong>
                    <p>{{ lesson.summary }}</p>
                    <small>{{ lesson.type }} | {{ lesson.duration }}</small>
                  </div>
                  <div class="row-actions">
                    <button mat-stroked-button (click)="selectLesson(lesson)">Open</button>
                    @if (currentUser?.role === 'student' && enrollment) {
                      <button mat-flat-button color="primary" (click)="markComplete(lesson.id)" [disabled]="isLessonComplete(lesson.id)">{{ isLessonComplete(lesson.id) ? 'Completed' : 'Mark complete' }}</button>
                    }
                  </div>
                </mat-card>
              }
            </div>

            @if (selectedLesson) {
              <mat-card class="viewer-card">
                <h3>{{ selectedLesson.title }}</h3>
                @if (selectedLesson.videoUrl) {
                  <iframe [src]="trustedVideoUrl(selectedLesson.videoUrl)" title="Lesson video"></iframe>
                } @else {
                  <p>{{ selectedLesson.content || selectedLesson.summary }}</p>
                }
              </mat-card>
            }
          </section>

          <section class="panel side-panel">
            <div class="panel-head"><h3>Resources</h3><span>{{ course.resources.length }} files</span></div>
            <div class="table-list">
              @for (resource of course.resources; track resource.id) {
                <div class="table-row">
                  <div>
                    <strong>{{ resource.name }}</strong>
                    <p>{{ resource.type }}</p>
                  </div>
                  <button mat-stroked-button (click)="downloadResource(resource.name)">Download</button>
                </div>
              }
            </div>

            @if (course.quizzes.length) {
              <div class="quiz-block">
                <div class="panel-head"><h3>{{ course.quizzes[0].title }}</h3><span>Passing {{ course.quizzes[0].passingScore }}%</span></div>
                <form [formGroup]="quizForm" (ngSubmit)="submitQuiz()" class="quiz-form">
                  @for (question of course.quizzes[0].questions; track question.id; let i = $index) {
                    <div class="question-block">
                      <strong>{{ i + 1 }}. {{ question.question }}</strong>
                      <mat-radio-group [formControlName]="question.id">
                        @for (option of question.options; track option; let optionIndex = $index) {
                          <mat-radio-button [value]="optionIndex">{{ option }}</mat-radio-button>
                        }
                      </mat-radio-group>
                    </div>
                  }
                  <button mat-flat-button color="primary" [disabled]="!enrollment">Submit quiz</button>
                </form>
                @if (quizScore !== null) {
                  <p class="quiz-result">Latest score: {{ quizScore }}%</p>
                }
              </div>
            }
          </section>
        </div>

        <section class="panel">
          <div class="panel-head"><h3>Ratings and reviews</h3><span>{{ course.reviews.length }} reviews</span></div>
          @if (currentUser?.role === 'student' && enrollment) {
            <form [formGroup]="reviewForm" (ngSubmit)="addReview()" class="review-form">
              <mat-form-field appearance="outline"><mat-label>Rating (1-5)</mat-label><input matInput type="number" min="1" max="5" formControlName="rating" /></mat-form-field>
              <mat-form-field appearance="outline" class="full"><mat-label>Share a review</mat-label><textarea matInput rows="3" formControlName="comment"></textarea></mat-form-field>
              <button mat-flat-button color="primary">Post review</button>
            </form>
          }
          <div class="table-list">
            @for (review of course.reviews; track review.id) {
              <div class="table-row review-row">
                <div>
                  <strong>{{ review.studentName }}</strong>
                  <p>{{ review.comment }}</p>
                </div>
                <span>{{ review.rating }} ★</span>
              </div>
            }
          </div>
        </section>
      </section>
    }
  `,
  styles: `
    .dashboard-grid { display: grid; gap: 1.25rem; }
    .hero, .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 1.25rem; }
    .detail-hero { display: grid; grid-template-columns: 320px 1fr; gap: 1.25rem; }
    .detail-hero img { width: 100%; height: 100%; min-height: 260px; object-fit: cover; border-radius: 8px; }
    .eyebrow, .meta-row, .table-row p, .lesson-card p { color: var(--muted); }
    .hero h2, .panel h3, .lesson-card strong { margin: 0; }
    .hero p { margin: 0.5rem 0 0; }
    .meta-row, .row-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
    .content-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 1rem; }
    .lesson-list, .table-list { display: grid; gap: 0.75rem; }
    .lesson-card { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 1rem; border-radius: 8px; }
    .viewer-card { margin-top: 1rem; padding: 1rem; border-radius: 8px; }
    iframe { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 8px; margin-top: 0.75rem; }
    .table-row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.85rem 0; border-top: 1px solid var(--line); }
    .table-row:first-child { border-top: 0; }
    .quiz-form, .review-form { display: grid; gap: 0.9rem; margin-top: 0.75rem; }
    .question-block { display: grid; gap: 0.6rem; }
    mat-radio-group { display: grid; gap: 0.4rem; }
    .full { grid-column: 1 / -1; }
    .quiz-result { margin-top: 0.75rem; color: #0f766e; font-weight: 600; }
    .review-row { align-items: start; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
    @media (max-width: 1100px) { .detail-hero, .content-grid { grid-template-columns: 1fr; } }
    @media (max-width: 720px) {
      .hero, .panel { padding: 1rem; }
      .detail-hero img { min-height: 200px; }
      .panel-head, .lesson-card, .table-row { flex-direction: column; align-items: flex-start; }
      .row-actions { width: 100%; }
      .row-actions button, .row-actions a { flex: 1 1 auto; width: 100%; }
    }
    @media (max-width: 520px) {
      .quiz-form button, .review-form button { width: 100%; }
      .viewer-card { padding: 0.85rem; }
    }
  `
})
export class CourseDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);

  protected currentUser = this.authService.getCurrentUser();
  protected course?: Course;
  protected enrollment?: Enrollment;
  protected selectedLesson?: Lesson;
  protected quizScore: number | null = null;
  protected quizForm = this.fb.group({});
  protected reviewForm = this.fb.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    comment: ['', Validators.required]
  });

  ngOnInit(): void {
    const courseId = this.route.snapshot.paramMap.get('id');
    if (!courseId) {
      return;
    }

    this.courseService.getCourses().subscribe((courses) => {
      this.course = courses.find((item) => item.id === courseId);
      this.selectedLesson = this.course?.lessons[0];
      this.buildQuizForm();
    });

    if (this.currentUser?.role === 'student') {
      this.courseService.getStudentEnrollments(this.currentUser.id).subscribe((items) => {
        this.enrollment = items.find((item) => item.courseId === courseId);
      });
    }
  }

  protected enroll(): void {
    if (!this.currentUser || !this.course) {
      return;
    }

    this.courseService.enrollInCourse(this.course.id, this.currentUser.id);
  }

  protected selectLesson(lesson: Lesson): void {
    this.selectedLesson = lesson;
  }

  protected markComplete(lessonId: string): void {
    if (!this.currentUser || !this.course) {
      return;
    }

    this.courseService.markLessonComplete(this.course.id, lessonId, this.currentUser.id);
  }

  protected isLessonComplete(lessonId: string): boolean {
    return !!this.enrollment?.completedLessonIds.includes(lessonId);
  }

  protected trustedVideoUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  protected submitQuiz(): void {
    if (!this.currentUser || !this.course || !this.course.quizzes.length || !this.enrollment) {
      return;
    }

    const quiz = this.course.quizzes[0];
    const answers = quiz.questions.map((question) => Number(this.quizForm.get(question.id)?.value ?? -1));
    this.quizScore = this.courseService.submitQuiz(this.course.id, quiz.id, this.currentUser.id, answers);
  }

  protected addReview(): void {
    if (!this.currentUser || !this.course || this.reviewForm.invalid) {
      return;
    }

    const value = this.reviewForm.getRawValue();
    const review: Review = {
      id: `review-${Date.now()}`,
      studentId: this.currentUser.id,
      studentName: this.currentUser.name,
      rating: Number(value.rating ?? 5),
      comment: value.comment ?? '',
      createdAt: new Date().toISOString()
    };

    this.courseService.addReview(this.course.id, review);
    this.reviewForm.reset({ rating: 5, comment: '' });
  }

  protected downloadResource(resourceName: string): void {
    const blob = new Blob([`${resourceName}\n\nDownload generated by Northstar LMS.`], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${resourceName.replace(/\s+/g, '-').toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  private buildQuizForm(): void {
    const quiz = this.course?.quizzes[0];
    if (!quiz) {
      return;
    }

    const controls: Record<string, ReturnType<FormBuilder['control']>> = {};
    quiz.questions.forEach((question) => {
      controls[question.id] = this.fb.control<number | null>(null, Validators.required);
    });
    this.quizForm = this.fb.group(controls);
  }
}
