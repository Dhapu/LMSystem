export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  userId: string;
  createdAt: string;
  read: boolean;
}
