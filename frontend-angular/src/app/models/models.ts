export interface User {
  id: number;
  username: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'USER';
}

export interface AuthResponse {
  token: string;
  type: string;
  id: number;
  username: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'USER';
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  scheduledDate: string | null;
  createdDate: string;
  updatedDate: string | null;
  reviewDate: string | null;
  rejectionReason: string | null;
  reviewComment: string | null;
  assignedUser: User;
  createdBy: User;
  reviewedBy: User | null;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  priority: string;
  scheduledDate: string | null;
  assignedUserId: number | null;
}

export interface ApprovalRequest {
  action: 'APPROVE' | 'REJECT';
  comment: string | null;
  rejectionReason: string | null;
}

export interface DashboardStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface Notification {
  id: number;
  message: string;
  read: boolean;
  createdAt: string;
  taskId: number | null;
}
