export type CourseStatus = 'pending' | 'approved' | 'rejected';

export interface CourseResource {
  id: string;
  name: string;
  type: 'pdf' | 'video' | 'text';
  url: string;
  downloadable?: boolean;
  duration?: string;
}

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  type: 'video' | 'pdf' | 'text';
  duration: string;
  completedBy?: string[];
  content?: string;
  videoUrl?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
}

export interface Quiz {
  id: string;
  title: string;
  passingScore: number;
  questions: QuizQuestion[];
}

export interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  submissions: number;
}

export interface Review {
  id: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructorId: string;
  instructor: string;
  category: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  enrolled: number;
  rating: number;
  status: CourseStatus;
  thumbnail: string;
  tags: string[];
  lessons: Lesson[];
  resources: CourseResource[];
  quizzes: Quiz[];
  assignments: Assignment[];
  reviews: Review[];
  createdAt: string;
}

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  progress: number;
  completed: boolean;
  completedLessonIds: string[];
  quizScores: Record<string, number>;
  certificateIssued?: boolean;
  enrolledAt: string;
}
