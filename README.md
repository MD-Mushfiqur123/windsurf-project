# CodeCollab

A GitHub-like code collaboration platform built with Next.js, TypeScript, Express, and PostgreSQL.

## 🚀 Quick Start

### Option 1: Automatic Setup (Recommended)

**Windows:**
```bash
start.bat
```

**Linux/Mac:**
```bash
python start.py
```

This will automatically:
- ✅ Check prerequisites (Node.js, Docker, PostgreSQL, Redis)
- ✅ Setup environment files
- ✅ Install all dependencies
- ✅ Setup database and run migrations
- ✅ Seed initial data
- ✅ Start all services

### Option 2: Manual Setup

#### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

#### 1) Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

API runs at `http://localhost:5000/api/v1`.

#### 2) Frontend Setup

```bash
cd frontend
cp .env.example .env.local
# Edit .env.local if needed
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

### Docker Setup

```bash
docker compose up --build
```

## 📁 Project Structure

```
project-root/
├── backend/                 # Node.js + Express API
│   ├── src/
│   │   ├── config/         # Database, Redis, JWT config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Helper functions
│   │   └── server.ts       # Server entry point
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   └── package.json
├── frontend/               # Next.js app
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/    # React components
│   │   ├── lib/           # Utilities, API client
│   │   ├── hooks/         # Custom hooks
│   │   ├── store/         # State management
│   │   └── types/         # TypeScript types
│   └── package.json
├── docker-compose.yml     # Docker configuration
├── start.py              # Python setup script
└── start.bat             # Windows setup script
```

## 🔐 Authentication Features

- ✅ User registration with email verification
- ✅ Secure login with JWT tokens
- ✅ Password reset functionality
- ✅ Token refresh mechanism
- ✅ Protected routes with middleware
- ✅ User profile management
- ✅ Follow/unfollow users

## 🛠️ Technology Stack

### Backend
- **Node.js 20+** with Express.js
- **TypeScript** for type safety
- **PostgreSQL 15+** with Prisma ORM
- **Redis 7+** for caching and sessions
- **JWT** for authentication
- **bcrypt** for password hashing
- **nodemailer** for emails
- **socket.io** for real-time features
- **Winston** for logging
- **Zod** for validation

### Frontend
- **Next.js 14+** with App Router
- **TypeScript** for type safety
- **TailwindCSS** for styling
- **shadcn/ui** for components
- **Zustand** for state management
- **React Hook Form + Zod** for forms
- **TanStack Query** for API calls
- **Axios** for HTTP client

## 📊 Database Schema

The application includes these main tables:
- `users` - User accounts and profiles
- `email_verification_tokens` - Email verification
- `password_reset_tokens` - Password reset tokens
- `refresh_tokens` - JWT refresh tokens
- `sessions` - User sessions
- `ssh_keys` - SSH keys for Git
- `personal_access_tokens` - API access tokens
- `follows` - User relationships

## 🌐 API Endpoints

All endpoints are under `/api/v1`:

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/verify-email` - Verify email
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - User logout
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Reset password
- `GET /auth/me` - Get current user

### Users
- `GET /users/:username` - Get user profile
- `PUT /users/:username` - Update profile (auth required)
- `POST /users/:username/avatar` - Upload avatar (auth required)
- `PUT /users/:username/follow` - Follow user (auth required)
- `DELETE /users/:username/follow` - Unfollow user (auth required)
- `GET /users/:username/followers` - Get user's followers
- `GET /users/:username/following` - Get users followed

## 🧪 Test Accounts

After running the seed script, you can use these test accounts:

- **Admin**: `admin` / `admin123`
- **User**: `octocat` / `user123`

## 🔧 Development Commands

### Backend
```bash
npm run dev          # Start development server
npm run build        # Build TypeScript
npm run start        # Start production server
npm run migrate      # Run Prisma migrations
npm run seed         # Seed database
npm run prisma:studio # Open Prisma Studio
```

### Frontend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

## 🐳 Docker Commands

```bash
docker compose up --build          # Start all services
docker compose down                 # Stop all services
docker compose logs -f backend      # View backend logs
docker compose logs -f frontend     # View frontend logs
docker compose exec backend npm run migrate  # Run migrations in container
```

## 📝 Environment Variables

### Backend (.env)
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/codecollab?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
PORT=5000
FRONTEND_URL=http://localhost:3000
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
NODE_ENV=development
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

## 🚀 Deployment

### Production Build
```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm start
```

### Docker Production
```bash
docker compose -f docker-compose.prod.yml up --build
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Troubleshooting

### Common Issues

1. **Database connection failed**
   - Ensure PostgreSQL is running
   - Check DATABASE_URL in .env
   - Verify database exists

2. **Redis connection failed**
   - Ensure Redis is running
   - Check REDIS_URL in .env

3. **Port already in use**
   - Change PORT in .env
   - Kill process using the port

4. **Migration errors**
   - Drop and recreate database
   - Run `npx prisma migrate reset`

5. **Frontend build errors**
   - Clear node_modules and reinstall
   - Check TypeScript configuration

## 📞 Support

If you encounter any issues, please:
1. Check the troubleshooting section
2. Search existing issues
3. Create a new issue with detailed information
