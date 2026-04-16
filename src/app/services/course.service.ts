import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import {
  Course,
  CourseStatus,
  Enrollment,
  Quiz,
  Review
} from '../models/course.model';
import { NotificationItem } from '../models/notification.model';

const COURSES_KEY = 'lms-courses';
const ENROLLMENTS_KEY = 'lms-enrollments';
const NOTIFICATIONS_KEY = 'lms-notifications';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  private coursesSubject = new BehaviorSubject<Course[]>(this.restoreCourses());
  private enrollmentsSubject = new BehaviorSubject<Enrollment[]>(this.restoreEnrollments());
  private notificationsSubject = new BehaviorSubject<NotificationItem[]>(this.restoreNotifications());
  readonly courses$ = this.coursesSubject.asObservable();
  readonly enrollments$ = this.enrollmentsSubject.asObservable();
  readonly notifications$ = this.notificationsSubject.asObservable();

  constructor() {
    if (!localStorage.getItem(COURSES_KEY)) {
      this.persistCourses(this.buildSeedCourses());
    }

    if (!localStorage.getItem(ENROLLMENTS_KEY)) {
      this.persistEnrollments(this.buildSeedEnrollments());
    }

    if (!localStorage.getItem(NOTIFICATIONS_KEY)) {
      this.persistNotifications(this.buildSeedNotifications());
    }

    this.coursesSubject.next(this.restoreCourses());
    this.enrollmentsSubject.next(this.restoreEnrollments());
    this.notificationsSubject.next(this.restoreNotifications());
  }

  getCourses(): Observable<Course[]> {
    return this.courses$;
  }

  getCourse(courseId: string): Course | undefined {
    return this.coursesSubject.value.find((course) => course.id === courseId);
  }

  getInstructorCourses(instructorId: string): Observable<Course[]> {
    return this.courses$.pipe(
      map((courses) => courses.filter((course) => course.instructorId === instructorId))
    );
  }

  getStudentEnrollments(studentId: string): Observable<Enrollment[]> {
    return this.enrollments$.pipe(
      map((enrollments) => enrollments.filter((item) => item.studentId === studentId))
    );
  }

  getStudentCourseView(studentId: string): Observable<Array<{ course: Course; enrollment: Enrollment }>> {
    return this.getStudentEnrollments(studentId).pipe(
      map((enrollments) =>
        enrollments
          .map((enrollment) => {
            const course = this.getCourse(enrollment.courseId);
            return course ? { course, enrollment } : null;
          })
          .filter((item): item is { course: Course; enrollment: Enrollment } => !!item)
      )
    );
  }

  enrollInCourse(courseId: string, studentId: string): void {
    const exists = this.enrollmentsSubject.value.some(
      (enrollment) => enrollment.courseId === courseId && enrollment.studentId === studentId
    );

    if (exists) {
      return;
    }

    const nextEnrollment: Enrollment = {
      id: `enrollment-${Date.now()}`,
      courseId,
      studentId,
      progress: 0,
      completed: false,
      completedLessonIds: [],
      quizScores: {},
      enrolledAt: new Date().toISOString()
    };

    this.persistEnrollments([...this.enrollmentsSubject.value, nextEnrollment]);
    this.updateCourse(courseId, {
      enrolled: (this.getCourse(courseId)?.enrolled ?? 0) + 1
    });
    this.pushNotification(studentId, 'Enrollment confirmed', 'You are now enrolled and ready to start learning.', 'success');
  }

  updateCourseStatus(courseId: string, status: CourseStatus): void {
    this.updateCourse(courseId, { status });
  }

  saveCourse(course: Course): void {
    const courses = this.coursesSubject.value;
    const existing = courses.find((item) => item.id === course.id);
    const nextCourse = existing
      ? { ...course, status: existing.status }
      : { ...course, id: `course-${Date.now()}`, status: 'pending' as CourseStatus };
    const nextCourses = existing
      ? courses.map((item) => item.id === course.id ? nextCourse : item)
      : [nextCourse, ...courses];

    this.persistCourses(nextCourses);
  }

  deleteCourse(courseId: string): void {
    this.persistCourses(this.coursesSubject.value.filter((item) => item.id !== courseId));
    this.persistEnrollments(this.enrollmentsSubject.value.filter((item) => item.courseId !== courseId));
  }

  markLessonComplete(courseId: string, lessonId: string, studentId: string): void {
    const enrollments = this.enrollmentsSubject.value.map((enrollment) => {
      if (enrollment.courseId !== courseId || enrollment.studentId !== studentId) {
        return enrollment;
      }

      const completedLessonIds = enrollment.completedLessonIds.includes(lessonId)
        ? enrollment.completedLessonIds
        : [...enrollment.completedLessonIds, lessonId];

      const totalLessons = this.getCourse(courseId)?.lessons.length ?? 1;
      const progress = Math.min(100, Math.round((completedLessonIds.length / totalLessons) * 100));

      return {
        ...enrollment,
        completedLessonIds,
        progress,
        completed: progress === 100,
        certificateIssued: progress === 100
      };
    });

    this.persistEnrollments(enrollments);
  }

  submitQuiz(courseId: string, quizId: string, studentId: string, answers: number[]): number {
    const course = this.getCourse(courseId);
    const quiz = course?.quizzes.find((item) => item.id === quizId);
    if (!quiz) {
      return 0;
    }

    const correctAnswers = quiz.questions.filter(
      (question, index) => question.answerIndex === answers[index]
    ).length;
    const score = Math.round((correctAnswers / quiz.questions.length) * 100);

    const updated = this.enrollmentsSubject.value.map((enrollment) => {
      if (enrollment.courseId !== courseId || enrollment.studentId !== studentId) {
        return enrollment;
      }

      return {
        ...enrollment,
        quizScores: {
          ...enrollment.quizScores,
          [quizId]: score
        }
      };
    });

    this.persistEnrollments(updated);
    return score;
  }

  addReview(courseId: string, review: Review): void {
    const courses = this.coursesSubject.value.map((course) => {
      if (course.id !== courseId) {
        return course;
      }

      const reviews = [review, ...course.reviews];
      const rating = reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
      return {
        ...course,
        reviews,
        rating: Number(rating.toFixed(1))
      };
    });

    this.persistCourses(courses);
  }

  getEnrolledStudents(courseId: string): Enrollment[] {
    return this.enrollmentsSubject.value.filter((enrollment) => enrollment.courseId === courseId);
  }

  getNotifications(userId: string): Observable<NotificationItem[]> {
    return this.notifications$.pipe(
      map((items) => items.filter((item) => item.userId === userId))
    );
  }

  toggleNotificationRead(notificationId: string): void {
    const next = this.notificationsSubject.value.map((item) =>
      item.id === notificationId ? { ...item, read: !item.read } : item
    );
    this.persistNotifications(next);
  }

  private updateCourse(courseId: string, changes: Partial<Course>): void {
    const nextCourses = this.coursesSubject.value.map((course) =>
      course.id === courseId ? { ...course, ...changes } : course
    );
    this.persistCourses(nextCourses);
  }

  private pushNotification(userId: string, title: string, message: string, type: NotificationItem['type']): void {
    const next = [
      {
        id: `notification-${Date.now()}`,
        title,
        message,
        userId,
        type,
        createdAt: new Date().toISOString(),
        read: false
      },
      ...this.notificationsSubject.value
    ];

    this.persistNotifications(next);
  }

  private persistCourses(courses: Course[]): void {
    localStorage.setItem(COURSES_KEY, JSON.stringify(courses));
    this.coursesSubject.next(courses);
  }

  private persistEnrollments(enrollments: Enrollment[]): void {
    localStorage.setItem(ENROLLMENTS_KEY, JSON.stringify(enrollments));
    this.enrollmentsSubject.next(enrollments);
  }

  private persistNotifications(notifications: NotificationItem[]): void {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    this.notificationsSubject.next(notifications);
  }

  private restoreCourses(): Course[] {
    const raw = localStorage.getItem(COURSES_KEY);
    const courses = raw ? JSON.parse(raw) as Array<Course & { approved?: boolean }> : [];
    return courses.map((course) => ({
      ...course,
      status: course.status ?? (course.approved ? 'approved' : 'pending')
    }));
  }

  private restoreEnrollments(): Enrollment[] {
    const raw = localStorage.getItem(ENROLLMENTS_KEY);
    return raw ? JSON.parse(raw) as Enrollment[] : [];
  }

  private restoreNotifications(): NotificationItem[] {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    return raw ? JSON.parse(raw) as NotificationItem[] : [];
  }

  private buildSeedEnrollments(): Enrollment[] {
    return [
      {
        id: 'enrollment-1',
        courseId: 'course-angular',
        studentId: 'student-1',
        progress: 50,
        completed: false,
        completedLessonIds: ['lesson-angular-1', 'lesson-angular-2'],
        quizScores: { 'quiz-angular-1': 80 },
        enrolledAt: '2026-03-04T10:00:00.000Z'
      },
      {
        id: 'enrollment-2',
        courseId: 'course-node',
        studentId: 'student-1',
        progress: 100,
        completed: true,
        completedLessonIds: ['lesson-node-1', 'lesson-node-2', 'lesson-node-3'],
        quizScores: { 'quiz-node-1': 95 },
        certificateIssued: true,
        enrolledAt: '2026-02-21T10:00:00.000Z'
      },
      {
        id: 'enrollment-3',
        courseId: 'course-angular',
        studentId: 'student-2',
        progress: 25,
        completed: false,
        completedLessonIds: ['lesson-angular-1'],
        quizScores: {},
        enrolledAt: '2026-03-18T10:00:00.000Z'
      }
    ];
  }

  private buildSeedNotifications(): NotificationItem[] {
    return [
      {
        id: 'notif-1',
        title: 'Assignment due tomorrow',
        message: 'Finish the state management worksheet before 5 PM.',
        type: 'warning',
        userId: 'student-1',
        createdAt: '2026-04-15T08:00:00.000Z',
        read: false
      },
      {
        id: 'notif-2',
        title: 'Course approved',
        message: 'Your Angular Fundamentals course is now visible to students.',
        type: 'success',
        userId: 'instructor-1',
        createdAt: '2026-04-14T08:00:00.000Z',
        read: false
      }
    ];
  }

  private buildSeedCourses(): Course[] {
    const angularQuiz: Quiz = {
      id: 'quiz-angular-1',
      title: 'Angular Essentials Quiz',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          question: 'Which Angular API is commonly used for dependency injection inside a standalone component?',
          options: ['inject()', 'require()', 'mount()', 'provide()'],
          answerIndex: 0
        },
        {
          id: 'q2',
          question: 'Which package powers reactive form controls?',
          options: ['@angular/router', '@angular/forms', '@angular/common', '@angular/cdk'],
          answerIndex: 1
        }
      ]
    };

    const nodeQuiz: Quiz = {
      id: 'quiz-node-1',
      title: 'REST API Foundations',
      passingScore: 75,
      questions: [
        {
          id: 'nq1',
          question: 'Which HTTP verb is usually used to create a new resource?',
          options: ['GET', 'POST', 'PATCH', 'DELETE'],
          answerIndex: 1
        },
        {
          id: 'nq2',
          question: 'Which Express middleware helps parse JSON bodies?',
          options: ['express.json()', 'express.static()', 'express.auth()', 'express.render()'],
          answerIndex: 0
        }
      ]
    };

    return [
      {
        id: 'course-angular',
        title: 'Angular Fundamentals',
        description: 'Build production-ready Angular apps with standalone APIs, routing, forms, and Material UI.',
        instructorId: 'instructor-1',
        instructor: 'John Carter',
        category: 'Web Development',
        duration: '18h 30m',
        level: 'beginner',
        enrolled: 1420,
        rating: 4.8,
        status: 'approved',
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
        tags: ['Angular', 'TypeScript', 'Frontend'],
        lessons: [
          {
            id: 'lesson-angular-1',
            title: 'Setting up the Workspace',
            summary: 'Angular CLI, project structure, and development workflow.',
            type: 'video',
            duration: '16 min',
            videoUrl: 'https://www.youtube.com/embed/3qBXWUpoPHo',
            completedBy: ['student-1', 'student-2']
          },
          {
            id: 'lesson-angular-2',
            title: 'Reactive Forms in Practice',
            summary: 'Validation, async states, and clean form UX.',
            type: 'video',
            duration: '22 min',
            videoUrl: 'https://www.youtube.com/embed/frnK8oXrG0k',
            completedBy: ['student-1']
          },
          {
            id: 'lesson-angular-3',
            title: 'Lazy Loading Routes',
            summary: 'Optimize bundles and structure route-level features.',
            type: 'text',
            duration: '14 min',
            content: 'This lesson covers route chunking, guard composition, and preload strategies.'
          }
        ],
        resources: [
          {
            id: 'resource-angular-1',
            name: 'Angular cheatsheet',
            type: 'pdf',
            url: 'https://angular.dev/assets/images/press-kit/angular_icon_gradient.gif',
            downloadable: true
          },
          {
            id: 'resource-angular-2',
            name: 'Starter lesson deck',
            type: 'text',
            url: '#',
            downloadable: false
          }
        ],
        quizzes: [angularQuiz],
        assignments: [
          {
            id: 'assignment-angular-1',
            title: 'Dashboard layout challenge',
            dueDate: '2026-04-18',
            submissions: 42
          }
        ],
        reviews: [
          {
            id: 'review-angular-1',
            studentId: 'student-1',
            studentName: 'Jane Rivera',
            rating: 5,
            comment: 'Clear pacing and the project walkthroughs are actually useful.',
            createdAt: '2026-04-10T09:00:00.000Z'
          }
        ],
        createdAt: '2026-02-05T09:00:00.000Z'
      },
      {
        id: 'course-node',
        title: 'Node.js API Development',
        description: 'Design REST APIs with Express, validation, MongoDB patterns, and secure auth flows.',
        instructorId: 'instructor-2',
        instructor: 'Sarah Thompson',
        category: 'Backend',
        duration: '21h 10m',
        level: 'intermediate',
        enrolled: 910,
        rating: 4.6,
        status: 'approved',
        thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
        tags: ['Node.js', 'Express', 'MongoDB'],
        lessons: [
          {
            id: 'lesson-node-1',
            title: 'Express Bootstrapping',
            summary: 'Set up routes, middleware, and base architecture.',
            type: 'video',
            duration: '19 min',
            videoUrl: 'https://www.youtube.com/embed/Oe421EPjeBE'
          },
          {
            id: 'lesson-node-2',
            title: 'Validation and Error Handling',
            summary: 'Prevent bad input and return consistent API errors.',
            type: 'pdf',
            duration: '11 min',
            content: 'PDF notes on validating API payloads and structuring failures.'
          },
          {
            id: 'lesson-node-3',
            title: 'JWT Auth with Role Guards',
            summary: 'Issue and verify tokens across route-protected APIs.',
            type: 'text',
            duration: '17 min',
            content: 'Text lesson covering JWT issuance, expiry, and authorization checks.'
          }
        ],
        resources: [
          {
            id: 'resource-node-1',
            name: 'Postman collection',
            type: 'pdf',
            url: '#',
            downloadable: true
          }
        ],
        quizzes: [nodeQuiz],
        assignments: [
          {
            id: 'assignment-node-1',
            title: 'Secure enrollments API',
            dueDate: '2026-04-24',
            submissions: 29
          }
        ],
        reviews: [
          {
            id: 'review-node-1',
            studentId: 'student-1',
            studentName: 'Jane Rivera',
            rating: 4,
            comment: 'Really practical examples. I wanted a bit more Mongo coverage.',
            createdAt: '2026-04-11T09:00:00.000Z'
          }
        ],
        createdAt: '2026-01-28T09:00:00.000Z'
      },
      {
        id: 'course-design',
        title: 'Product Design Systems',
        description: 'Design scalable interfaces with tokens, component libraries, and accessibility reviews.',
        instructorId: 'instructor-1',
        instructor: 'John Carter',
        category: 'Design',
        duration: '12h 40m',
        level: 'intermediate',
        enrolled: 320,
        rating: 4.4,
        status: 'pending',
        thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
        tags: ['Design Systems', 'Accessibility', 'Figma'],
        lessons: [
          {
            id: 'lesson-design-1',
            title: 'Token Strategy',
            summary: 'Naming, theming, and multi-brand structure.',
            type: 'text',
            duration: '13 min',
            content: 'A concise breakdown of token decisions and governance.'
          }
        ],
        resources: [
          {
            id: 'resource-design-1',
            name: 'Audit worksheet',
            type: 'pdf',
            url: '#',
            downloadable: true
          }
        ],
        quizzes: [],
        assignments: [
          {
            id: 'assignment-design-1',
            title: 'Accessibility audit',
            dueDate: '2026-04-30',
            submissions: 0
          }
        ],
        reviews: [],
        createdAt: '2026-04-09T09:00:00.000Z'
      }
    ];
  }
}
