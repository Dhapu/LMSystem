import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { Course, Enrollment } from '../models/course.model';
import { NotificationItem } from '../models/notification.model';
import { AuthService } from '../services/auth.service';
import { CourseService } from '../services/course.service';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatProgressBarModule],
  template: `
    <section class="dashboard-grid">
      <div class="hero">
        <div>
          <h2>Student dashboard</h2>
          <p>Keep momentum across lessons, quizzes, downloads, and certificates.</p>
        </div>
      </div>

      <div class="stats-grid">
        <mat-card class="stat-card"><span>Enrolled courses</span><strong>{{ courseViews.length }}</strong></mat-card>
        <mat-card class="stat-card"><span>Completed</span><strong>{{ completedCount }}</strong></mat-card>
        <mat-card class="stat-card"><span>Average progress</span><strong>{{ averageProgress }}%</strong></mat-card>
        <mat-card class="stat-card"><span>Certificates</span><strong>{{ certificateCount }}</strong></mat-card>
      </div>

      <div class="content-grid">
        <section class="panel">
          <div class="panel-head"><h3>Continue learning</h3><span>{{ courseViews.length }} active</span></div>
          <div class="course-list">
            @for (item of courseViews; track item.enrollment.id) {
              <mat-card class="course-card">
                <img [src]="item.course.thumbnail" [alt]="item.course.title" />
                <div>
                  <h4>{{ item.course.title }}</h4>
                  <p>{{ item.course.description }}</p>
                  <div class="progress-row">
                    <span>{{ item.enrollment.progress }}% complete</span>
                    <mat-progress-bar [value]="item.enrollment.progress"></mat-progress-bar>
                  </div>
                  <div class="row-actions">
                    <button mat-flat-button color="primary" (click)="openCourse(item.course.id)">Continue</button>
                    @if (item.enrollment.certificateIssued) {
                      <button mat-stroked-button (click)="downloadCertificate(item.course.title)">Certificate</button>
                    }
                  </div>
                </div>
              </mat-card>
            }
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Notifications</h3><span>{{ notifications.length }} items</span></div>
          <div class="table-list">
            @for (notification of notifications; track notification.id) {
              <div class="table-row" [class.unread]="!notification.read">
                <div>
                  <strong>{{ notification.title }}</strong>
                  <p>{{ notification.message }}</p>
                </div>
                <button mat-stroked-button (click)="markRead(notification.id)">{{ notification.read ? 'Unread' : 'Read' }}</button>
              </div>
            }
          </div>
        </section>
      </div>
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
    .content-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 1rem; }
    .course-list, .table-list { display: grid; gap: 0.75rem; }
    .course-card { display: grid; grid-template-columns: 160px 1fr; gap: 1rem; padding: 1rem; border-radius: 8px; }
    .course-card img { width: 100%; height: 140px; object-fit: cover; border-radius: 8px; }
    .progress-row { margin-top: 0.75rem; display: grid; gap: 0.4rem; }
    .row-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.75rem; }
    .panel-head, .table-row { gap: 0.75rem; }
    .table-row { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 0; border-top: 1px solid var(--line); }
    .table-row:first-child { border-top: 0; }
    .unread { background: rgba(37, 99, 235, 0.05); padding: 0.75rem; border-radius: 8px; }
    @media (max-width: 1100px) { .stats-grid, .content-grid, .course-card { grid-template-columns: 1fr; } }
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
    }
  `
})
export class StudentDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private router = inject(Router);

  protected currentUser = this.authService.getCurrentUser();
  protected courseViews: Array<{ course: Course; enrollment: Enrollment }> = [];
  protected notifications: NotificationItem[] = [];
  protected completedCount = 0;
  protected averageProgress = 0;
  protected certificateCount = 0;

  ngOnInit(): void {
    if (!this.currentUser) {
      return;
    }

    this.courseService.getStudentCourseView(this.currentUser.id).subscribe((views) => {
      this.courseViews = views;
      this.completedCount = views.filter((item) => item.enrollment.completed).length;
      this.certificateCount = views.filter((item) => item.enrollment.certificateIssued).length;
      this.averageProgress = views.length
        ? Math.round(views.reduce((sum, item) => sum + item.enrollment.progress, 0) / views.length)
        : 0;
    });

    this.courseService.getNotifications(this.currentUser.id).subscribe((items) => {
      this.notifications = items;
    });
  }

  protected openCourse(courseId: string): void {
    this.router.navigate(['/courses', courseId]);
  }

  protected markRead(notificationId: string): void {
    this.courseService.toggleNotificationRead(notificationId);
  }

  protected downloadCertificate(courseTitle: string): void {
    const blob = new Blob([`Certificate of completion\n\nAwarded to ${this.currentUser?.name}\nFor completing ${courseTitle}`], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${courseTitle.replace(/\s+/g, '-').toLowerCase()}-certificate.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }
}
