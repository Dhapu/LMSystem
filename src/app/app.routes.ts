import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./auth/login.component').then((m) => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./register.component').then((m) => m.RegisterComponent) },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard('admin')],
    loadComponent: () => import('./admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent)
  },
  {
    path: 'instructor',
    canActivate: [authGuard, roleGuard('instructor')],
    loadComponent: () => import('./instructor/instructor-dashboard.component').then((m) => m.InstructorDashboardComponent)
  },
  {
    path: 'student',
    canActivate: [authGuard, roleGuard('student')],
    loadComponent: () => import('./student/student-dashboard.component').then((m) => m.StudentDashboardComponent)
  },
  {
    path: 'courses',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/course-catalog.component').then((m) => m.CourseCatalogComponent)
  },
  {
    path: 'courses/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/course-detail.component').then((m) => m.CourseDetailComponent)
  },
  { path: '**', redirectTo: '/login' }
];
