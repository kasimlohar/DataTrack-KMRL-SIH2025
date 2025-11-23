# GitHub Copilot Usage Guide for DataTrack

## How to Reference These Rules

### In Chat
When asking Copilot for help, reference the relevant rule file:

```
@workspace Based on the rules in ai-rules/02-nextjs-patterns.md,
help me create a server component that fetches documents from Supabase.
```

### In Code Comments
Add comments that trigger Copilot to follow patterns:

```typescript
// Following ai-rules/03-supabase-conventions.md
// Create a document with RLS policy check
```

### Using Workspace Context
Copilot Chat has access to all files in your workspace. Use `@workspace` to query:

```
@workspace Find all files related to document processing and show me
the classification logic
```

## Effective Prompt Templates

### 1. Implementing a New Feature

```
@workspace I need to implement [feature name] for DataTrack.

Context:
- Location: [file path or component name]
- Purpose: [what the feature does]
- Tech stack: [Next.js/React/Supabase/etc.]

Requirements:
- Follow patterns in ai-rules/[relevant-file].md
- Include error handling
- Add loading states
- TypeScript types
- Mobile responsive

Show me:
1. Component/function code
2. Any required API endpoints
3. Database schema changes (if needed)
4. Integration steps
```

**Example:**
```
@workspace I need to implement document upload with drag-and-drop for DataTrack.

Context:
- Location: components/documents/DocumentUploader.tsx
- Purpose: Allow users to upload PDF/images via drag-drop or file picker
- Tech stack: Next.js, React, Supabase Storage

Requirements:
- Follow patterns in ai-rules/05-react-component-patterns.md
- Include error handling
- Add loading states
- TypeScript types
- Mobile responsive

Show me:
1. React component with drag-drop
2. File validation logic
3. Upload API endpoint
4. Integration with Supabase Storage
```

### 2. Debugging an Error

```
@workspace I'm getting this error in [file name]:

[Paste error message]

Here's my code:
[Paste relevant code]

Based on ai-rules/09-common-pitfalls.md, help me:
1. Identify the root cause
2. Provide a fix
3. Suggest preventive measures
```

### 3. Refactoring Code

```
@workspace Review and improve this code following DataTrack standards:

[Paste code]

Check for:
- Compliance with ai-rules/01-general-coding-standards.md
- Performance issues from ai-rules/09-common-pitfalls.md
- Missing error handling
- TypeScript improvements
- Better naming/organization

Provide refactored code with explanations.
```

### 4. Creating API Endpoints

```
@workspace Create a [method] API endpoint for [resource] following ai-rules/04-api-patterns.md.

Requirements:
- Endpoint: [path]
- Purpose: [description]
- Request body: [schema]
- Response: [schema]
- Authentication: [required/optional]
- Rate limiting: [yes/no]

Include:
- Validation with Zod
- Error handling
- Standard response format
- TypeScript types
```

### 5. Database Operations

```
@workspace Help me create a Supabase query following ai-rules/03-supabase-conventions.md.

Task: [description]
Table: [table name]
Filters: [filters needed]
Joins: [related tables]
User access: [department/role restrictions]

Include:
- RLS considerations
- Error handling
- TypeScript types
- Pagination (if needed)
```

### 6. Adding Bilingual Support

```
@workspace I need to add Malayalam support to [component/feature] following ai-rules/08-bilingual-support.md.

Current implementation:
[Paste code]

Requirements:
- Support English and Malayalam text
- Proper font rendering
- Language detection
- [Any specific requirements]

Show me updated code.
```

### 7. Making Feature Demo-Ready

```
@workspace Help me polish this feature for demo based on ai-rules/10-demo-readiness.md:

[Describe feature or paste code]

Add:
- Loading skeletons
- Error boundaries
- Empty states
- Success/error toast notifications
- Smooth animations
- Mobile responsive tweaks

Priority: Demo in [X] hours!
```

## Copilot Inline Suggestions

### Trigger Smart Completions

```typescript
// Write descriptive comments to guide Copilot:

// Create a function that uploads a document to Supabase Storage,
// validates file size and type, and returns the public URL
async function uploadDocument
// Copilot will suggest the full implementation

// Generate a priority score from 1-10 based on document content,
// urgency keywords, deadlines, and category
function calculatePriority
// Copilot suggests the logic

// Following ai-rules/03-supabase-conventions.md:
// Fetch documents with RLS, pagination, and filters
const { data, error } =
// Copilot completes the Supabase query
```

### Function Names That Trigger Good Suggestions

```typescript
// ✅ Good: Descriptive function names
async function uploadDocumentToSupabase() // Copilot knows what to do

// ✅ Good: With type hints
async function classifyDocument(text: string): Promise<Classification>

// ✅ Good: Following conventions
export async function POST(request: NextRequest)

// ❌ Bad: Vague names
async function doStuff() // Copilot guesses
```

## Common Workflows with Copilot

### Creating a New Component

1. **Create file**: `components/documents/DocumentCard.tsx`

2. **Start with comment**:
```typescript
// Following ai-rules/05-react-component-patterns.md
// Create a DocumentCard component that displays:
// - Document title
// - Category badge
// - Priority indicator
// - Timestamp
// - Click to view details
// Props: document: Document, onClick?: (id: string) => void
```

3. **Add import hints**:
```typescript
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Document } from '@/types/database.types';
```

4. **Let Copilot generate**: Press Tab to accept suggestions

5. **Review and adjust**: Check against rules, add error handling

### Creating API Route

1. **Create file**: `app/api/documents/route.ts`

2. **Start with structure**:
```typescript
// Following ai-rules/04-api-patterns.md
import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/response';
import { validateAuth } from '@/lib/auth/validate';
import { supabase } from '@/lib/supabase/client';

export async function GET(request: NextRequest) {
  // Copilot fills in authentication, validation, query logic
}
```

3. **Add validation**:
```typescript
// Validate query parameters with Zod
const querySchema =
// Copilot suggests schema
```

### Adding Database Query

1. **Import types**:
```typescript
import { Database } from '@/types/database.types';
type Document = Database['public']['Tables']['document']['Row'];
```

2. **Start query**:
```typescript
// Following ai-rules/03-supabase-conventions.md
// Fetch documents for user's department with pagination
const { data, error } = await supabase
  .from('document')
  // Copilot completes: .select(), .eq(), .range(), etc.
```

## Advanced Copilot Features

### Multi-File Edits

```
@workspace I need to update the document upload flow across multiple files:

1. Add file size validation in DocumentUploader component
2. Update API endpoint to check file type
3. Add error handling in both places

Show me the changes needed for each file.
```

### Generate Tests

```
@workspace Generate tests for this component following our testing patterns:

[Paste component code]

Include tests for:
- Rendering
- User interactions
- Error states
- Loading states
```

### Documentation

```
@workspace Add JSDoc comments to these functions following our standards:

[Paste code]

Include:
- Purpose description
- Parameter descriptions
- Return value
- Example usage
```

## Copilot Settings for DataTrack

### VS Code settings.json
```json
{
  "github.copilot.enable": {
    "*": true,
    "markdown": true,
    "typescript": true,
    "typescriptreact": true
  },
  "github.copilot.advanced": {
    "debug.showScores": true,
    "debug.overrideEngine": "gpt-4"
  },
  "editor.inlineSuggest.enabled": true,
  "editor.suggestSelection": "first"
}
```

### Enable Copilot Chat
- Install "GitHub Copilot Chat" extension
- Sign in with GitHub account
- Use Cmd+I (Mac) or Ctrl+I (Windows) to open inline chat

## When Copilot Suggests Wrong Code

### Review Checklist
- [ ] Follows TypeScript best practices
- [ ] Uses our approved tech stack
- [ ] Includes error handling
- [ ] Has loading states (for async operations)
- [ ] Follows naming conventions
- [ ] Matches patterns in ai-rules/

### Correct Copilot
```
@workspace That's not following our patterns. Instead of [bad pattern],
we should [good pattern] as shown in ai-rules/[file].md.

Please regenerate following our standards.
```

## Pro Tips

### 1. Context is King
Always provide context in comments before code:
```typescript
// Context: KMRL document classification system
// Following: ai-rules/07-kmrl-domain-knowledge.md
// Task: Classify Malayalam safety documents
function classifyDocument(text: string) {
  // Now Copilot has context
}
```

### 2. Use Descriptive Commits
```bash
# Good commit messages help Copilot understand project
git commit -m "feat(documents): Add Malayalam OCR support using Google Vision"
```

### 3. Iterate with Copilot
Don't accept first suggestion - refine:
```
@workspace That's close, but add:
- Error boundary
- Loading skeleton
- Empty state
- TypeScript strict mode
```

### 4. Learn from Copilot
When Copilot suggests something you don't understand:
```
@workspace Explain this code you suggested, particularly [specific part]
```

### 5. Use Copilot for Boilerplate
Let Copilot generate repetitive code:
```
@workspace Generate CRUD operations for [resource] following our API patterns
```

## Team Collaboration with Copilot

### Consistent Prompts
Create a shared prompt library in `docs/prompts.md`:

```markdown
## Document Upload Component
@workspace Create document uploader following ai-rules/05-react-component-patterns.md
[Standard requirements]

## API Endpoint
@workspace Create [METHOD] endpoint for [resource] following ai-rules/04-api-patterns.md
[Standard requirements]
```

### Code Review with Copilot
Before committing:
```
@workspace Review my changes for:
- Compliance with DataTrack standards
- Potential bugs
- Performance issues
- Security concerns
```

## Troubleshooting

### Copilot Not Suggesting Code
1. Check internet connection
2. Verify GitHub Copilot subscription
3. Reload VS Code window
4. Check file type is supported

### Suggestions Not Relevant
1. Add more context in comments
2. Reference specific rule files
3. Use `@workspace` for project context
4. Be more specific in prompts

### Too Many Suggestions
```json
// Adjust in settings.json
{
  "editor.inlineSuggest.enabled": true,
  "github.copilot.inlineSuggest.count": 3
}
```

---

**Remember:**
- Copilot is a tool, not a replacement for understanding
- Always review suggestions against our rules
- Use descriptive comments and names
- Reference rule files explicitly
- Iterate and refine suggestions
- Learn from Copilot's suggestions
- Keep project context updated

**Happy Coding! 🚀**
