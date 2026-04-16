# Northstar LMS

A full-featured Angular 21 learning management system with three roles: Admin, Instructor, and Student.

## Included features

- Mock JWT authentication with role-based route guards
- Admin dashboard for user management, course approvals, and analytics
- Instructor dashboard for creating, editing, and deleting courses
- Student dashboard for enrolled courses, notifications, and certificates
- Course catalog with search, category filters, ratings, and enrollment
- Course detail page with lessons, embedded video playback, downloads, quizzes, reviews, and progress tracking
- Dark mode toggle and responsive dashboard shell
- Lazy-loaded standalone route components
- Reactive forms and RxJS-backed local state

## Demo credentials

Password for every demo account: `password`

- Admin: `admin@lms.com`
- Instructor: `instructor@lms.com`
- Student: `student@lms.com`

## Local development

```bash
npm install
npm start
```

Open `http://localhost:4200/` by default.

For this session, the app is also running on:

`http://localhost:4201/`

## Production build

```bash
npm run build
```

The latest build output is generated in `dist/lms-system`.

## Notes

- The backend is mocked with localStorage-backed services so the LMS works without an external API.
- New registrations are persisted locally and immediately signed in.
- Course approvals, enrollments, quiz scores, notifications, and reviews are persisted in the browser.

## Suggested next steps

1. Replace localStorage services with a Node.js + Express + MongoDB API.
2. Add screenshot capture and a short walkthrough video for deliverables.
3. Deploy the built app to Firebase Hosting, Netlify, or Vercel.
