export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'student';
  title?: string;
  avatar?: string;
  active?: boolean;
  joinedAt?: string;
}

export interface AuthResponse {
  token: string;
  user?: User;
}
