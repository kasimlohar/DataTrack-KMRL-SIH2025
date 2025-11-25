# 🧹 Codebase Cleanup & Security Plan

**Date**: November 25, 2025
**Branch**: `cleanup/codebase-restructure`
**Priority**: 🔴 **CRITICAL** - Contains sensitive credential files

---

## 🚨 CRITICAL SECURITY ISSUES

### ⚠️ Sensitive Files Currently Tracked
1. **`server/config/google-cloud-credentials.json`** - Contains GCP private keys ❌
2. **`.env`** (if tracked) - May contain API keys and secrets
3. **`debug.log`** - May contain sensitive runtime data

### 🔐 Files to Immediately Untrack
```powershell
# Remove from Git tracking (but keep local copies)
git rm --cached server/config/google-cloud-credentials.json
git rm --cached .env
git rm --cached debug.log
git rm --cached server/.env
git rm --cached client/.env
git rm --cached client/.env.local
```

---

## 📋 CLEANUP CHECKLIST

### Phase 1: Security & Credentials (IMMEDIATE)
- [ ] Create new branch: `cleanup/codebase-restructure`
- [ ] Update `.gitignore` with comprehensive security patterns
- [ ] Untrack all `.env` files and credentials
- [ ] Create `.env.example` templates (server, client, ai-services)
- [ ] Rotate all exposed credentials (GCP, AWS, Supabase, JWT secrets)
- [ ] Run git history scan for accidentally committed secrets
- [ ] Add pre-commit hook to prevent credential commits

### Phase 2: Root Directory Cleanup (HIGH PRIORITY)
**Files to Move to `/docs`:**
- [ ] `BACKEND_AUDIT_REPORT.md` → `docs/audits/`
- [ ] `DEMO_CHECKLIST.md` → `docs/`
- [ ] `DIRECTORY_STRUCTURE.md` → `docs/`
- [ ] `ENHANCED_OCR_IMPLEMENTATION_REPORT.md` → `docs/implementation/`
- [ ] `FIXES.md` → `docs/implementation/`
- [ ] `FRONTEND_BACKEND_INTEGRATION.md` → `docs/integration/`
- [ ] `INTEGRATION_GUIDE.md` → `docs/integration/`
- [ ] `INTEGRATION_PROMPT.md` → `docs/prompts/`
- [ ] `INTEGRATION_STATUS.md` → `docs/integration/`
- [ ] `MANUAL_TEST_CHECKLIST.md` → `docs/testing/`
- [ ] `OCR_CHECKLIST.md` → `docs/implementation/ocr/`
- [ ] `OCR_QUICK_REFERENCE.md` → `docs/implementation/ocr/`
- [ ] `OCR_SUMMARY.md` → `docs/implementation/ocr/`
- [ ] `OCR_VERIFICATION_PLAN.md` → `docs/implementation/ocr/`
- [ ] `OCR_VERIFICATION_SUMMARY.md` → `docs/implementation/ocr/`
- [ ] `PHASE1_AUDIT_REPORT.md` → `docs/audits/`
- [ ] `QUICK_START.md` → `docs/`
- [ ] `TEST_RESULTS.md` → `docs/testing/`
- [ ] `UPLOAD_SYNC_TEST_PROMPT.md` → `docs/prompts/`
- [ ] `UPLOAD_SYSTEM_COMPLETE_SUMMARY.md` → `docs/implementation/`

**Files to Delete:**
- [ ] `project_structure.txt` (duplicate of PROJECT_STRUCTURE.md)
- [ ] `debug.log` (temporary file)
- [ ] `node_modules/` in root (if exists - should be in subprojects only)
- [ ] `package-lock.json` in root (if not needed)

**Files to Keep in Root:**
- ✅ `.gitignore`
- ✅ `.env.example` (create)
- ✅ `README.md`
- ✅ `docker-compose.yml`
- ✅ `package.json`

### Phase 3: Server Directory Cleanup
**Files to Move:**
- [ ] All `*_REPORT.md`, `*_GUIDE.md` → `docs/server/`
- [ ] Test scripts → `server/__tests__/scripts/` or `scripts/test/`
- [ ] `server/uploads/` → Add to `.gitignore` (user content)

**Files to Organize:**
- [ ] Create `server/config/.env.example`
- [ ] Move `google-cloud-credentials.json` → Use env var path instead
- [ ] Consolidate duplicate test files

### Phase 4: Client Directory Cleanup
**Files to Check:**
- [ ] Remove unused components
- [ ] Clean up duplicate hooks
- [ ] Verify all imports after moves
- [ ] Create `client/.env.example`

### Phase 5: Documentation Reorganization
**New Structure:**
```
docs/
├── README.md                     # Docs index
├── QUICK_START.md
├── DEMO_CHECKLIST.md
├── audits/
│   ├── BACKEND_AUDIT_REPORT.md
│   └── PHASE1_AUDIT_REPORT.md
├── implementation/
│   ├── FIXES.md
│   ├── UPLOAD_SYSTEM_COMPLETE_SUMMARY.md
│   ├── ENHANCED_OCR_IMPLEMENTATION_REPORT.md
│   └── ocr/
│       ├── OCR_CHECKLIST.md
│       ├── OCR_QUICK_REFERENCE.md
│       ├── OCR_SUMMARY.md
│       ├── OCR_VERIFICATION_PLAN.md
│       └── OCR_VERIFICATION_SUMMARY.md
├── integration/
│   ├── FRONTEND_BACKEND_INTEGRATION.md
│   ├── INTEGRATION_GUIDE.md
│   └── INTEGRATION_STATUS.md
├── prompts/
│   ├── INTEGRATION_PROMPT.md
│   └── UPLOAD_SYNC_TEST_PROMPT.md
├── testing/
│   ├── MANUAL_TEST_CHECKLIST.md
│   └── TEST_RESULTS.md
└── existing files...
    ├── ANALYTICS_IMPLEMENTATION_SUMMARY.md
    ├── analytics-api.md
    ├── api-routes.md
    ├── ARCHITECTURE.md
    ├── copilot-usage-guide.md
    ├── database-schema.md
    ├── FRONTEND_INTEGRATION_GUIDE.md
    ├── PRD.md
    ├── PROJECT_STRUCTURE.md
    ├── prompt-templates.md
    └── tech-stack.md
```

---

## 🔐 SECURITY IMPROVEMENTS

### 1. Enhanced `.gitignore`
Add these critical patterns:
```gitignore
# Credentials & Secrets (CRITICAL)
*.pem
*.key
*.p12
*credentials*.json
google-cloud-credentials.json
service-account*.json
firebase-adminsdk*.json
.env
.env.*
!.env.example
!.env.example.*

# Logs & Debug
*.log
debug.log
npm-debug.log*
error.log
combined.log

# Temporary files
*.tmp
*.temp
*.swp
*.swo
*~
.DS_Store
Thumbs.db

# User uploads & generated content
server/uploads/**/*
!server/uploads/.gitkeep
uploads/**/*
!uploads/.gitkeep
public/uploads/**/*
!public/uploads/.gitkeep

# Build artifacts
dist/
build/
.next/
out/
*.tsbuildinfo

# Test coverage
coverage/
.nyc_output/

# IDE
.vscode/
.idea/
*.sublime-*

# Database
*.db
*.sqlite
*.sqlite3

# Cache
.cache/
.parcel-cache/
.turbo/

# Dependencies
node_modules/
package-lock.json
yarn.lock
pnpm-lock.yaml
bun.lockb

# OS
.DS_Store
Thumbs.db
desktop.ini
```

### 2. Create `.env.example` Files

**`server/.env.example`:**
```env
# Database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
DATABASE_URL=your_postgres_connection_string

# Authentication
JWT_SECRET=your_jwt_secret_min_32_chars_long_random_string

# AWS S3
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=datatrack-documents

# Google Cloud (Vision API, Document AI)
GOOGLE_APPLICATION_CREDENTIALS=./config/google-cloud-credentials.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GCP_LOCATION=us
GCP_PROCESSOR_ID=your-processor-id

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Email (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Server Configuration
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

# Redis (Optional - for caching)
REDIS_URL=redis://localhost:6379

# Feature Flags
ENABLE_OCR=true
ENABLE_CLASSIFICATION=true
ENABLE_ENTITY_EXTRACTION=true
ENABLE_NOTIFICATIONS=true
```

**`client/.env.example`:**
```env
# API
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Feature Flags
NEXT_PUBLIC_ENABLE_ANALYTICS=true
NEXT_PUBLIC_ENABLE_NOTIFICATIONS=true

# Environment
NEXT_PUBLIC_APP_ENV=development
```

**`ai-services/.env.example`:**
```env
# AI Services Configuration
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_APPLICATION_CREDENTIALS=/path/to/credentials.json
OPENAI_API_KEY=your_openai_key_if_used
MODEL_PATH=./models
PORT=8000
```

### 3. Credential Management Best Practices
```markdown
## How to Handle Credentials

1. **NEVER commit these files:**
   - `.env`
   - `*credentials*.json`
   - Any file with API keys, passwords, or secrets

2. **Local Setup:**
   ```powershell
   # Copy example files
   cp .env.example .env
   cp server/.env.example server/.env
   cp client/.env.example client/.env

   # Edit with your actual credentials (use a secure editor)
   notepad server/.env
   ```

3. **Production Deployment:**
   - Use environment variables in hosting platforms
   - Vercel: Project Settings → Environment Variables
   - Azure: Application Settings → Configuration
   - Never store credentials in code or version control

4. **Sharing with Team:**
   - Use secure password managers (1Password, LastPass)
   - Share credentials through encrypted channels
   - Rotate credentials regularly
```

---

## 🗂️ IDEAL PROJECT STRUCTURE (AFTER CLEANUP)

```
DataTrack-KMRL-SIH2025/
├── .github/
│   └── copilot-instructions.md
├── .gitignore                    # ✅ Enhanced security
├── .env.example                  # ✅ New
├── README.md                     # ✅ Clean, professional
├── docker-compose.yml
├── package.json                  # Root workspace config only
│
├── ai-rules/                     # ✅ AI coding standards
├── ai-services/                  # ✅ Python AI microservices
│   ├── .env.example              # ✅ New
│   └── ...
│
├── client/                       # ✅ Frontend (Next.js)
│   ├── .env.example              # ✅ New
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── package.json
│
├── server/                       # ✅ Backend (Node.js)
│   ├── .env.example              # ✅ New
│   ├── config/
│   │   ├── .gitkeep
│   │   └── README.md             # Instructions to add credentials locally
│   ├── src/
│   ├── db/
│   ├── __tests__/
│   └── package.json
│
├── shared/                       # ✅ Shared types/schemas
│   └── src/
│
├── docs/                         # ✅ All documentation here
│   ├── README.md                 # Documentation index
│   ├── QUICK_START.md
│   ├── DEMO_CHECKLIST.md
│   ├── PROJECT_STRUCTURE.md
│   ├── audits/                   # ✅ New
│   ├── implementation/           # ✅ New
│   │   └── ocr/                  # ✅ New
│   ├── integration/              # ✅ New
│   ├── prompts/                  # ✅ New
│   └── testing/                  # ✅ New
│
├── data/                         # ✅ Sample data only
│   ├── mock-responses/
│   ├── sample-documents/
│   └── seed-data/
│
├── deployment/                   # ✅ Docker, K8s, Terraform
├── lib/                          # ✅ Shared libraries
└── scripts/                      # ✅ Utility scripts
    ├── setup/
    ├── test/
    └── deploy/
```

---

## 🚀 EXECUTION PLAN

### Step 1: Backup & Branch
```powershell
# Create backup branch
git checkout -b backup/pre-cleanup

# Create cleanup branch
git checkout feature/frontend-backend-integration
git checkout -b cleanup/codebase-restructure
```

### Step 2: Security First (CRITICAL)
```powershell
# Untrack sensitive files
git rm --cached server/config/google-cloud-credentials.json
git rm --cached .env
git rm --cached debug.log
git rm --cached -r server/uploads/ 2>$null

# Update .gitignore (apply enhanced version)
# Then commit
git add .gitignore
git commit -m "Security: Enhanced .gitignore and untracked credentials"
```

### Step 3: Create .env.example Files
```powershell
# Create environment templates
# (Copy content from above)

git add server/.env.example client/.env.example ai-services/.env.example
git commit -m "Security: Add .env.example templates for all services"
```

### Step 4: Reorganize Documentation
```powershell
# Create new doc directories
New-Item -ItemType Directory -Force docs/audits
New-Item -ItemType Directory -Force docs/implementation/ocr
New-Item -ItemType Directory -Force docs/integration
New-Item -ItemType Directory -Force docs/prompts
New-Item -ItemType Directory -Force docs/testing

# Move files
git mv BACKEND_AUDIT_REPORT.md docs/audits/
git mv PHASE1_AUDIT_REPORT.md docs/audits/
git mv FIXES.md docs/implementation/
git mv ENHANCED_OCR_IMPLEMENTATION_REPORT.md docs/implementation/
git mv UPLOAD_SYSTEM_COMPLETE_SUMMARY.md docs/implementation/

git mv OCR_CHECKLIST.md docs/implementation/ocr/
git mv OCR_QUICK_REFERENCE.md docs/implementation/ocr/
git mv OCR_SUMMARY.md docs/implementation/ocr/
git mv OCR_VERIFICATION_PLAN.md docs/implementation/ocr/
git mv OCR_VERIFICATION_SUMMARY.md docs/implementation/ocr/

git mv FRONTEND_BACKEND_INTEGRATION.md docs/integration/
git mv INTEGRATION_GUIDE.md docs/integration/
git mv INTEGRATION_STATUS.md docs/integration/

git mv INTEGRATION_PROMPT.md docs/prompts/
git mv UPLOAD_SYNC_TEST_PROMPT.md docs/prompts/

git mv MANUAL_TEST_CHECKLIST.md docs/testing/
git mv TEST_RESULTS.md docs/testing/

git mv DEMO_CHECKLIST.md docs/
git mv QUICK_START.md docs/
git mv DIRECTORY_STRUCTURE.md docs/

git commit -m "Docs: Reorganize documentation into structured folders"
```

### Step 5: Clean Up Temporary Files
```powershell
# Remove temporary/duplicate files
git rm project_structure.txt
git rm debug.log

git commit -m "Cleanup: Remove temporary and duplicate files"
```

### Step 6: Update README.md Links
Update `README.md` to point to new doc locations:
```markdown
## 📚 Documentation
- [Quick Start Guide](./docs/QUICK_START.md)
- [Demo Checklist](./docs/DEMO_CHECKLIST.md)
- [Project Structure](./docs/PROJECT_STRUCTURE.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [API Documentation](./docs/api-routes.md)
- [Database Schema](./docs/database-schema.md)

### Implementation Guides
- [OCR Implementation](./docs/implementation/ocr/)
- [Frontend-Backend Integration](./docs/integration/)
- [Testing Guide](./docs/testing/)
```

### Step 7: Validate & Test
```powershell
# Check for broken imports
cd server; npm run build
cd ../client; npm run build

# Run tests
npm run test

# Verify .gitignore is working
git status  # Should not show .env files
```

### Step 8: Create Credentials README
```powershell
# Create guide for credentials setup
# (See next section)

git add server/config/README.md
git commit -m "Docs: Add credentials setup guide"
```

### Step 9: Final Commit & Push
```powershell
git add -A
git commit -m "Cleanup: Finalize codebase restructure and security improvements"

# Push to remote (creates new branch)
git push -u origin cleanup/codebase-restructure
```

### Step 10: Create Pull Request
- Go to GitHub
- Create PR: `cleanup/codebase-restructure` → `feature/frontend-backend-integration`
- Title: "🧹 Codebase Cleanup: Security & Structure Improvements"
- Review changes carefully
- Merge after validation

---

## 📝 POST-CLEANUP ACTIONS

### 1. Rotate All Credentials
**CRITICAL: The exposed credentials MUST be rotated:**

#### Google Cloud Platform
```powershell
# 1. Go to Google Cloud Console
# 2. IAM & Admin → Service Accounts
# 3. Find: datatrack-vision-service@aiagent-465805.iam.gserviceaccount.com
# 4. Delete exposed key (ID: c5c87e48...)
# 5. Create new key → Download JSON
# 6. Save to server/config/google-cloud-credentials.json (gitignored)
```

#### AWS
- Go to AWS IAM Console
- Rotate Access Key ID and Secret Access Key
- Update `.env` file

#### Supabase
- Go to Supabase Dashboard
- Project Settings → API
- Rotate Service Role Key (if exposed)
- Update `.env` file

#### JWT Secret
- Generate new random string (min 32 chars)
```powershell
# PowerShell
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

### 2. Add Pre-commit Hook
Create `.git/hooks/pre-commit`:
```bash
#!/bin/sh
# Check for potential secrets
if git diff --cached --name-only | grep -E '\.env$|credentials\.json$|\.pem$|\.key$'; then
    echo "⚠️  WARNING: You're trying to commit sensitive files!"
    echo "Files detected:"
    git diff --cached --name-only | grep -E '\.env$|credentials\.json$|\.pem$|\.key$'
    echo ""
    echo "Please remove these files from staging:"
    echo "  git reset HEAD <file>"
    exit 1
fi

# Check for hardcoded secrets in code
if git diff --cached | grep -iE 'api_key|secret_key|password.*=.*["\x27](?!.*example|.*placeholder)'; then
    echo "⚠️  WARNING: Possible hardcoded secrets detected!"
    echo "Please review your changes."
    exit 1
fi
```

### 3. Update CI/CD
Add security scanning to GitHub Actions:
```yaml
# .github/workflows/security-scan.yml
name: Security Scan
on: [push, pull_request]
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Detect Secrets
        uses: trufflesecurity/trufflehog@main
        with:
          path: ./
```

### 4. Team Communication
Send to team:
```markdown
🚨 IMPORTANT: Codebase Security Update

We've cleaned up the codebase and fixed critical security issues.

ACTION REQUIRED:
1. Pull latest changes: git pull origin cleanup/codebase-restructure
2. Copy environment templates: cp server/.env.example server/.env
3. Request credentials from team lead (via secure channel)
4. Never commit .env files or credentials

New structure:
- All docs now in /docs folder
- .env.example files show required variables
- Google Cloud credentials go in server/config/ (gitignored)

Questions? Check docs/QUICK_START.md
```

---

## ✅ VALIDATION CHECKLIST

Before merging cleanup branch:
- [ ] No `.env` files in git history
- [ ] No `credentials.json` files tracked
- [ ] All imports still work (build succeeds)
- [ ] Tests pass
- [ ] README.md links updated
- [ ] `.env.example` files complete
- [ ] Git status clean (no unintended files)
- [ ] Pre-commit hook installed (optional but recommended)
- [ ] Team notified of changes
- [ ] Production credentials rotated

---

## 🎯 EXPECTED OUTCOMES

### Security
- ✅ No credentials in version control
- ✅ Comprehensive `.gitignore`
- ✅ Clear credential management process
- ✅ Pre-commit hooks prevent accidents

### Organization
- ✅ Clean root directory (6-8 files only)
- ✅ All docs in `/docs` with logical structure
- ✅ Clear separation of concerns
- ✅ Easy to navigate and maintain

### Developer Experience
- ✅ Clear setup process (`.env.example`)
- ✅ Organized documentation
- ✅ No confusion about file locations
- ✅ Professional, demo-ready structure

### Maintainability
- ✅ Easier to onboard new developers
- ✅ Reduced technical debt
- ✅ Clear patterns for future additions
- ✅ Better for GitHub presentation

---

## 📞 SUPPORT

If you encounter issues during cleanup:
1. Don't force push or delete branches
2. Keep backup branch: `backup/pre-cleanup`
3. Review this plan step-by-step
4. Test after each major change
5. Commit frequently with clear messages

**Emergency Rollback:**
```powershell
git checkout feature/frontend-backend-integration
git branch -D cleanup/codebase-restructure
git checkout -b cleanup/codebase-restructure backup/pre-cleanup
# Start over
```

---

**Status**: 📝 Plan Ready - Awaiting Execution
**Estimated Time**: 2-3 hours
**Risk Level**: Medium (with backup strategy in place)
**Impact**: High (Security + Organization + Maintainability)
