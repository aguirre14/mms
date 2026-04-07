-- Create enum types
CREATE TYPE user_role AS ENUM ('admin', 'attorney', 'paralegal', 'client');
CREATE TYPE matter_status AS ENUM ('active', 'closed', 'on_hold');
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed');

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'paralegal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Matters table
CREATE TABLE IF NOT EXISTS matters (
  id UUID PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status matter_status DEFAULT 'active',
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attorney_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  filename VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type VARCHAR(100),
  uploaded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status task_status DEFAULT 'pending',
  priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  assigned_to UUID NOT NULL REFERENCES users(id),
  due_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Time entries table (for billing)
CREATE TABLE IF NOT EXISTS time_entries (
  id UUID PRIMARY KEY,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  hours DECIMAL(10, 2) NOT NULL,
  description TEXT,
  rate_per_hour DECIMAL(10, 2),
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Comments/Notes table (for collaboration)
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Matter-Document sharing table
CREATE TABLE IF NOT EXISTS matter_access (
  id UUID PRIMARY KEY,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_level VARCHAR(50) DEFAULT 'view', -- view, edit, admin
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(matter_id, user_id)
);

-- Create indexes for performance
CREATE INDEX idx_matters_attorney_id ON matters(attorney_id);
CREATE INDEX idx_matters_client_id ON matters(client_id);
CREATE INDEX idx_documents_matter_id ON documents(matter_id);
CREATE INDEX idx_tasks_matter_id ON tasks(matter_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_time_entries_matter_id ON time_entries(matter_id);
CREATE INDEX idx_comments_matter_id ON comments(matter_id);
CREATE INDEX idx_matter_access_matter_id ON matter_access(matter_id);

-- Demo users for local development
INSERT INTO users (id, email, password_hash, first_name, last_name, role)
VALUES
(
  '00000000-0000-0000-0000-000000000001',
  'admin@test.com',
  '$2a$10$F4i.5hn9uz0WLwM2jtxPKeRUHHvLPKeTbIogJgTodXufDQ5JzODPa',
  'Admin',
  'User',
  'admin'
),
(
  '00000000-0000-0000-0000-000000000002',
  'harvey.specter@test.com',
  '$2a$10$ChxG5vcM7jCJBrp0xBdrWOE1u7uuHUBDULbzrq5kebJF1VsVal22G',
  'Harvey',
  'Specter',
  'attorney'
),
(
  '00000000-0000-0000-0000-000000000003',
  'rachel.zane@test.com',
  '$2a$10$C0/OYddWMCvtOVB8kTGPheCf9na9KVxU4SDwpoelKHfVAKk8Mm3ly',
  'Rachel',
  'Zane',
  'paralegal'
),
(
  '00000000-0000-0000-0000-000000000004',
  'mike.ross@test.com',
  '$2a$10$W50w7JJPug6yWem/p9/SMetuv2aJ5n1IE.l0oXg6qbWEg1z0a6YI6',
  'Mike',
  'Ross',
  'client'
)
ON CONFLICT DO NOTHING;
