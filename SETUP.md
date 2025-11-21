# Setup Guide - DataTrack KMRL

Complete setup instructions for the DataTrack KMRL Document Management System.

## 📋 Prerequisites

### Required Software
- **Python 3.10+** - [Download](https://www.python.org/downloads/)
- **Node.js 18+** - [Download](https://nodejs.org/)
- **Git** - [Download](https://git-scm.com/)

### Required Accounts & API Keys

1. **Google Cloud Platform**
   - Enable Cloud Vision API
   - Enable Cloud Translation API
   - Create Service Account and download JSON credentials
   - [Setup Guide](https://cloud.google.com/docs/authentication/getting-started)

2. **Google Gemini API**
   - Get API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

3. **AWS Account**
   - Create S3 bucket for document storage
   - Generate IAM access keys with S3 permissions
   - [S3 Setup Guide](https://docs.aws.amazon.com/AmazonS3/latest/userguide/creating-bucket.html)

4. **Supabase**
   - Create project at [supabase.com](https://supabase.com)
   - Get Project URL and Service Role Key
   - Create tables using schema in `ai-services/db/supabase_schema.txt`

5. **Pinecone**
   - Create account at [pinecone.io](https://www.pinecone.io/)
   - Create index with dimension 384 (for sentence-transformers)
   - Get API key and environment name

## 🚀 Installation Steps

### 1. Clone Repository

```bash
git clone https://github.com/kasimlohar/DataTrack-KMRL-SIH2025.git
cd DataTrack-KMRL-SIH2025
```

### 2. AI Services Setup (Backend)

```bash
cd ai-services

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

#### Configure Environment Variables

Create `.env` file in `ai-services/` directory:

```env
# Google Cloud Configuration
GOOGLE_APPLICATION_CREDENTIALS=./service-account-file.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id

# Gemini AI
GEMINI_API_KEY=your-gemini-api-key

# AWS S3
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=your-region
S3_BUCKET_NAME=your-bucket-name

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key

# Pinecone
PINECONE_API_KEY=your-pinecone-api-key
PINECONE_ENVIRONMENT=your-environment
PINECONE_INDEX_NAME=datatrack-documents

# Server Configuration
PORT=8001
HOST=0.0.0.0
```

#### Add Google Cloud Credentials

1. Download your Google Cloud Service Account JSON file
2. Rename it to `service-account-file.json`
3. Place it in the `ai-services/` directory
4. **IMPORTANT:** This file is gitignored - never commit it!

#### Create Supabase Tables

```bash
# Connect to your Supabase project and run the SQL from:
# ai-services/db/supabase_schema.txt
```

The schema includes tables for:
- `users` - User accounts
- `documents` - Document metadata
- `chat_history` - RAG conversation history

### 3. Frontend Setup

```bash
cd client

# Install dependencies
npm install

# Or using bun (faster)
bun install
```

#### Configure Environment Variables

Create `.env.local` file in `client/` directory:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8001
NEXT_PUBLIC_CLIENT_URL=http://localhost:8080

# Optional: Analytics
NEXT_PUBLIC_ANALYTICS_ID=your-analytics-id
```

### 4. Running the Application

#### Start AI Services (Backend)

```bash
cd ai-services

# Make sure virtual environment is activated
python src/main.py

# Server will start on http://localhost:8001
# API docs available at http://localhost:8001/docs
```

#### Start Frontend

```bash
cd client

# Development mode
npm run dev

# Frontend will start on http://localhost:8080
```

#### Access the Application

- **Frontend:** http://localhost:8080
- **API Docs:** http://localhost:8001/docs
- **API Health:** http://localhost:8001/health

## 🧪 Verify Installation

### Test AI Services

```bash
# From ai-services directory
python test_api.py

# Or test individual components
python debug_classify.py
```

### Test Document Upload

1. Navigate to http://localhost:8080/upload
2. Upload a sample document (image, PDF, or DOC)
3. Verify OCR, translation, and classification work
4. Check document appears in http://localhost:8080/search

### Test RAG Chat

1. Navigate to http://localhost:8080/search
2. Upload a few documents
3. Use the chat interface to ask questions about uploaded documents
4. Verify citations and source links work

## 🐛 Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Kill process on port 8001 (AI Services)
# Windows:
netstat -ano | findstr :8001
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:8001 | xargs kill -9

# Kill process on port 8080 (Frontend)
# Windows:
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:8080 | xargs kill -9
```

#### Google Cloud Authentication Error
- Verify `service-account-file.json` is in correct location
- Check file permissions
- Ensure APIs are enabled in Google Cloud Console

#### Pinecone Connection Error
- Verify API key and environment name
- Check if index exists with correct dimensions (384)
- Ensure index is not in "initializing" state

#### Supabase Connection Error
- Verify URL and Service Role Key (not anon key)
- Check if tables are created
- Ensure RLS policies allow service role access

#### Module Not Found Errors
```bash
# Reinstall dependencies
pip install -r requirements.txt --upgrade

# Or for frontend
npm install --force
```

## 🔒 Security Notes

### Files to NEVER Commit
- `service-account-file.json`
- `.env` files
- `node_modules/`
- `__pycache__/`
- `venv/`

### Verify Gitignore
```bash
# Check what Git will track
git status

# Should NOT see:
# - .env files
# - service-account-file.json
# - credentials.json
# - node_modules/
```

## 📦 Production Deployment

### Environment Variables for Production

Set these as environment variables (not in .env files):

```bash
# AI Services
GOOGLE_CLOUD_PROJECT_ID
GEMINI_API_KEY
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
S3_BUCKET_NAME
SUPABASE_URL
SUPABASE_KEY
PINECONE_API_KEY
PINECONE_INDEX_NAME

# Frontend
NEXT_PUBLIC_API_URL=https://api.your-domain.com
```

### Docker Deployment (Optional)

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build individually
cd ai-services
docker build -t datatrack-ai .
docker run -p 8001:8001 --env-file .env datatrack-ai
```

## 🆘 Getting Help

- **Documentation:** Check [DIRECTORY_STRUCTURE.md](DIRECTORY_STRUCTURE.md) for code organization
- **API Docs:** Visit http://localhost:8001/docs when server is running
- **Issues:** Create an issue on GitHub with:
  - Error message
  - Steps to reproduce
  - Environment details (OS, Python version, Node version)

## ✅ Next Steps

After successful setup:

1. **Upload Sample Documents** - Test different file types (PDF, images, DOC)
2. **Test Classification** - Verify documents are categorized correctly
3. **Try RAG Chat** - Ask questions about your documents
4. **Check Analytics** - View processing metrics at `/analytics`
5. **Explore API** - Use interactive docs at `/docs`

Happy coding! 🚀
