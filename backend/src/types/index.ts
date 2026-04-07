export enum UserRole {
  ADMIN = 'admin',
  ATTORNEY = 'attorney',
  PARALEGAL = 'paralegal',
  CLIENT = 'client',
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface Matter {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'closed' | 'on_hold';
  client_id: string;
  attorney_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface Document {
  id: string;
  matter_id: string;
  filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface Task {
  id: string;
  matter_id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to: string;
  due_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface Comment {
  id: string;
  matter_id?: string;
  document_id?: string;
  task_id?: string;
  user_id: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export interface MatterActivity {
  id: string;
  matter_id: string;
  activity_type: 'matter_created' | 'matter_updated' | 'document_uploaded' | 'task_created' | 'comment_added';
  title: string;
  description?: string;
  actor_name?: string;
  created_at: Date;
}

export interface TimeEntry {
  id: string;
  matter_id: string;
  user_id: string;
  hours: number;
  description: string;
  rate_per_hour: number;
  date: Date;
  created_at: Date;
}
