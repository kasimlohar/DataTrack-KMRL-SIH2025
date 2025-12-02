# DataTrack Setup Instructions - Backend Branch

## Option 1: Docker Setup (Recommended)

### 1. Configure Environment

```powershell
# Copy environment template
Copy-Item .env.example .env

# Edit .env file with your credentials:
# - GEMINI_API_KEY (required)
# - SUPABASE_URL and keys
# - S3 credentials (optional, uses MinIO locally)
```

### 2. Start Services with Docker

```powershell
# Start backend services (MinIO, Python AI service)
docker compose -f docker-compose.dev.yml up --build

# This will start:
# - MinIO S3-compatible storage (ports 9000, 9001)
# - Backend AI service (port 8001)
```

### 3. Start Frontend

```powershell
# In a new terminal
cd frontend
npm install
npm run dev

# Frontend will be available at http://localhost:8080
```

## Option 2: Manual Setup

### 1. Setup Backend (Python AI Service)

```powershell
cd backend

# Create virtual environment
python -m venv .venv
.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
Copy-Item .env.example .env
# Edit .env file - minimum required: GEMINI_API_KEY

# Start the AI service
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001
```

### 2. Setup Frontend

```powershell
cd frontend

# Install dependencies
npm install

# Configure environment
Copy-Item .env.example .env.local
# Edit .env.local file

# Start development server
npm run dev
```

## Access URLs

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:8001
- **API Documentation**: http://localhost:8001/docs
- **MinIO Console**: http://localhost:9001 (admin/admin123)

## Required Environment Variables

### For Backend (.env in root and backend/.env):

```env
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_key
```

### For Frontend (frontend/.env.local):

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8001
```

## Testing the Setup

1. Open http://localhost:8080 - should show DataTrack frontend
2. Open http://localhost:8001/health - should return service health status
3. Open http://localhost:8001/docs - should show FastAPI documentation

## Troubleshooting

### Common Issues:

1. **GEMINI_API_KEY not configured**: Get API key from https://aistudio.google.com/app/apikey
2. **Port conflicts**: Make sure ports 8080, 8001, 6379, 9000, 9001 are free
3. **Python version**: Requires Python 3.11+
4. **Node.js version**: Requires Node.js 18+

### Quick Health Check:

```powershell
# Check if backend is running
curl http://localhost:8001/health

# Check if frontend is accessible
curl http://localhost:8080
```
