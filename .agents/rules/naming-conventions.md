---
description: File naming conventions for backend and frontend modules, services, schemas, types, and middleware.
---

# File Naming Conventions

Use dot-separated role suffixes (`<name>.<role>.ts`) across both `backend/` and `frontend/`:

- **Services:** `<feature>.service.ts` (e.g., `apps.service.ts`, `auth.service.ts`)
- **Validation Schemas:** `<feature>.schema.ts` (e.g., `apps.schema.ts`, `auth.schema.ts`)
- **Types:** `<feature>.types.ts` (e.g., `auth.types.ts`)
- **Backend Controllers & Routes:** `<feature>.controller.ts`, `<feature>.routes.ts`
- **Middleware & Servers:** `<name>.middleware.ts`, `<name>.server.ts`
- **Frontend React Components:** `PascalCase.tsx` (e.g., `LoginForm.tsx`, `AuthShell.tsx`, `ThemeToggle.tsx`)
- **Frontend Hooks:** `use<Name>.ts` (e.g., `useRedirectIfAuthenticated.ts`)
