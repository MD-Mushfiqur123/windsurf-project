#!/usr/bin/env python3
"""
CodeCollab - GitHub-like code collaboration platform startup script
This script sets up and runs the entire application stack
"""

import os
import sys
import subprocess
import time
import signal
from pathlib import Path

class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def print_colored(text, color=Colors.ENDC):
    """Print colored text"""
    print(f"{color}{text}{Colors.ENDC}")

def run_command(cmd, cwd=None, check=True):
    """Run a shell command"""
    try:
        result = subprocess.run(
            cmd, 
            shell=True, 
            cwd=cwd,
            capture_output=True, 
            text=True,
            check=check
        )
        return result.stdout.strip(), result.stderr.strip()
    except subprocess.CalledProcessError as e:
        if check:
            print_colored(f"Error running command: {cmd}", Colors.FAIL)
            print_colored(f"Error: {e.stderr}", Colors.FAIL)
            raise
        return e.stdout.strip(), e.stderr.strip()

def check_prerequisites():
    """Check if required tools are installed"""
    print_colored("🔍 Checking prerequisites...", Colors.HEADER)
    
    required_tools = {
        'node': 'Node.js',
        'npm': 'npm',
        'docker': 'Docker',
        'docker-compose': 'Docker Compose',
        'psql': 'PostgreSQL',
        'redis-cli': 'Redis'
    }
    
    missing = []
    for tool, name in required_tools.items():
        try:
            run_command(f"{tool} --version", check=False)
            print_colored(f"✅ {name} found", Colors.GREEN)
        except:
            print_colored(f"❌ {name} not found", Colors.FAIL)
            missing.append(name)
    
    if missing:
        print_colored(f"\n❌ Missing tools: {', '.join(missing)}", Colors.FAIL)
        print_colored("Please install the missing tools and try again.", Colors.WARNING)
        return False
    
    return True

def setup_environment():
    """Setup environment files"""
    print_colored("\n📝 Setting up environment files...", Colors.HEADER)
    
    # Backend environment
    backend_env = Path("backend/.env")
    if not backend_env.exists():
        print_colored("Creating backend .env file...", Colors.CYAN)
        with open(backend_env, 'w') as f:
            f.write("""DATABASE_URL=postgresql://postgres:postgres@localhost:5432/codecollab?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=super_secret_access_key_change_in_production
JWT_REFRESH_SECRET=super_secret_refresh_key_change_in_production
PORT=5000
FRONTEND_URL=http://localhost:3000
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
NODE_ENV=development
""")
        print_colored("✅ Backend .env created", Colors.GREEN)
    else:
        print_colored("✅ Backend .env already exists", Colors.GREEN)
    
    # Frontend environment
    frontend_env = Path("frontend/.env.local")
    if not frontend_env.exists():
        print_colored("Creating frontend .env.local file...", Colors.CYAN)
        with open(frontend_env, 'w') as f:
            f.write("NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1\n")
        print_colored("✅ Frontend .env.local created", Colors.GREEN)
    else:
        print_colored("✅ Frontend .env.local already exists", Colors.GREEN)

def install_dependencies():
    """Install npm dependencies"""
    print_colored("\n📦 Installing dependencies...", Colors.HEADER)
    
    # Backend dependencies
    print_colored("Installing backend dependencies...", Colors.CYAN)
    try:
        run_command("npm install", cwd="backend")
        print_colored("✅ Backend dependencies installed", Colors.GREEN)
    except Exception as e:
        print_colored(f"❌ Failed to install backend dependencies: {e}", Colors.FAIL)
        return False
    
    # Frontend dependencies
    print_colored("Installing frontend dependencies...", Colors.CYAN)
    try:
        run_command("npm install", cwd="frontend")
        print_colored("✅ Frontend dependencies installed", Colors.GREEN)
    except Exception as e:
        print_colored(f"❌ Failed to install frontend dependencies: {e}", Colors.FAIL)
        return False
    
    return True

def setup_database():
    """Setup PostgreSQL database"""
    print_colored("\n🗄️ Setting up database...", Colors.HEADER)
    
    try:
        # Check if PostgreSQL is running
        stdout, stderr = run_command("pg_isready -U postgres", check=False)
        if "no response" in stderr.lower():
            print_colored("❌ PostgreSQL is not running", Colors.FAIL)
            print_colored("Please start PostgreSQL service and try again", Colors.WARNING)
            return False
        
        # Create database
        print_colored("Creating database...", Colors.CYAN)
        try:
            run_command("createdb -U postgres codecollab", check=False)
        except:
            pass  # Database might already exist
        
        print_colored("✅ Database ready", Colors.GREEN)
        return True
    except Exception as e:
        print_colored(f"❌ Database setup failed: {e}", Colors.FAIL)
        return False

def run_migrations():
    """Run Prisma migrations"""
    print_colored("\n🔄 Running database migrations...", Colors.HEADER)
    
    try:
        # Generate Prisma client
        print_colored("Generating Prisma client...", Colors.CYAN)
        run_command("npx prisma generate", cwd="backend")
        
        # Run migrations
        print_colored("Running migrations...", Colors.CYAN)
        run_command("npx prisma migrate dev --name init", cwd="backend")
        
        print_colored("✅ Migrations completed", Colors.GREEN)
        return True
    except Exception as e:
        print_colored(f"❌ Migration failed: {e}", Colors.FAIL)
        return False

def seed_database():
    """Seed database with initial data"""
    print_colored("\n🌱 Seeding database...", Colors.HEADER)
    
    try:
        # Create seed script if it doesn't exist
        seed_file = Path("backend/src/seed.ts")
        if not seed_file.exists():
            print_colored("Creating seed script...", Colors.CYAN)
            seed_content = '''import { PrismaClient } from './config/database';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@codecollab.dev',
      passwordHash: adminPassword,
      fullName: 'Admin User',
      emailVerified: true,
      isActive: true,
      isAdmin: true,
    },
  });

  console.log('Admin user created:', admin.username);

  // Create sample user
  const userPassword = await bcrypt.hash('user123', 12);
  const user = await prisma.user.upsert({
    where: { username: 'octocat' },
    update: {},
    create: {
      username: 'octocat',
      email: 'octocat@github.com',
      passwordHash: userPassword,
      fullName: 'Octocat',
      bio: 'GitHub mascot',
      emailVerified: true,
      isActive: true,
      isAdmin: false,
    },
  });

  console.log('Sample user created:', user.username);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
'''
            with open(seed_file, 'w') as f:
                f.write(seed_content)
        
        # Run seed
        run_command("npm run seed", cwd="backend")
        print_colored("✅ Database seeded", Colors.GREEN)
        return True
    except Exception as e:
        print_colored(f"❌ Seeding failed: {e}", Colors.FAIL)
        return False

def start_services():
    """Start all services"""
    print_colored("\n🚀 Starting services...", Colors.HEADER)
    
    processes = []
    
    try:
        # Start Redis (if not running)
        print_colored("Checking Redis...", Colors.CYAN)
        try:
            run_command("redis-cli ping", check=False)
            print_colored("✅ Redis is running", Colors.GREEN)
        except:
            print_colored("⚠️ Redis not running, please start Redis manually", Colors.WARNING)
        
        # Start backend
        print_colored("Starting backend server...", Colors.CYAN)
        backend_process = subprocess.Popen(
            "npm run dev",
            shell=True,
            cwd="backend",
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        processes.append(("Backend", backend_process))
        print_colored("✅ Backend started on http://localhost:5000", Colors.GREEN)
        
        # Wait a bit for backend to start
        time.sleep(3)
        
        # Start frontend
        print_colored("Starting frontend server...", Colors.CYAN)
        frontend_process = subprocess.Popen(
            "npm run dev",
            shell=True,
            cwd="frontend",
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        processes.append(("Frontend", frontend_process))
        print_colored("✅ Frontend started on http://localhost:3000", Colors.GREEN)
        
        return processes
    except Exception as e:
        print_colored(f"❌ Failed to start services: {e}", Colors.FAIL)
        return []

def show_info():
    """Show application information"""
    print_colored("\n" + "="*60, Colors.BOLD)
    print_colored("🎉 CodeCollab is running!", Colors.GREEN)
    print_colored("="*60, Colors.BOLD)
    print_colored("\n📍 URLs:", Colors.HEADER)
    print_colored("   Frontend: http://localhost:3000", Colors.CYAN)
    print_colored("   Backend API: http://localhost:5000/api/v1", Colors.CYAN)
    print_colored("   Health Check: http://localhost:5000/health", Colors.CYAN)
    
    print_colored("\n👤 Test Accounts:", Colors.HEADER)
    print_colored("   Admin: admin / admin123", Colors.CYAN)
    print_colored("   User: octocat / user123", Colors.CYAN)
    
    print_colored("\n🔧 Development Commands:", Colors.HEADER)
    print_colored("   Backend logs: Check terminal", Colors.CYAN)
    print_colored("   Frontend logs: Check terminal", Colors.CYAN)
    print_colored("   Database: npx prisma studio (in backend folder)", Colors.CYAN)
    
    print_colored("\n⏹️  Press Ctrl+C to stop all services", Colors.WARNING)
    print_colored("="*60, Colors.BOLD)

def cleanup(processes):
    """Clean up processes"""
    print_colored("\n🛑 Stopping services...", Colors.HEADER)
    for name, process in processes:
        try:
            process.terminate()
            process.wait(timeout=5)
            print_colored(f"✅ {name} stopped", Colors.GREEN)
        except:
            try:
                process.kill()
                print_colored(f"✅ {name} killed", Colors.GREEN)
            except:
                print_colored(f"❌ Failed to stop {name}", Colors.FAIL)

def signal_handler(signum, frame, processes):
    """Handle Ctrl+C"""
    cleanup(processes)
    sys.exit(0)

def main():
    """Main function"""
    print_colored("🚀 CodeCollab Startup Script", Colors.BOLD + Colors.HEADER)
    print_colored("="*50, Colors.BOLD)
    
    # Check prerequisites
    if not check_prerequisites():
        return 1
    
    # Setup environment
    setup_environment()
    
    # Install dependencies
    if not install_dependencies():
        return 1
    
    # Setup database
    if not setup_database():
        return 1
    
    # Run migrations
    if not run_migrations():
        return 1
    
    # Seed database
    if not seed_database():
        return 1
    
    # Start services
    processes = start_services()
    if not processes:
        return 1
    
    # Show info
    show_info()
    
    # Setup signal handler
    signal.signal(signal.SIGINT, lambda s, f: signal_handler(s, f, processes))
    signal.signal(signal.SIGTERM, lambda s, f: signal_handler(s, f, processes))
    
    try:
        # Keep script running
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        cleanup(processes)
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
