export type UserRole = 'admin' | 'attorney' | 'paralegal' | 'client'
export type MatterStatus = 'active' | 'closed' | 'on_hold'
export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
  created_at: string
}

export interface Matter {
  id: string
  title: string
  description: string
  status: MatterStatus
  client_id: string
  attorney_id: string
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  matter_id: string
  filename: string
  file_path: string
  download_url?: string
  file_size: number
  mime_type: string
  uploaded_by: string
  created_at: string
}

export interface Task {
  id: string
  matter_id: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assigned_to: string
  assigned_to_first_name?: string
  assigned_to_last_name?: string
  assigned_to_email?: string
  assigned_to_role?: UserRole
  due_date?: string
  created_at: string
  updated_at?: string
}

export interface Comment {
  id: string
  matter_id?: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
  first_name: string
  last_name: string
  email: string
  role: UserRole
}

export interface ActivityItem {
  id: string
  matter_id: string
  activity_type: 'matter_created' | 'matter_updated' | 'document_uploaded' | 'task_created' | 'comment_added'
  title: string
  description?: string
  actor_name?: string
  created_at: string
}

export interface TimeEntry {
  id: string
  matter_id: string
  user_id: string
  hours: number
  description: string
  rate_per_hour?: number | null
  date: string
  created_at: string
  first_name: string
  last_name: string
  email: string
  role: UserRole
}

export interface BillingSummary {
  entry_count: number
  total_hours: number
  total_value: number
}
