---
topic: utility-types
complexity: moderate
---

# 13 — Utility Types

> **Utility types are built-in generic types that transform existing types into new ones.**
> They eliminate boilerplate, enforce constraints, and make refactoring safer — no manual type duplication.

---

## Why Utility Types Exist

Without them, you repeat yourself:

```ts
// Without utility types — manual repetition
interface User {
  id:       string;
  name:     string;
  email:    string;
  password: string;
}

// For a form — all optional
interface UserFormDraft {
  id?:       string;
  name?:     string;
  email?:    string;
  password?: string;
}

// For a public response — no password
interface PublicUser {
  id:    string;
  name:  string;
  email: string;
}
```

With utility types — derive them automatically:

```ts
type UserFormDraft = Partial<User>;      // all fields optional
type PublicUser    = Omit<User, "password">; // remove password
```

If `User` changes, both derived types update automatically.

---

## `Partial<T>` — All Properties Optional

Makes every property of `T` optional (`?`).

```ts
interface Config {
  host:    string;
  port:    number;
  timeout: number;
  debug:   boolean;
}

// Apply overrides on top of defaults
function applyConfig(base: Config, overrides: Partial<Config>): Config {
  return { ...base, ...overrides };
}

const defaults: Config = {
  host:    "localhost",
  port:    3000,
  timeout: 5000,
  debug:   false,
};

applyConfig(defaults, { port: 8080, debug: true });
// { host: "localhost", port: 8080, timeout: 5000, debug: true }
```

---

## `Required<T>` — All Properties Required

Removes all optional `?` modifiers — the inverse of `Partial`.

```ts
interface DraftPost {
  title?:   string;
  body?:    string;
  authorId?: string;
}

// Before saving to the database, all fields must be present
type PublishedPost = Required<DraftPost>;

function publish(post: PublishedPost): void {
  console.log(`Publishing: ${post.title} by ${post.authorId}`);
}

// publish({ title: "Hello" }); // Error — body and authorId are required
publish({ title: "Hello", body: "World", authorId: "u1" }); // ok
```

---

## `Readonly<T>` — Immutable Properties

Adds `readonly` to every property — prevents reassignment after construction.

```ts
interface Point {
  x: number;
  y: number;
}

const origin: Readonly<Point> = { x: 0, y: 0 };
// origin.x = 1; // Error: Cannot assign to 'x' because it is a read-only property

// Useful for function parameters that must not be mutated
function translate(point: Readonly<Point>, dx: number, dy: number): Point {
  return { x: point.x + dx, y: point.y + dy }; // returns new point
}

translate(origin, 3, 4); // { x: 3, y: 4 }
```

`Readonly<T>` is shallow — nested objects are not made readonly.
Use `as const` for deep immutability on literals.

---

## `Pick<T, K>` — Select Specific Keys

Create a new type containing only the specified keys from `T`.

```ts
interface Article {
  id:          string;
  title:       string;
  body:        string;
  authorId:    string;
  publishedAt: Date;
  tags:        string[];
}

// API list endpoint — lightweight summary
type ArticleSummary = Pick<Article, "id" | "title" | "publishedAt">;

// Search index — only searchable fields
type ArticleIndex = Pick<Article, "id" | "title" | "tags">;

function renderSummary(article: ArticleSummary): string {
  return `${article.title} (${article.publishedAt.toDateString()})`;
}
```

---

## `Omit<T, K>` — Remove Specific Keys

Create a new type with specified keys removed from `T`.

```ts
interface UserRecord {
  id:           string;
  email:        string;
  passwordHash: string;
  createdAt:    Date;
}

// Public-facing type — no sensitive fields
type SafeUser = Omit<UserRecord, "passwordHash">;

// Input type — no server-generated fields
type CreateUserInput = Omit<UserRecord, "id" | "createdAt">;

function createUser(input: CreateUserInput): UserRecord {
  return {
    ...input,
    id:        crypto.randomUUID(),
    createdAt: new Date(),
  };
}
```

---

## `Record<K, V>` — Typed Map / Dictionary

Create an object type with keys of type `K` and values of type `V`.

```ts
type Status = "pending" | "active" | "banned";

// Ensure every status has a label — union keys make this exhaustive
const statusLabels: Record<Status, string> = {
  pending: "Awaiting approval",
  active:  "Active",
  banned:  "Account suspended",
};

// statusLabels["unknown"]; // Error — not in Status

// Record with string keys — typed dictionary
type HttpHeaders = Record<string, string>;

const headers: HttpHeaders = {
  "Content-Type":  "application/json",
  "Authorization": "Bearer abc",
};
```

Use `Record<K, V>` over plain `{ [key: string]: V }` when the key set is a union —
TypeScript will enforce exhaustiveness.

---

## `ReturnType<T>` — Extract a Function's Return Type

```ts
function fetchUser(id: string) {
  return { id, name: "Alice", email: "alice@example.com" };
}

type FetchedUser = ReturnType<typeof fetchUser>;
// { id: string; name: string; email: string }

// Useful when the return type is complex and not explicitly declared
async function loadDashboard() {
  return {
    user:      { id: "u1", name: "Alice" },
    metrics:   { visits: 120, conversions: 4 },
    lastLogin: new Date(),
  };
}

type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;
// { user: {...}; metrics: {...}; lastLogin: Date }
```

`Awaited<T>` unwraps a `Promise<T>` — use it with `ReturnType` on async functions.

---

## `Parameters<T>` — Extract Function Parameter Types

```ts
function createEvent(type: string, payload: Record<string, unknown>, timestamp: Date) {
  return { type, payload, timestamp };
}

type CreateEventArgs = Parameters<typeof createEvent>;
// [type: string, payload: Record<string, unknown>, timestamp: Date]

// Useful for wrapper functions that forward arguments
function loggedCreateEvent(...args: Parameters<typeof createEvent>) {
  console.log("Creating event:", args[0]);
  return createEvent(...args);
}
```

---

## `NonNullable<T>` — Remove `null` and `undefined`

```ts
type MaybeString = string | null | undefined;
type DefiniteString = NonNullable<MaybeString>; // string

// Useful after filtering out nulls
const raw: Array<string | null> = ["a", null, "b", null, "c"];
const clean: string[] = raw.filter((x): x is NonNullable<typeof x> => x !== null);
```

---

## `Extract<T, U>` and `Exclude<T, U>`

```ts
type EventType = "click" | "focus" | "blur" | "input" | "submit";

// Keep only the types assignable to U
type FocusEvents = Extract<EventType, "focus" | "blur">;
// "focus" | "blur"

// Remove the types assignable to U
type NonFocusEvents = Exclude<EventType, "focus" | "blur">;
// "click" | "input" | "submit"

// Common pattern — filter a union
type StringOrNumber = string | number | boolean | null;
type Primitives     = Exclude<StringOrNumber, null>;
// string | number | boolean
```

---

## Combining Utility Types

Real-world shapes often need multiple transformations:

```ts
interface ApiUser {
  id:           string;
  email:        string;
  passwordHash: string;
  createdAt:    Date;
  updatedAt:    Date;
}

// Input: omit server fields, make all optional for PATCH
type PatchUserInput = Partial<Omit<ApiUser, "id" | "createdAt" | "updatedAt" | "passwordHash">>;

// Response: omit sensitive fields, make everything readonly
type UserResponse = Readonly<Omit<ApiUser, "passwordHash">>;

function patchUser(id: string, input: PatchUserInput): UserResponse {
  // ... fetch, merge, save ...
  return {
    id,
    email:     input.email ?? "alice@example.com",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date(),
  };
}
```

---

## Visualization

```mermaid
flowchart LR
    Base["User\n{ id, name, email, password, createdAt }"]

    Base -->|"Partial&lt;User&gt;"| P["all fields optional\n{ id?, name?, email?, ... }"]
    Base -->|"Readonly&lt;User&gt;"| R["all fields readonly\n{ readonly id, readonly name, ... }"]
    Base -->|"Pick&lt;User, 'id'|'name'&gt;"| PK["{ id, name }"]
    Base -->|"Omit&lt;User, 'password'&gt;"| OM["{ id, name, email, createdAt }"]
    Base -->|"Required&lt;User&gt;"| RQ["all ? removed"]

    style Base fill:#1e3a5f,color:#eff6ff
    style P    fill:#14532d,color:#f0fdf4
    style R    fill:#14532d,color:#f0fdf4
    style PK   fill:#713f12,color:#fefce8
    style OM   fill:#713f12,color:#fefce8
    style RQ   fill:#4a044e,color:#fdf4ff
```

```
Base type: User
┌────────────────────────────────────────────────────────┐
│  id  name  email  password  createdAt                  │
└────────────────────────────────────────────────────────┘
           │
  ┌────────┼──────────────────────┐
  ▼        ▼                      ▼
Partial   Omit<.., "password">   Pick<.., "id"|"name">
(all ?)   (safe public shape)    (narrow subset)
```

---

## Utility Types Cheat Sheet

| Type | What it does | Common use |
|------|-------------|-----------|
| `Partial<T>` | All props optional | PATCH inputs, config overrides |
| `Required<T>` | All props required | Validated/published entities |
| `Readonly<T>` | All props readonly | Immutable DTOs, function params |
| `Pick<T, K>` | Keep only K | Summary/list views, search index |
| `Omit<T, K>` | Remove K | Strip sensitive fields, create inputs |
| `Record<K, V>` | Map K → V | Lookup tables, exhaustive maps |
| `ReturnType<F>` | Extract return type | Infer types from functions |
| `Parameters<F>` | Extract param types | Wrapper/forwarding functions |
| `Awaited<T>` | Unwrap Promise | Return type of async functions |
| `NonNullable<T>` | Remove null/undefined | Post-null-check narrowing |
| `Extract<T, U>` | Keep assignable to U | Filter a union |
| `Exclude<T, U>` | Remove assignable to U | Subtract from a union |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `Readonly<T>` on nested objects | Shallow — only top-level props become readonly. Nested objects are still mutable |
| `Partial<T>` on required nested | Only top level becomes `?` — use recursive `DeepPartial` if needed |
| `Record<string, V>` vs index signature | Functionally similar; `Record` is more readable and lint-friendly |
| `Omit<T, K>` with a key not in T | No error — silently ignored. Use `Extract<keyof T, K>` to guard |
| `ReturnType` on overloaded functions | Resolves to the last overload signature — may not be what you expect |
| `Parameters` on `never` | Returns `never[]` |
| Combining `Partial` + `Required` | They cancel — `Required<Partial<T>>` equals `T` with all fields required |

---

## When NOT to Use Utility Types

| Situation | Risk | Better approach |
|-----------|------|----------------|
| Wrapping every type in `Partial` | Hides missing-data bugs — everything looks optional | Model nullable state explicitly with discriminated unions |
| `Omit` to create "view" types for every endpoint | Types diverge from the model silently on refactor | Use a single validated schema (Zod/Valibot) and derive types from it |
| Deep nesting of utility types `Partial<Readonly<Pick<...>>>` | Unreadable — editor inference degrades | Extract named intermediate types |
| `Record<string, unknown>` as a catch-all | Loses type safety entirely | Define a proper interface or use `Map<K, V>` |
| Using `ReturnType` instead of explicit return type | Hides intent from the reader and breaks when the implementation changes | Declare the return type explicitly on public API functions |