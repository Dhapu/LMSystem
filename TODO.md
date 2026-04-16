# LMS Development Plan

## Phase 1: Setup (Current)

- [x] Angular CLI installed
- [x] Project created: lms-system
- [x] Base deps installed

## Phase 2: Dependencies & Config

1. Install Angular Material and related: `cd lms-system && npm i @angular/material @angular/cdk @angular/animations @angular/material-icons @angular/fire jwt-decode date-fns`
2. Update angular.json for Material theme
3. Update app.config.ts with providersAsync for Firebase, HTTP, animations

## Phase 3: Layout & Navigation

1. Replace app.html with basic Material layout (sidenav, toolbar)
2. Create NavigationComponent with role-based menu
3. Update app.ts and routes for layout children

## Phase 4: Authentication

1. Create models: User, Token, Role enum
2. AuthService: login/register mock, localStorage
3. Login/Register components
4. Guards: CanActivate for auth/role

## Phase 5: Core Modules (Lazy)

1. Admin module: dashboard, users table, courses approval
2. Instructor module: create course, lessons, quizzes, students
3. Student module: courses list, enroll, progress, quizzes

## Phase 6: Services & Data

1. CourseService, UserService, EnrollmentService, QuizService with mock data
2. Reactive forms for create/edit

## Phase 7: Features

1. Course browse, search, ratings
2. Progress tracking
3. Quizzes with scoring

## Phase 8: Polish & Deploy

1. Responsive, dark mode?
2. ng build, deploy to Vercel/Netlify
3. Update README.md with setup/run/deploy instructions

Progress: Phase 1 complete.

