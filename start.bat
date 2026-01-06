@echo off
echo ========================================
echo CodeCollab - GitHub-like Platform Setup
echo ========================================
echo.

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

:: Check if Docker is running
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: Docker is not installed or not running
    echo You can still run without Docker if PostgreSQL and Redis are installed locally
    echo.
)

echo [1/6] Setting up environment files...
if not exist backend\.env (
    echo Creating backend\.env...
    (
        echo DATABASE_URL=postgresql://postgres:postgres@localhost:5432/codecollab?schema=public
        echo REDIS_URL=redis://localhost:6379
        echo JWT_SECRET=super_secret_access_key_change_in_production
        echo JWT_REFRESH_SECRET=super_secret_refresh_key_change_in_production
        echo PORT=5000
        echo FRONTEND_URL=http://localhost:3000
        echo EMAIL_HOST=smtp.gmail.com
        echo EMAIL_PORT=587
        echo EMAIL_USER=your_email@gmail.com
        echo EMAIL_PASSWORD=your_app_password
        echo NODE_ENV=development
    ) > backend\.env
    echo ✅ Backend .env created
) else (
    echo ✅ Backend .env already exists
)

if not exist frontend\.env.local (
    echo Creating frontend\.env.local...
    echo NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 > frontend\.env.local
    echo ✅ Frontend .env.local created
) else (
    echo ✅ Frontend .env.local already exists
)

echo.
echo [2/6] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install backend dependencies
    pause
    exit /b 1
)
echo ✅ Backend dependencies installed

echo.
echo [3/6] Installing frontend dependencies...
cd ..\frontend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install frontend dependencies
    pause
    exit /b 1
)
echo ✅ Frontend dependencies installed

cd ..

echo.
echo [4/6] Setting up database...
echo Please make sure PostgreSQL is running on localhost:5432
echo Creating database if not exists...
createdb -U postgres codecollab 2>nul
echo ✅ Database ready

echo.
echo [5/6] Running migrations...
cd backend
call npx prisma generate
call npx prisma migrate dev --name init
if %errorlevel% neq 0 (
    echo ❌ Migration failed
    pause
    exit /b 1
)
echo ✅ Migrations completed

echo.
echo [6/6] Starting services...
echo Starting backend server...
start "Backend Server" cmd /k "npm run dev"

timeout /t 3 /nobreak >nul

echo Starting frontend server...
start "Frontend Server" cmd /k "cd ..\frontend && npm run dev"

echo.
echo ========================================
echo 🎉 CodeCollab is running!
echo ========================================
echo.
echo 📍 URLs:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:5000/api/v1
echo    Health Check: http://localhost:5000/health
echo.
echo 👤 Test Accounts:
echo    Admin: admin / admin123
echo    User: octocat / user123
echo.
echo ⏹️  Close the terminal windows to stop services
echo ========================================
echo.
pause
