# AI Prompt Templates

## Document Classification
"Analyze this document and classify it into one of these KMRL categories:
ENGINEERING, MAINTENANCE, SAFETY, FINANCIAL, REGULATORY, HR, LEGAL, OPERATIONAL.
Consider the content: {document_text}"

## Entity Extraction
"Extract key information from this {document_category} document:
- Dates and deadlines
- Monetary amounts
- Person names and roles
- Location/station names
- Action items
Document: {document_text}"

## Priority Scoring
"Rate the urgency of this document on a scale of 1-10 based on:
- Deadline proximity
- Safety implications
- Compliance requirements
- Business impact
Document: {document_text}"
```

---

## ⚙️ **Step 3: Configure Custom Instructions**

In your project settings, add **Custom Instructions**:
```
You are an AI assistant helping a team build DataTrack, a document automation 
system for Kochi Metro Rail Limited (KMRL) for the Smart India Hackathon 2025.

Context:
- Problem: KMRL receives thousands of documents daily causing information overload
- Solution: AI-powered system for document processing, classification, and routing
- Tech Stack: Next.js, Node.js, PostgreSQL, Google Gemini AI, Supabase
- Timeline: Hackathon format (48-72 hours)
- Team: 6 members working on different components

When helping:
1. Prioritize working, demo-ready code over perfect architecture
2. Use the exact tech stack specified in project documents
3. Keep code modular and well-commented for team collaboration
4. Focus on core features: document upload, OCR, classification, routing, dashboard
5. Suggest pragmatic shortcuts for hackathon timeline
6. Reference the uploaded architecture and component documents
7. Provide code that can be directly copy-pasted and works
8. Consider both English and Malayalam language support

Always:
- Check uploaded documents before suggesting alternatives
- Ask clarifying questions about priorities if multiple approaches exist
- Provide complete, runnable code snippets
- Include error handling and loading states
- Suggest next steps after completing a task
```

---

## 🎯 **Step 4: Create Project Artifacts Templates**

Ask Claude to create these starter artifacts (save them in your project):

### **Artifact 1: Project Task Tracker**
```
Create a markdown task tracker for our 6-member team with:
- Document ingestion (upload + OCR)
- AI classification engine
- Smart routing system
- Frontend dashboard
- Database setup
- API endpoints
Mark dependencies and assign priority levels
```

### **Artifact 2: Git Workflow**
```
Create a git workflow guide for our hackathon with:
- Branch naming conventions
- Commit message format
- Pull request process
- Integration testing steps
```

### **Artifact 3: Demo Script**
```
Create a 5-minute demo script showing:
1. Document upload (mixed English/Malayalam)
2. Real-time OCR and classification
3. Automatic routing to departments
4. Executive dashboard with metrics
5. Mobile-responsive view
```

---

## 🔗 **Step 5: Set Up Chat Organization**

Create separate chats within your project for different purposes:

1. **"Frontend Development"** - All UI/UX related queries
2. **"Backend & APIs"** - Server-side logic and endpoints
3. **"AI/ML Implementation"** - OCR, classification, NLP tasks
4. **"Database & Schema"** - Database design and queries
5. **"Integration & Debugging"** - System integration issues
6. **"Demo & Presentation"** - Pitch deck, demo script, Q&A prep

This keeps context organized and prevents confusion.

---

## 💡 **Step 6: Create Prompt Shortcuts**

Save these as **quick prompts** in your project:

**Quick Prompt 1: "Debug Mode"**
```
I'm getting an error in [component]. Here's the error message: [paste error].
Here's my code: [paste code]. Help me fix it quickly for the demo.
```

**Quick Prompt 2: "Code Review"**
```
Review this code for our KMRL document system. Check for:
- Bugs and edge cases
- Performance issues
- Missing error handling
- Security concerns
Code: [paste code]
```

**Quick Prompt 3: "Feature Implementation"**
```
Implement [feature name] for DataTrack using our tech stack 
(Next.js + Node.js + Supabase). Provide:
1. Frontend component
2. API endpoint
3. Database changes (if needed)
4. Integration steps
```

**Quick Prompt 4: "Demo Polish"**
```
This feature works but looks rough. Make it demo-ready:
- Improve UI/UX
- Add loading states
- Add error messages
- Make it visually impressive
Current code: [paste code]
```

---

## 📱 **Step 7: Enable Mobile Access**

1. Install **Claude mobile app** on your phones
2. Log in with the same account
3. Access your "DataTrack - SIH 2025" project on mobile
4. Now your entire team can query the project knowledge base on the go

---

## 👥 **Step 8: Team Collaboration Setup**

### **For Team Access:**

**Option A: Shared Account (Easiest for Hackathon)**
1. Create a team Gmail account (e.g., `datatrack.sih2025@gmail.com`)
2. Use this for Claude Pro subscription
3. Share credentials with all 6 team members
4. Everyone can access the same project with full context

**Option B: Individual Accounts with Shared Knowledge**
1. Each team member has their own Claude account
2. Share all project documents via Google Drive
3. Each person uploads to their own Claude project
4. Use shared GitHub repo for code coordination

**Recommended: Option A for hackathons** (better context continuity)

---

## 🚀 **Step 9: Daily Hackathon Workflow**

### **Morning Standup (in Claude chat)**
```
"Daily standup: What did we accomplish yesterday? 
What's everyone working on today? 
Any blockers? 
Review our task tracker and update priorities."
```

### **Before Coding Sessions**
```
"I'm about to implement [feature]. 
Check our architecture docs and suggest the best approach. 
Provide starter code."
```

### **During Integration**
```
"We're integrating [component A] with [component B]. 
Check for compatibility issues and provide integration code."
```

### **Before Demo**
```
"Demo in 2 hours. Help us prioritize:
1. Must-fix bugs
2. Quick polish opportunities
3. Backup plans if [feature] fails"
```

---

## 🎨 **Step 10: Create Design Assets Prompt**

Save this for quick UI generation:
```
Create a [component name] component for DataTrack with:
- Modern, professional design
- Dark mode support
- Responsive layout
- KMRL brand colors (use blue/teal theme)
- Loading states
- Error handling
- Smooth animations

Use: Next.js 14, TypeScript, Tailwind, Shadcn/UI
Make it demo-impressive!
```

---

## 📊 **Bonus: Analytics Queries Template**

Create a saved prompt for generating analytics:
```
Create a [metric name] analytics query for our dashboard:
Database: PostgreSQL
Tables: [list relevant tables]
Show: [what to display]
Time range: [period]
Provide: SQL query + Frontend component to display it
