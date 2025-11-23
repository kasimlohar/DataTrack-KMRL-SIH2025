# General Coding Standards for DataTrack

## File Naming
- Components: `PascalCase.tsx` (e.g., `DocumentUpload.tsx`)
- Utilities: `kebab-case.ts` (e.g., `format-date.ts`)
- API routes: `route.ts` (Next.js convention)
- Types: `kebab-case.types.ts` (e.g., `document.types.ts`)

## Variable Naming
- Components: `PascalCase` (e.g., `DocumentCard`)
- Functions: `camelCase` (e.g., `handleSubmit`, `fetchDocuments`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `MAX_FILE_SIZE`, `API_ENDPOINTS`)
- Boolean variables: `isLoading`, `hasError`, `canEdit`
- Event handlers: `handleX` (e.g., `handleClick`, `handleSubmit`)
- Async functions: `fetchX`, `createX`, `updateX` (verb prefix)

## TypeScript Rules
1. **Never use `any`** unless interfacing with untyped libraries
2. **Always define interfaces** for props, API responses, database models
3. **Use type inference** where obvious: `const items = []` (inferred as `any[]` - add type!)
4. **Prefer `interface` over `type`** for object shapes
5. **Use `enum` for fixed sets** of values

### Good Examples
```typescript
// ✅ Explicit types
interface User {
  id: string;
  email: string;
  role: UserRole;
}

enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF'
}

const fetchUser = async (id: string): Promise => {
  // ...
};

// ✅ Generic types
interface ApiResponse {
  success: boolean;
  data: T;
  error?: string;
}

// ✅ Union types for variants
type ButtonVariant = 'primary' | 'secondary' | 'danger';
```

### Bad Examples
```typescript
// ❌ Using any
const data: any = await fetch('/api/users');

// ❌ Missing return type
const fetchUser = async (id: string) => {
  // ...
};

// ❌ Unclear naming
const d = await getData();
const x = document.getElementById('input');
```

## Import Organization
Order imports in this sequence:
1. React/Next.js
2. Third-party libraries
3. Internal components
4. Internal utilities
5. Types
6. Styles
```typescript
// ✅ Correct order
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import type { Document } from '@/types/document.types';
import './styles.css';
```

## Function Structure
```typescript
// ✅ Standard function structure
export async function functionName(
  param1: Type1,
  param2: Type2
): Promise {
  // 1. Input validation
  if (!param1) throw new Error('param1 is required');

  // 2. Variable declarations
  const variable = initialValue;

  // 3. Try-catch for error handling
  try {
    // 4. Main logic
    const result = await operation();

    // 5. Return
    return result;
  } catch (error) {
    // 6. Error handling
    console.error('Function failed:', error);
    throw error;
  }
}
```

## Comment Guidelines
- **DO**: Explain *why*, not *what*
- **DO**: Document complex algorithms
- **DO**: Add TODO comments for future work
- **DON'T**: Comment obvious code
- **DON'T**: Leave commented-out code
```typescript
// ✅ Good comments
// Calculate priority based on urgency keywords and deadline proximity
// Score ranges from 1-10, where 10 is most critical
const calculatePriority = (document: Document): number => {
  // TODO: Consider document type weight (safety = higher priority)
  // ...
};

// ❌ Bad comments
// This function gets documents
const getDocuments = () => {
  // Set loading to true
  setLoading(true);
  // ...
};
```

## Error Handling Pattern
```typescript
// ✅ Comprehensive error handling
try {
  setLoading(true);

  const response = await fetch('/api/documents');

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Request failed');
  }

  const data = await response.json();

  // Success handling
  toast.success('Documents loaded successfully');
  setDocuments(data);

} catch (error) {
  // Typed error handling
  const message = error instanceof Error
    ? error.message
    : 'An unexpected error occurred';

  console.error('Failed to load documents:', error);
  toast.error(message);

} finally {
  setLoading(false);
}
```

## Async/Await Best Practices
```typescript
// ✅ Parallel execution
const [documents, users, analytics] = await Promise.all([
  fetchDocuments(),
  fetchUsers(),
  fetchAnalytics()
]);

// ✅ Sequential when needed
const document = await createDocument(data);
const processed = await processDocument(document.id);
const notification = await sendNotification(processed);

// ❌ Unnecessary sequential
const documents = await fetchDocuments();
const users = await fetchUsers(); // Could run in parallel!
```

## Code Formatting
- **Max line length**: 100 characters (configured in Prettier)
- **Indentation**: 2 spaces
- **Semicolons**: Required
- **Quotes**: Single quotes for strings
- **Trailing commas**: Always

## Security Checklist
- [ ] Validate all user inputs
- [ ] Sanitize data before database queries
- [ ] Use environment variables for secrets
- [ ] Never log sensitive information
- [ ] Implement CSRF protection
- [ ] Use HTTPS for all API calls
- [ ] Implement rate limiting
- [ ] Add authentication checks to API routes

## Performance Checklist
- [ ] Implement pagination for large lists
- [ ] Use React.memo for expensive components
- [ ] Debounce search inputs
- [ ] Lazy load heavy components
- [ ] Optimize images (Next.js Image component)
- [ ] Use Suspense boundaries
- [ ] Implement caching where appropriate

## Accessibility Checklist
- [ ] All interactive elements keyboard accessible
- [ ] Proper ARIA labels
- [ ] Semantic HTML
- [ ] Color contrast meets

## Accessibility Checklist (continued)
- [ ] Color contrast meets WCAG AA standards
- [ ] Focus indicators visible
- [ ] Alt text for images
- [ ] Form labels properly associated
- [ ] Error messages announced to screen readers

## Git Commit Convention
Use conventional commits format:
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Build process, dependencies

**Examples:**
```bash
feat(upload): add drag-and-drop document upload
fix(auth): resolve token refresh loop
docs(readme): update setup instructions
refactor(api): extract document processing logic
```

## File Size Limits
- Components: Max 300 lines (split if larger)
- Functions: Max 50 lines (extract helpers)
- API routes: Max 200 lines (use services)

## When to Extract Code
- Logic used in 2+ places → Extract to utility function
- Component over 300 lines → Split into smaller components
- API route doing multiple things → Extract to service layer
- Repeated UI patterns → Create reusable component
