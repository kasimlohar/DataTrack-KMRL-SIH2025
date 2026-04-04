# Code Changes Required - After Database Rebuild

## Overview
After running `rebuild.sql`, you must update backend and frontend code to align with the database changes. All instances of role `"officer"` must be changed to `"executive"`.

---

## 🔍 Step 1: Search for "officer" in Codebase

Run these commands in project root:

### Backend Search
```bash
cd backend
grep -r "officer" --include="*.py" src/
```

### Frontend Search
```bash
cd frontend
grep -r "officer" --include="*.ts" --include="*.tsx" .
```

---

## 📝 Step 2: Backend Code Changes

### Files to Update (Based on Grep Results)

#### 1. `backend/src/config/prompts.py`
**Search for:** Role definitions in prompts
**Change:** Any reference to "officer" role → "executive"

**Example:**
```python
# Before
ROLES = ["admin", "manager", "officer", "staff", "viewer"]

# After
ROLES = ["admin", "manager", "executive", "staff", "viewer"]
```

#### 2. `backend/src/routers/notifications.py`
**Search for:** Role-based notification routing
**Change:** Update role checks

**Example:**
```python
# Before
if user_role == "officer":
    # Officer-specific logic

# After
if user_role == "executive":
    # Executive-specific logic
```

#### 3. `backend/src/services/document_service.py`
**Search for:** Auto-assignment logic
**Change:** Update role checks in assignment logic

**Example:**
```python
# Before
query = """
  SELECT id FROM users 
  WHERE role = 'officer' AND department = %s
"""

# After
query = """
  SELECT id FROM users 
  WHERE role = 'executive' AND department = %s
"""
```

#### 4. `backend/src/services/document_processor.py`
**Search for:** Workflow routing rules
**Change:** Update routing logic

**Example:**
```python
# Before
PRIORITY_ROLES = {
    'high': ['admin', 'officer'],
    'medium': ['manager'],
    'low': ['staff']
}

# After
PRIORITY_ROLES = {
    'high': ['admin', 'executive'],
    'medium': ['manager'],
    'low': ['staff']
}
```

#### 5. `backend/src/services/scorer.py`
**Search for:** Priority scoring based on user role
**Change:** Update role references

**Example:**
```python
# Before
if assigned_user.role == "officer":
    priority_multiplier = 1.2

# After
if assigned_user.role == "executive":
    priority_multiplier = 1.2
```

#### 6. `backend/src/schemas/documents.py`
**Search for:** Pydantic schema definitions
**Change:** Update role enum/literal types

**Example:**
```python
# Before
from typing import Literal

UserRole = Literal["admin", "manager", "officer", "staff", "viewer"]

# After
UserRole = Literal["admin", "manager", "executive", "staff", "viewer"]
```

#### 7. `backend/src/schemas/responses.py`
**Search for:** Response model role fields
**Change:** Update role type definitions

---

## 🎨 Step 3: Frontend Code Changes

### Files to Update

#### 1. `frontend/lib/rbac.ts` or `frontend/types/user.ts`
**Search for:** Role type definitions
**Change:** Update TypeScript types

**Example:**
```typescript
// Before
export type UserRole = 'admin' | 'manager' | 'officer' | 'staff' | 'viewer';

// After
export type UserRole = 'admin' | 'manager' | 'executive' | 'staff' | 'viewer';
```

#### 2. `frontend/contexts/auth-context.tsx`
**Search for:** Role extraction logic
**Change:** Update role parsing

**Example:**
```typescript
// Before
const extractRole = (user: User | null): UserRole | null => {
  // ... existing logic
  // No change needed if using database values directly
}
```

#### 3. `frontend/components/layout/Sidebar.tsx` or Navigation
**Search for:** Role-based navigation items
**Change:** Update menu item visibility rules

**Example:**
```typescript
// Before
const isOfficer = user?.role === 'officer';

// After
const isExecutive = user?.role === 'executive';
```

#### 4. `frontend/app/(dashboard)/users/page.tsx` (User Management)
**Search for:** Role dropdown options
**Change:** Update role selector

**Example:**
```tsx
{/* Before */}
<Select>
  <SelectItem value="officer">Officer</SelectItem>
</Select>

{/* After */}
<Select>
  <SelectItem value="executive">Executive</SelectItem>
</Select>
```

#### 5. `frontend/components/auth/auth-guard.tsx`
**Search for:** Role-based route protection
**Change:** Update allowed roles arrays

**Example:**
```typescript
// Before
const EXECUTIVE_ROLES = ['admin', 'officer'];

// After
const EXECUTIVE_ROLES = ['admin', 'executive'];
```

---

## ✅ Step 4: Verification Checklist

After making code changes, verify:

### Backend Verification
```bash
cd backend

# 1. Check no "officer" remains in code
grep -r "\"officer\"" --include="*.py" src/
grep -r "'officer'" --include="*.py" src/

# Expected: No results (or only in comments)

# 2. Run Python linter
black src/
isort src/

# 3. Run backend tests
pytest tests/test_supabase_connection.py
```

### Frontend Verification
```bash
cd frontend

# 1. Check no "officer" remains in code
grep -r "\"officer\"" --include="*.ts" --include="*.tsx" .
grep -r "'officer'" --include="*.ts" --include="*.tsx" .

# Expected: No results (or only in comments)

# 2. Run TypeScript type check
npm run type-check

# Expected: No type errors

# 3. Build frontend
npm run build

# Expected: Build succeeds
```

---

## 🧪 Step 5: Integration Testing

### Test 1: User Login with Executive Role
1. Start backend: `cd backend && uvicorn src.main:app --reload`
2. Start frontend: `cd frontend && npm run dev`
3. Login as: `safety@kmrl.gov.in` (password: `Demo@123`)
4. **Expected:** Dashboard loads, role displays as "Executive" (not "Officer")

### Test 2: Document Upload with Category
1. Navigate to Upload page
2. Upload a document
3. Select category: "Safety"
4. **Expected:** Upload succeeds (category constraint passes)

### Test 3: Document Upload with Invalid Category
1. Use API directly or developer tools
2. Try to set `category: "InvalidCategory"`
3. **Expected:** Backend returns 400 error or constraint violation

### Test 4: Department Assignment
1. Upload document as user in ENGINEERING department
2. **Expected:** Document department auto-populated from user's department

### Test 5: Role-Based Dashboard Access
1. Login as executive user
2. **Expected:** Can see assigned documents, department analytics
3. Login as staff user
4. **Expected:** Limited view (only own documents)

---

## 🚨 Common Pitfalls

### Pitfall 1: Hardcoded Strings
**Problem:** Direct string comparisons `if role == "officer"`
**Solution:** Use constants or enums

**Example Fix:**
```python
# constants.py
ROLE_EXECUTIVE = "executive"
ROLE_ADMIN = "admin"
# ... etc

# In code:
if user.role == ROLE_EXECUTIVE:
    # ...
```

### Pitfall 2: Case Sensitivity
**Problem:** Database has "executive", code checks "Executive"
**Solution:** Always use lowercase in database, uppercase in UI

**Example:**
```typescript
// Store lowercase in database
const role = "executive";

// Display capitalized in UI
<span>{role.charAt(0).toUpperCase() + role.slice(1)}</span>
// Displays: "Executive"
```

### Pitfall 3: Migration Scripts
**Problem:** Old migration scripts still reference "officer"
**Solution:** These are historical - don't change old migrations, use new rebuild.sql

### Pitfall 4: Cached JWT Tokens
**Problem:** Old tokens have `role: "officer"` in claims
**Solution:** Users must re-login after database rebuild

**Force re-login:**
```typescript
// In frontend auth context
const forceReLogin = async () => {
  await supabase.auth.signOut();
  router.push('/login');
};
```

---

## 📊 Category Validation Testing

After code updates, test category constraint:

### Valid Categories (Should Work)
```typescript
const VALID_CATEGORIES = [
  'Engineering',
  'Maintenance',
  'Safety',
  'Financial',
  'Regulatory',
  'HR',
  'Legal',
  'Operational'
];
```

### Test Script
```typescript
// In frontend upload component
const testCategoryValidation = async () => {
  const validCategory = 'Safety';
  const invalidCategory = 'RandomCategory';
  
  // Test 1: Valid category
  const result1 = await uploadDocument({
    file,
    category: validCategory
  });
  console.assert(result1.success, 'Valid category should succeed');
  
  // Test 2: Invalid category (should fail)
  try {
    const result2 = await uploadDocument({
      file,
      category: invalidCategory
    });
    console.error('Invalid category should have failed!');
  } catch (error) {
    console.log('✅ Invalid category correctly rejected');
  }
};
```

---

## 🎯 Summary Checklist

- [ ] Searched backend code for "officer" references
- [ ] Updated all Python files with role checks
- [ ] Searched frontend code for "officer" references
- [ ] Updated all TypeScript/TSX files with role types
- [ ] Updated role dropdown options in UI
- [ ] Verified no type errors in TypeScript
- [ ] Tested login with executive user
- [ ] Tested document upload with valid category
- [ ] Tested document upload with invalid category (should fail)
- [ ] Tested role-based access control
- [ ] Cleared browser cache / forced re-login
- [ ] Ran backend tests
- [ ] Built frontend successfully

---

## 🆘 Need Help?

If errors persist after code changes:

1. **Check Browser Console:** Look for API errors
2. **Check Backend Logs:** Look for constraint violations
3. **Check Supabase Logs:** Database errors appear here
4. **Clear All Caches:** Browser cache, JWT tokens, localStorage
5. **Force Re-login:** All users must re-authenticate

**Still stuck?** Review conflicts-fixed.md for detailed conflict resolution.
