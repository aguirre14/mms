# Matter Management Software

A locally-hosted matter management system similar to ShareDo, built with Node.js, React, PostgreSQL, and Docker Compose.

## Features

- **Authentication**: JWT-based user authentication with multiple roles
- **Matter Management**: Create, manage, and track legal matters
- **Document Storage**: Upload and organize documents by matter
- **Task Management**: Create and track tasks assigned to team members
- **User Roles**: 
  - Admin: Full system access
  - Attorney: Create and manage matters
  - Paralegal: Support matter management
  - Client: View assigned matters
- **Team Collaboration**: Task assignments and matter sharing (extensible)
- **Time Tracking**: Basic time entry for billing (schema included)

## Tech Stack

- **Backend**: Node.js + Express.js + TypeScript
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Database**: PostgreSQL 18
- **Container**: Docker + Docker Compose
- **Authentication**: JWT

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Or: Node.js 18+, PostgreSQL 18

### Option 1: Docker Compose (Recommended)

```bash
# Navigate to the project root
cd "Matter management Software"

# Start all services
docker-compose up -d

# Wait for services to be healthy (30-60 seconds)
docker-compose ps
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Database: localhost:5432

### Option 2: Local Development

**Backend Setup:**
```bash
cd backend
npm install
npm run build
# Create .env file with DATABASE_URL
npm run dev
```

**Frontend Setup:**
```bash
cd frontend
npm install
npm run dev
```

**Database Setup:**
```bash
# Install PostgreSQL and create database
psql -U postgres -c "CREATE DATABASE matter_management_db;"
psql -U postgres -d matter_management_db -f ../database/init.sql
```

## Login Credentials

Demo credentials (pre-loaded in database):
- **Email**: admin@test.com
- **Password**: admin123
- **Email**: harvey.specter@test.com
- **Password**: harvey123
- **Email**: rachel.zane@test.com
- **Password**: rachel123
- **Email**: mike.ross@test.com
- **Password**: mike123

Or create a new account during registration.

If you already created the Docker database volume before changing seed data, reset it to reload the demo users:

```bash
docker-compose down -v
docker-compose up -d --build
```

## Project Structure

```
Matter management Software/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── controllers/    # Business logic
│   │   ├── routes/         # API endpoints
│   │   ├── middleware/     # Auth, error handling
│   │   ├── types/          # TypeScript interfaces
│   │   ├── database/       # DB connection
│   │   └── index.ts        # Entry point
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
├── frontend/               # React + Vite app
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── store/         # Zustand stores
│   │   ├── services/      # API calls
│   │   ├── types/         # TypeScript types
│   │   └── App.tsx        # Root component
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── database/              # Database scripts
│   └── init.sql          # Schema initialization
├── docker-compose.yml     # Container orchestration
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Login user

### Users
- `GET /api/users/profile` - Get current user profile
- `GET /api/users` - List users (with optional role filter)
- `PUT /api/users/profile` - Update profile

### Matters
- `POST /api/matters` - Create matter
- `GET /api/matters` - List matters
- `GET /api/matters/:id` - Get matter details
- `PUT /api/matters/:id` - Update matter
- `DELETE /api/matters/:id` - Delete matter

### Documents
- `GET /api/documents/matter/:matterId` - Get matter documents
- `POST /api/documents/matter/:matterId` - Upload document
- `GET /api/documents/:documentId` - Get document
- `DELETE /api/documents/:documentId` - Delete document

### Tasks
- `POST /api/tasks/matter/:matterId` - Create task
- `GET /api/tasks/matter/:matterId` - List matter tasks
- `PUT /api/tasks/:taskId` - Update task
- `DELETE /api/tasks/:taskId` - Delete task

## Environment Variables

### Backend (.env)
```
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://mms_user:mms_password_dev@postgres:5432/matter_management_db
JWT_SECRET=your-secret-key-change-in-production
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:3001
```

## Database Schema

The system includes:
- **users**: System users with roles
- **matters**: Legal matters/cases
- **documents**: Files associated with matters
- **tasks**: Work items and assignments
- **time_entries**: Billing time tracking
- **comments**: Collaboration and notes
- **matter_access**: Fine-grained matter sharing

## Common Commands

```bash
# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop services
docker-compose down

# Rebuild containers
docker-compose up -d --build

# Access database
docker-compose exec postgres psql -U mms_user -d matter_management_db

# Check service health
docker-compose ps
```

## Development Workflow

1. **Backend changes**: Automatic reload via ts-node-dev in development mode
2. **Frontend changes**: Automatic reload via Vite HMR
3. **Database changes**: Modify `database/init.sql` and recreate containers

## Next Steps for Production

1. **Change JWT_SECRET** in docker-compose.yml
2. **Set up proper database credentials**
3. **Add SSL/TLS** with reverse proxy (nginx/traefik)
4. **Configure CORS** for production domain
5. **Add file storage**: S3 or other cloud storage
6. **Scale to Kubernetes** using helm charts
7. **Add monitoring**: Prometheus/Grafana
8. **Add logging**: ELK stack or cloud logging
9. **Set up CI/CD**: GitHub Actions, GitLab CI, etc.

## Features to Implement

- [ ] Email notifications
- [ ] Advanced permissions system
- [ ] Billing/invoicing module
- [ ] Document versioning
- [ ] Full-text search
- [ ] Matter templates
- [ ] Calendar/deadline reminders
- [ ] Audit logging
- [ ] Mobile app
- [ ] Two-factor authentication

## Troubleshooting

**Port already in use**:
```bash
# Change ports in docker-compose.yml or:
lsof -i :3001  # Find process on port 3001
```

**Database connection error**:
```bash
# Check PostgreSQL is running
docker-compose logs postgres

# Reset database
docker-compose down -v
docker-compose up -d
```

**Frontend can't connect to backend**:
- Check VITE_API_URL in .env
- Ensure backend is running on port 3001
- Check CORS settings in backend/src/index.ts

## License

MIT

## Support

For issues and questions, check the documentation or create an issue in the repository.
