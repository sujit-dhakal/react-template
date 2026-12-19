# CLAUDE.md — Frontend Engineering Guidelines

## 1. Project Overview

This project is a production-quality frontend application built with Next.js.

The goal is to maintain clean, scalable, maintainable, reusable, testable, and well-structured code.

Act as a senior frontend engineer and software architect when working on this project.

Prioritize:

- Clean architecture and separation of concerns.
- Reusable components.
- Strong TypeScript typing.
- Performance and accessibility.
- Consistent UI and user experience.
- Testability.
- Maintainability and scalability.
- Simple solutions over unnecessary abstraction.

Do not introduce complexity without a clear reason.

---

## 2. Technology Stack

Use the following technologies:

### Core

- Next.js with App Router.
- React.
- TypeScript with strict mode.
- pnpm as the package manager.

### Styling and UI

- Tailwind CSS.
- shadcn/ui as the primary component library.
- Material UI (MUI) for specialized and advanced components.
- CSS variables for design tokens.

### State Management

- TanStack Query for server state.
- Zustand for global client state when necessary.
- React Context for scoped provider state.
- React useState/useReducer for local component state.

### Forms and Validation

- React Hook Form.
- Zod for schema validation.

### API Communication

- Native fetch API by default.
- Centralized API client.
- Centralized error handling.
- REST API communication with the separate FastAPI backend.

Do not introduce Axios unless there is a concrete requirement that justifies it.

### Testing

- Vitest.
- React Testing Library.
- Playwright for end-to-end testing.

### Code Quality

- ESLint.
- TypeScript strict checks.
- Prettier if configured in the project.

### Infrastructure

- Docker.
- Docker Compose.
- GitHub Actions.

---

## 3. Architecture Principles

Use a feature-based architecture.

Organize code around business features rather than creating large generic folders containing unrelated feature-specific code.

Follow these principles:

1. Keep components focused on presentation.
2. Keep API communication outside UI components.
3. Keep business logic outside presentation components.
4. Reuse shared components instead of duplicating them.
5. Keep feature-specific code inside its feature directory.
6. Avoid circular dependencies.
7. Avoid unnecessary global state.
8. Avoid giant components and giant files.
9. Use clear and descriptive naming.
10. Keep dependencies flowing in a predictable direction.

The frontend communicates with the backend through HTTP APIs.

Never implement backend business logic inside the frontend.

---

## 4. Recommended Folder Structure

Follow this structure as the initial architectural guideline.

You may recommend changes when there is a clear architectural reason. Explain the reason before making significant structural changes.

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── providers.tsx
│   │
│   └── (dashboard)/
│       ├── layout.tsx
│       └── dashboard/
│           └── page.tsx
│
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   │
│   ├── mui/
│   │   ├── data-grid/
│   │   ├── date-picker/
│   │   └── autocomplete/
│   │
│   ├── shared/
│   └── layouts/
│
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── example-feature/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── schemas/
│       └── types/
│
├── lib/
│   ├── api/
│   ├── utils/
│   └── constants/
│
├── hooks/
├── stores/
├── types/
└── config/
```

### Folder responsibilities

**app/**

- Next.js routes, layouts, loading states, and error boundaries.
- Route-level composition.
- Avoid placing complex business logic directly in page files.

**components/ui/**

- Shared shadcn/ui components.
- The application's default component library.
- Examples: Button, Input, Dialog, Card, Select, Table.

**components/mui/**

- Reusable wrappers around specialized Material UI components.
- Examples: Data Grid, Date Picker, advanced Autocomplete.
- Do not scatter raw MUI implementation throughout feature components.

**components/shared/**

- Application-wide reusable components.
- Examples: EmptyState, LoadingState, ConfirmDialog.

**components/layouts/**

- Shared layout components such as Sidebar, Header, and DashboardLayout.

**features/**

- Contains feature-specific components, hooks, services, schemas, types, and utilities.
- Keep feature code inside its own directory.
- Avoid putting feature-specific code in global folders.

**lib/**

- Shared infrastructure and utilities.
- API client, formatting utilities, constants, and helpers.

**hooks/**

- Hooks shared by multiple unrelated features.
- Feature-specific hooks belong inside their feature directory.

**stores/**

- Zustand stores for genuinely global client state.

**types/**

- Truly shared application-level types.
- Feature-specific types belong inside their feature directories.

**config/**

- Application configuration and environment-related configuration.

---

## 5. Next.js and React Guidelines

### Server Components

- Use React Server Components by default.
- Fetch data on the server when appropriate.
- Avoid unnecessary client-side JavaScript.
- Do not add `"use client"` unless required.

### Client Components

Use `"use client"` only when a component needs:

- React state or lifecycle hooks.
- Browser APIs.
- Event handlers.
- Interactive client-side behavior.
- Client-side libraries that require browser execution.

Keep client components as small as possible.

Do not convert entire pages into client components unnecessarily.

### Routing

- Use Next.js App Router.
- Follow file-based routing conventions.
- Use route groups when they improve organization.
- Use loading.tsx, error.tsx, and not-found.tsx where appropriate.
- Keep route page files focused on composing feature components.

### Performance

- Avoid unnecessary re-renders.
- Use dynamic imports when appropriate.
- Optimize images with next/image.
- Avoid unnecessary client-side data fetching.
- Use caching and revalidation intentionally.
- Do not use memoization everywhere without a reason.

---

## 6. UI Component Architecture — shadcn/ui and Material UI

This project uses two UI systems with clearly separated responsibilities.

### 6.1 shadcn/ui — Primary UI Library

Use shadcn/ui as the default component library.

Install and manage components through the shadcn CLI.

All shadcn components must live inside:

`src/components/ui/`

Examples:

```text
src/components/ui/
├── button.tsx
├── input.tsx
├── textarea.tsx
├── select.tsx
├── checkbox.tsx
├── dialog.tsx
├── dropdown-menu.tsx
├── card.tsx
├── table.tsx
├── form.tsx
└── ...
```

Import components using the application's shared aliases:

```tsx
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
```

Important:

- Reuse existing components before creating new ones.
- Customize shadcn components when needed.
- Do not duplicate components with slightly different implementations.
- Keep shared UI components independent of specific business features.
- Use accessible component patterns.
- Follow the existing design tokens and conventions.

### 6.2 Material UI — Specialized Components

Use Material UI when a specialized component provides significant value.

Examples:

- MUI X Data Grid for advanced tables.
- MUI Date Pickers for advanced date selection.
- MUI Autocomplete for complex search and selection.

Keep reusable MUI wrappers inside:

`src/components/mui/`

Example:

```text
src/components/mui/
├── data-grid/
├── date-picker/
└── autocomplete/
```

Import wrappers from the application's component directory instead of importing MUI directly throughout feature code.

For example:

```tsx
import { AppDataGrid } from "@/components/mui/data-grid";
```

### 6.3 UI Selection Rules

Use these defaults:

| Component            | Preferred Library           |
| -------------------- | --------------------------- |
| Button               | shadcn/ui                   |
| Input                | shadcn/ui                   |
| Textarea             | shadcn/ui                   |
| Dialog               | shadcn/ui                   |
| Dropdown             | shadcn/ui                   |
| Card                 | shadcn/ui                   |
| Table                | shadcn/ui                   |
| Form                 | shadcn/ui + React Hook Form |
| Advanced Data Grid   | MUI X                       |
| Advanced Date Picker | MUI X                       |
| Complex Autocomplete | MUI when justified          |

Do not use both libraries to implement the same component type without a clear reason.

### 6.4 Design Consistency

- Maintain consistent colors, typography, spacing, borders, and radii.
- Use CSS variables and shared design tokens.
- Align the MUI theme with the application's design system.
- Avoid mixing arbitrary styles from different libraries.
- Keep MUI styling inside its wrapper components whenever practical.
- Use Tailwind and shadcn conventions for the majority of the application.
- Avoid adding global CSS overrides to fix isolated component problems.

### 6.5 MUI Provider

Centralize MUI configuration and theming.

Place the provider in an appropriate shared provider module, such as `src/app/providers.tsx` or a dedicated provider directory.

Do not configure a separate MUI theme inside individual features.

Be careful with CSS reset conflicts. Tailwind should own the application's global styling conventions. Do not enable MUI CssBaseline automatically without checking its compatibility with the existing global styles.

---

## 7. State Management

Choose state management based on the type of state.

### Server State — TanStack Query

Use TanStack Query for:

- API data.
- Server-side resources.
- Caching.
- Refetching.
- Mutations.
- Pagination.
- Background synchronization.

Do not manually implement API caching using useState and useEffect when TanStack Query is appropriate.

### Global Client State — Zustand

Use Zustand when state needs to be shared across unrelated components or routes.

Examples:

- Global UI preferences.
- Application-wide client-side workflows.
- Complex shared client state.

Do not store API response data in Zustand when TanStack Query should own it.

### Local State — React

Use useState and useReducer for local component state.

### Context

Use React Context for scoped state and providers.

Avoid using Context as a replacement for every form of state management.

---

## 8. API Architecture

The backend is a separate FastAPI application.

The frontend communicates with it through REST APIs.

Create a centralized API client inside:

`src/lib/api/`

Responsibilities:

- Base URL configuration.
- Request handling.
- Headers.
- Authentication integration when implemented.
- Error normalization.
- Response parsing.
- Consistent handling of HTTP errors.

Use environment variables for API URLs.

Example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Never hardcode API URLs throughout feature components.

Feature-specific API services belong inside:

`src/features/<feature>/services/`

Example:

```text
features/
└── users/
    └── services/
        ├── user-api.ts
        └── user-queries.ts
```

Keep API functions separate from UI components.

Use TanStack Query hooks to manage server data.

Do not:

- Put fetch calls directly inside every component.
- Duplicate request-handling logic.
- Expose secret environment variables to the browser.
- Put backend business logic inside API service files.

---

## 9. Forms and Validation

Use:

- React Hook Form for form state.
- Zod for validation.
- shadcn/ui form components for the UI.

Keep schemas inside the relevant feature:

`src/features/<feature>/schemas/`

Example:

```text
features/
└── auth/
    ├── components/
    └── schemas/
        └── login-schema.ts
```

Rules:

- Avoid duplicating validation logic.
- Use TypeScript inference from Zod schemas where appropriate.
- Show useful validation messages.
- Handle loading and submission states.
- Prevent accidental duplicate submissions.
- Keep form components focused.

---

## 10. TypeScript Guidelines

Use strict TypeScript.

Rules:

- Avoid `any`.
- Prefer explicit types for public function interfaces.
- Use type inference when it improves readability.
- Keep feature-specific types inside feature directories.
- Keep shared types inside `src/types/`.
- Use discriminated unions for complex state.
- Avoid unnecessary type assertions.
- Do not silence TypeScript errors without a valid reason.

Use interfaces or type aliases based on the structure and intended use. Be consistent.

---

## 11. Error Handling and Loading States

Every asynchronous operation should handle:

- Loading.
- Success.
- Empty results.
- Errors.

Provide consistent user feedback.

Use shared components where appropriate:

```text
src/components/shared/
├── loading-state.tsx
├── error-state.tsx
├── empty-state.tsx
└── confirm-dialog.tsx
```

Do not silently swallow errors.

Avoid exposing internal server errors or sensitive implementation details to users.

---

## 12. Testing Strategy

Use a layered testing approach.

### Unit Tests

Use Vitest for:

- Utility functions.
- Validation schemas.
- Custom hooks where appropriate.
- Isolated business logic.

### Component Tests

Use React Testing Library for:

- Component rendering.
- User interactions.
- Form validation.
- Loading and error states.

### End-to-End Tests

Use Playwright for:

- Authentication flows.
- Important user journeys.
- Navigation.
- API integration workflows.
- Critical application behavior.

Use Playwright for workflows involving Next.js Server Components or behavior that is difficult to test reliably in Vitest.

### Testing Rules

- Test behavior, not implementation details.
- Do not write tests only to increase coverage numbers.
- Mock external dependencies where appropriate.
- Keep tests independent.
- Avoid relying on test execution order.
- Test important edge cases.
- Fix failing tests before declaring a task complete.

---

## 13. Code Quality

Maintain clean and consistent code.

Before considering a task complete, run the relevant checks:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm test
```

If formatting is configured:

```bash
pnpm format:check
```

Rules:

- No unused imports.
- No unnecessary dependencies.
- No unexplained eslint-disable comments.
- No ignored TypeScript errors without justification.
- No duplicated code without a reason.
- No unrelated changes during a feature implementation.

---

## 14. Environment Configuration

Use environment variables for configuration.

Maintain:

`.env.example`

Never commit:

- `.env`
- Secrets.
- API keys.
- Tokens.
- Credentials.

Only expose variables prefixed with `NEXT_PUBLIC_` when they are safe for browser access.

Validate required environment variables and provide clear configuration errors.

---

## 15. Docker

Use Docker for consistent local development and deployment.

Requirements:

- Use a multi-stage Dockerfile where appropriate.
- Keep the production image reasonably small.
- Use a non-root user where practical.
- Do not copy local dependencies into the image.
- Use `.dockerignore`.
- Keep environment configuration outside the image.
- Ensure the application can run in production mode.

Docker Compose should support local development when needed.

The frontend and backend have separate repositories and independent Docker configurations.

---

## 16. GitHub Actions and CI/CD

Create GitHub Actions workflows under:

`.github/workflows/`

The CI pipeline should run on pull requests and relevant pushes.

Expected checks:

1. Install dependencies using pnpm.
2. Run lint.
3. Run TypeScript checks.
4. Run formatting checks if configured.
5. Run unit and component tests.
6. Build the Next.js application.
7. Run additional checks when required.

Use dependency caching where appropriate.

Never put secrets directly in workflow files.

Do not deploy automatically unless deployment requirements have been explicitly defined.

---

## 17. Security Guidelines

- Never expose secrets to client-side code.
- Validate untrusted input.
- Do not trust frontend validation as a security boundary.
- Handle authentication tokens securely.
- Prefer secure, HttpOnly cookies for session-based authentication where appropriate.
- Avoid storing sensitive authentication tokens in localStorage.
- Do not log passwords, tokens, or sensitive user data.
- Follow secure redirect and URL handling practices.
- Treat backend authorization as authoritative.

---

## 18. Accessibility

Build accessible interfaces.

- Use semantic HTML.
- Provide labels for form controls.
- Support keyboard navigation.
- Maintain visible focus states.
- Use accessible dialogs and menus.
- Provide meaningful alternative text for images.
- Do not communicate status using color alone.
- Follow WCAG accessibility principles where practical.

---

## 19. Naming Conventions

Follow consistent naming:

- Components: PascalCase.
- Hooks: camelCase with `use` prefix.
- Functions: camelCase.
- Variables: camelCase.
- Constants: UPPER_SNAKE_CASE when appropriate.
- Component files: kebab-case.
- Feature directories: kebab-case.
- Types: descriptive PascalCase names.

Examples:

```text
user-profile.tsx
use-user-profile.ts
user-api.ts
user-schema.ts
```

---

## 20. Claude Code Workflow — Very Important

Do not immediately start implementing a feature when a request is received.

Follow this workflow:

### Step 1: Understand

- Read this CLAUDE.md.
- Inspect relevant project files.
- Understand the existing architecture.
- Identify the affected features and dependencies.
- Check whether reusable components or utilities already exist.

### Step 2: Plan

Before implementing a significant feature, explain:

1. What needs to be built.
2. Which files will be created.
3. Which existing files will be modified.
4. What architecture will be used.
5. Which components and services will be reused.
6. What dependencies, if any, are needed.
7. How the implementation will be tested.

For small, obvious changes, a concise plan is sufficient.

### Step 3: Wait for Approval

For significant architectural changes, new features, dependency additions, or structural changes:

- Present the plan first.
- Do not implement until approval is given.
- Do not install packages without explaining why they are needed.

### Step 4: Implement

After approval:

- Implement incrementally.
- Follow existing patterns.
- Keep changes focused.
- Reuse existing components.
- Avoid unnecessary abstractions.
- Do not modify unrelated files.

### Step 5: Verify

After implementation:

- Run relevant tests.
- Run lint.
- Run TypeScript checks.
- Run a production build when appropriate.
- Fix issues introduced by the changes.

### Step 6: Explain

Summarize:

- What was implemented.
- Which files changed.
- Important architectural decisions.
- Commands executed.
- Tests and checks performed.
- Any remaining issues.

Never claim a test, build, or command succeeded unless it was actually executed and verified.

---

## 21. Important Restrictions

Never:

- Generate the entire application in one step.
- Create unnecessary abstractions.
- Put all logic in page components.
- Put all state in Zustand.
- Use MUI and shadcn interchangeably without a reason.
- Duplicate shared UI components.
- Mix API communication with presentation logic.
- Add dependencies without justification.
- Ignore existing project conventions.
- Modify unrelated files.
- Use `any` to bypass TypeScript.
- Skip testing after meaningful changes.
- Make architectural decisions silently.

When uncertain, explain the trade-offs and ask before making a significant decision.

---

## 22. Final Engineering Principle

Build this application as if it will be maintained by a team of engineers over several years.

Prefer understandable, testable, and maintainable code over clever or unnecessarily complex solutions.

Every architectural decision should have a clear reason.

The objective is not just to make the application work. The objective is to make it reliable, scalable, consistent, and easy to maintain.
