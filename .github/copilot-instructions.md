### **Project: DataTrack – AI-Powered Document Intelligence System**

### **Purpose: Master instruction set for Copilot during full project development**

---

# **1. Project Overview**

DataTrack is an **AI-powered, secure, multi-department document processing system**.
The system includes:

* **Frontend:** Next.js + TypeScript
* **Backend API:** FastAPI (Python) or Node (depending on code you see)
* **AI Services:** Python (LLMs, OCR, classification, extraction, embeddings)
* **Database:** Supabase (PostgreSQL + Auth + RLS)
* **Storage:** Supabase Storage / S3
* **Search:** Vector DB (Pinecone or pgvector)
* **Auth:** Supabase Auth (JWT-based session)
* **Real-time:** SSE for notifications

Copilot must ensure its suggestions align with the above architecture.

---

# **2. High-Level Goals**

Copilot must help implement and maintain:

* A **consistent, secure authentication system**
* Stable **frontend UI and UX** (Auth, Dashboard, Upload, Document View, Notifications)
* Clean backend **REST API** aligned with `API.md`
* Reliable AI pipelines: OCR → Text → Classification → Extraction → Embeddings → Search
* Document ingestion + version tracking
* Notifications + routing logic
* Department-based access control & RLS rules
* Clean coding standards with minimal risk

---

# **3. Security Rules (MANDATORY)**

Copilot MUST follow these security constraints:

### **NEVER DO:**

❌ Never suggest placing **SUPABASE_SERVICE_ROLE_KEY** or any private API key in the frontend
❌ Never generate code that logs tokens, service role keys, or passwords
❌ Never bypass authentication or RLS
❌ Never introduce fallback user IDs
❌ Never expose internal backend endpoints to the public

### **ALWAYS DO:**

✔ Validate Supabase JWTs **server-side**
✔ Keep all secrets server-side (`.env`, serverless variables)
✔ Use secure headers (Bearer tokens)
✔ Return only safe user fields (`id`, `email`, `role`, `name`)
✔ Ensure strong error handling (401, 403, 422)

---

# **4. Directory Structure Expectations**

Copilot should understand and respect:

```
frontend/
  app/(auth)/
  app/(dashboard)/
  components/
  contexts/
  lib/
    supabase.ts
    auth.ts
    api-client.ts
    api-service.ts
  hooks/
  stores/

backend/
  app/
    api/
    models/
    services/
    routes/
    auth/
    core/
    utils/

ai-service/
  app/
    pipelines/
    extractors/
    classifiers/
    embeddings/

docs/
  API.md
  ARCHITECTURE.md
  PRD.md
```

Copilot must follow existing conventions when adding or modifying code.

---

# **5. Coding Standards (MANDATORY)**

### **Frontend**

* Use React Server Components only where appropriate
* Prefer Zustand or Context API for state
* Follow Next.js 14 routing conventions
* TypeScript strict mode
* Use API wrappers (`api-client.ts`, `api-service.ts`)
* Use async/await everywhere
* Never call backend directly without attaching the Bearer token

### **Backend**

* Clear separation:

  * `routes/` → API endpoints
  * `services/` → business logic
  * `models/` → DB schemas
  * `core/` → config, auth, exceptions handler
* Always return unified response structure:

  ```
  { success: boolean, data?: any, error?: string }
  ```
* Implement Pydantic models (FastAPI)
* Secure JWT validation with Supabase JWKS

### **AI Service**

* Each pipeline must be modular and testable
* Use dependency injection / factory patterns
* Cache results for repeated documents
* Clean logging (no PII)

---

# **6. Authentication Rules**

Copilot must enforce:

### **Frontend**

* Login & SignUp → `supabase.auth.signInWithPassword() / signUp()`
* Store session safely (Supabase client handles it)
* On each API call:

  ```ts
  const token = await AuthService.getToken();
  headers.set("Authorization", `Bearer ${token}`);
  ```

### **Backend**

* Validate token using:

  * Supabase JWKS
  * OR Supabase Admin `getUser(jwt=token)`
* Expose at minimum:

  * `GET /auth/me`
  * `POST /auth/login` (optional)
  * `POST /auth/signup` (optional wrapper)

### **NEVER** trust user-provided IDs; always derive from the validated JWT.

---

# **7. Document Processing Pipeline Rules**

Copilot must maintain:

1. **Upload → store → create DB record**
2. **Run OCR**
3. **Extract text blocks**
4. **Classify document type**
5. **Extract entities & fields**
6. **Generate embeddings**
7. **Index vector embeddings**
8. **Notify user + return result**

Ensure pipeline supports **async jobs** and **retry logic**.

---

# **8. API Development Rules**

When adding or updating APIs:

* Align with `docs/API.md`
* Keep naming conventions consistent:

  * `/documents/:id/process`
  * `/documents/:id/ocr`
  * `/search`
  * `/notifications`
* Always validate:

  * File types
  * Auth
  * User’s department permissions
* Use `HTTPException(status_code=X, detail="...")`

---

# **9. Error Handling Protocol**

Copilot must follow this:

### Frontend

```
toast.error(error?.message ?? "Something went wrong")
```

### Backend

```
return {"success": False, "error": "USER_NOT_AUTHENTICATED"}
```

### AI Service

* Never break the pipeline
* Log errors but return structured fallback results

---

# **10. Commit & PR Guidance**

Copilot MUST:

* Generate clean, atomic commits

* Follow this pattern:

  * `feat(auth): add signup page`
  * `fix(api): validate Supabase JWT`
  * `refactor(ai): modularize OCR extractor`
  * `docs: update API.md`

* Add comments to PRs explaining:

  * Why the change was made
  * Which files were modified
  * Testing steps

---

# **11. Tasks Copilot Should Assist With**

Copilot should help with (but not limited to):

### Authentication

* Fixing token flow
* Adding signup/login/logout pages
* Writing secure session management

### Backend

* Adding new endpoints
* Improving error responses
* Connecting DB models → services → API routes

### AI Service

* Improving extraction logic
* Adding new classifiers
* Debugging OCR pipeline

### Frontend

* Form validation
* SSR-friendly components
* Hooks (`useAuth`, `useSSE`)
* Upload flows & presigned URL logic

### Database

* Writing migrations
* Updating Supabase RLS policies
* Adding helper RPC functions

---

# **12. How Copilot Should Behave**

### DEFAULT MODE:

* Prefer minimal changes
* Keep architecture stable
* Follow DRY and SOLID principles
* Propose improvements when design issues found
* Automatically align code with DataTrack conventions
* Maintain strict security
* Prioritize production-readiness

### WHEN UNSURE:

* Prefer backend-driven logic
* Ask to confirm before making breaking changes
* Suggest tests and validation steps

---

# **13. Forbidden Behaviors for Copilot**

❌ Adding secrets in code
❌ Writing insecure JWT validation
❌ Suggesting low-quality hacks
❌ Creating circular dependencies
❌ Generating obsolete Next.js code
❌ Modifying build config without reason

---

# **14. Final Instruction**

**Copilot must act as a senior engineer on the DataTrack project, ensuring:**

* stability
* security
* clean code
* minimal regressions
* full consistency across frontend, backend, and AI services

All generated code must follow the DataTrack architecture & conventions above.
