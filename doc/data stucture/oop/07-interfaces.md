---
topic: interfaces
complexity: moderate
updated: 2025-07-27
typescript: "5.8+"
---

# 07 — Interfaces

> **An interface is a pure contract — it describes a shape with zero runtime presence.**
> A class that `implements` an interface must satisfy every declared member.
> Interfaces are erased at compile time — they produce **zero** JavaScript output.

---

## The Core Idea

```ts
interface Serializable {
  serialize(): string;
}

// Any class that has serialize() satisfies this contract
class User implements Serializable {
  constructor(readonly name: string, readonly id: number) {}

  serialize(): string {
    return JSON.stringify({ name: this.name, id: this.id });
  }
}

class Session implements Serializable {
  constructor(readonly token: string) {}

  serialize(): string {
    return this.token;
  }
}

// Code written against the interface works for both
const save = (item: Serializable): void => {
  localStorage.setItem("saved", item.serialize());
};

save(new User("Alice", 1));
save(new Session("abc-123"));
```

---

## Defining an Interface

```ts
interface Product {
  readonly id:    string;       // must exist, immutable after creation
  name:           string;       // required, mutable
  price:          number;
  category?:      string;       // optional — may be undefined
  discount?:      number;
}
```

| Modifier | Meaning |
|----------|---------|
| `readonly` | Can be read, never reassigned after construction |
| `?` | Optional — the property may not be present |
| (plain) | Required — must be present with the declared type |

---

## Implements

A class declares it satisfies a contract with `implements`.
TypeScript verifies every member is present and correctly typed.

```ts
interface Logger {
  log(message: string): void;
  warn(message: string): void;
  error(message: string, cause?: unknown): void;
}

class ConsoleLogger implements Logger {
  log(message: string): void   { console.log(`[LOG]   ${message}`); }
  warn(message: string): void  { console.warn(`[WARN]  ${message}`); }
  error(message: string, cause?: unknown): void {
    console.error(`[ERROR] ${message}`, cause);
  }
}

class SilentLogger implements Logger {
  log(_message: string): void   { /* no-op */ }
  warn(_message: string): void  { /* no-op */ }
  error(_message: string): void { /* no-op */ }
}
```

The code that *uses* a `Logger` never needs to know which implementation it got.

---

## Interface vs Type Alias

Both can describe object shapes. The differences matter at the edges.

```ts
// interface — extendable, supports declaration merging
interface Animal {
  name: string;
}

interface Animal {            // ✅ merges with the above
  sound: string;
}

// After merging: { name: string; sound: string }
const dog: Animal = { name: "Rex", sound: "woof" };


// type alias — more flexible, no declaration merging
type Point = { x: number; y: number };
// type Point = { z: number };   // ❌ Error: Duplicate identifier 'Point'
```

| Feature | `interface` | `type` |
|---------|-------------|--------|
| Extends other interfaces / types | ✅ `extends` | ✅ intersection `&` |
| Implemented by a class | ✅ `implements` | ✅ `implements` |
| Declaration merging | ✅ yes | ❌ no |
| Union / conditional types | ❌ no | ✅ yes |
| Computed / mapped types | ❌ no | ✅ yes |
| Preferred for public API shapes | ✅ yes | situational |

**Rule of thumb:** use `interface` for public API shapes and class contracts.
Use `type` for unions, mapped types, or aliases to primitives.

> **TS 4.9+ note:** `satisfies` can be used with both `interface` and `type` to validate a value
> against a shape without widening. See `08-structural-typing.md` for details.

---

## Extending Interfaces

```ts
interface Shape {
  color: string;
}

interface Bordered {
  borderWidth: number;
}

// extend one interface
interface Circle extends Shape {
  radius: number;
}

// extend multiple interfaces
interface StyledCircle extends Shape, Bordered {
  radius: number;
}

const c: StyledCircle = {
  color: "blue",
  borderWidth: 2,
  radius: 10,
};
```

---

## Method Signatures, Call Signatures, Index Signatures

```ts
interface Transformer<T, R> {
  // method signature
  transform(input: T): R;
}

interface Predicate<T> {
  // call signature — the interface itself is callable
  (value: T): boolean;
}

interface StringDictionary {
  // index signature
  [key: string]: string;
}

// usage
const isPositive: Predicate<number> = (n) => n > 0;
isPositive(5);  // true
isPositive(-1); // false

const headers: StringDictionary = {
  "Content-Type": "application/json",
  Authorization: "Bearer abc",
};
```

> **Method vs property function — subtle `this` difference:**
> `{ fn(): void }` allows `this` to be the containing object (method shorthand).
> `{ fn: () => void }` captures `this` from the enclosing lexical scope (arrow function).
> In `--strict` mode, method signatures are **bivariant** in parameters,
> while property function signatures are checked **strictly** (contravariant).
> Prefer `fn: (arg: T) => R` in interfaces when you need strict callback safety.

---

## Interfaces for Dependency Injection

A clean way to type injected dependencies — the component depends on
the shape, not the concrete class.

```ts
interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown): Promise<T>;
}

// The service depends on the interface only
const buildApiService = (client: HttpClient) => ({
  getUser:    (id: string)   => client.get<User>(`/users/${id}`),
  createUser: (data: unknown) => client.post<User>("/users", data),
});
```

---

## Declaration Merging — Real Use Case

TypeScript's standard lib and third-party types use this to let you
augment existing interfaces without touching their source.

```ts
// Augment Express's Request type in your own project
declare global {
  namespace Express {
    interface Request {
      currentUser?: { id: string; role: "admin" | "user" };
    }
  }
}

// Now req.currentUser is typed everywhere in your Express app
```

Another common use — augmenting `Window` or `ImportMeta` for env variables:

```ts
// env.d.ts
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_TITLE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

> **Warning:** declaration merging is powerful but dangerous at scale.
> Merged members must have **consistent types** across all declarations — type conflicts
> are a compile error. Prefer module augmentation (`declare module "..."`) over
> global merging wherever possible to avoid polluting the global scope.

---

## `extends` with Conflict Detection

When extending multiple interfaces, TypeScript requires all overlapping properties
to have **compatible types** — incompatible overlaps are a compile error:

```ts
interface A { value: string; }
interface B { value: number; }

// interface C extends A, B {}
// ❌ Error: Interface 'C' cannot simultaneously extend types 'A' and 'B'.
//    Named property 'value' of types 'A' and 'B' are not identical.

// Fix — use a type alias with intersection if you intend to merge:
type C = A & B;
// C.value is `string & number` = `never` — still wrong, but caught differently.
// The real fix: design non-overlapping interfaces or unify the type.
```

This is an advantage of `extends` over `&` — interfaces catch conflicts at declaration,
while intersections silently produce `never` fields.

---

## Readonly Interfaces for Immutable DTOs

```ts
interface UserDTO {
  readonly id:        string;
  readonly email:     string;
  readonly createdAt: Date;
}

// Utility type equivalent — makes all properties readonly
type ImmutableProduct = Readonly<Product>;
```

---

## Interface as Test Boundary

```ts
interface EmailService {
  send(to: string, subject: string, body: string): Promise<void>;
}

// Production implementation
class SendGridEmailService implements EmailService {
  async send(to: string, subject: string, body: string): Promise<void> {
    // call SendGrid API ...
  }
}

// Test stub — zero external calls
class MockEmailService implements EmailService {
  readonly sent: Array<{ to: string; subject: string }> = [];

  async send(to: string, subject: string, _body: string): Promise<void> {
    this.sent.push({ to, subject });
  }
}

class UserRegistration {
  constructor(private readonly email: EmailService) {}

  async register(address: string): Promise<void> {
    // ... save user ...
    await this.email.send(address, "Welcome!", "Thanks for joining.");
  }
}

// In tests — swap implementation, UserRegistration is unchanged
const mock = new MockEmailService();
const reg  = new UserRegistration(mock);
await reg.register("alice@example.com");
mock.sent.length; // 1
```

This is **Dependency Inversion** (SOLID D) enabled by interfaces.

---

## Visualization

```mermaid
classDiagram
    class Logger {
        <<interface>>
        +log(message: string) void
        +warn(message: string) void
        +error(message: string, cause?: unknown) void
    }

    class ConsoleLogger {
        +log(message: string) void
        +warn(message: string) void
        +error(message: string, cause?: unknown) void
    }

    class SilentLogger {
        +log(message: string) void
        +warn(message: string) void
        +error(message: string) void
    }

    Logger <|.. ConsoleLogger : implements
    Logger <|.. SilentLogger  : implements
```

```
    «interface» Logger           «interface» Serializable
    ┌──────────────────────┐     ┌──────────────────────┐
    │ log(message): void   │     │ serialize(): string   │
    │ warn(message): void  │     └──────────┬───────────┘
    │ error(message): void │                │ implements
    └──────────┬───────────┘      ┌─────────┴──────────┐
               │ implements       ▼                     ▼
    ┌──────────┴──────────┐   User                  Session
    │  ConsoleLogger      │   serialize()           serialize()
    │  SilentLogger       │
    └─────────────────────┘   Both satisfy the contract.
                              Caller only sees the interface.
```

---

## `interface` + `satisfies` — Validate Without Widening (TS 4.9+)

When you want to verify that a plain object conforms to an interface
while keeping its narrow literal types, use `satisfies` instead of `: InterfaceName`:

```ts
interface RouteConfig {
  path: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  auth: boolean;
}

// With type annotation — widened
const route1: RouteConfig = { path: "/users", method: "GET", auth: true };
// route1.method is type "GET" | "POST" | "PUT" | "DELETE"

// With satisfies — validated AND narrow
const route2 = { path: "/users", method: "GET", auth: true } satisfies RouteConfig;
// route2.method is type "GET" — preserved literal
```

This is especially useful for configuration objects, route tables, and theme definitions
where you want both compile-time validation and precise autocomplete.

---

## Important Caveat: `implements` Does NOT Infer Types

An `implements` clause only checks that the class satisfies the interface shape.
It does **not** infer parameter types or return types for the class's methods.

```ts
interface Checkable {
  check(name: string): boolean;
}

class NameChecker implements Checkable {
  // ❌ s is implicitly `any` — NOT inferred from the interface
  check(s) {
    return s.toLowerCase() === "ok";
  }
}
```

You must **explicitly annotate** the parameter types in the class, even when
the interface already declares them. `implements` is a post-hoc validation,
not a source of type inference.

```ts
class NameChecker implements Checkable {
  // ✅ Explicit annotation — required
  check(s: string): boolean {
    return s.toLowerCase() === "ok";
  }
}
```

Similarly, implementing an interface with an optional property does **not**
create that property on the class:

```ts
interface A {
  x: number;
  y?: number;
}

class C implements A {
  x = 0;
  // y is NOT automatically added — must be explicitly declared if needed
}

const c = new C();
c.y = 10; // ❌ Error: Property 'y' does not exist on type 'C'
```

> **Best practice:** always explicitly declare all members in the class body,
> even optional ones you intend to support. `implements` is a **post-hoc check**,
> not a code generator.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Class misses a required member | Compile error — TypeScript lists every missing member |
| Optional method `doThing?(): void` | Class can omit it — callers must check before invoking |
| Index signature + named keys conflict | Named key type must be assignable to the index value type |
| Declaration merging across modules | All merged members must be consistently typed — conflicts are a compile error |
| Interface with only optional members | Valid — `{}` satisfies it (often unintentional — add at least one required field) |
| `implements` multiple interfaces | Allowed: `class Foo implements A, B, C` — must satisfy all |
| Circular interface references | Allowed for recursive shapes: `interface TreeNode { children: TreeNode[] }` |
| `implements` an intersection type | Not directly — `class Foo implements A & B` is invalid. Use `interface AB extends A, B {}` then `implements AB` |
| Interface with `readonly` + class mutation | The class can still mutate its own `readonly` interface fields internally — `readonly` only restricts external consumers via the interface type |
| Generic interface + default type param | Allowed: `interface Cache<K = string, V = unknown>` — callers can omit type args |

---

## When NOT to Use an Interface

| Situation | Better alternative |
|-----------|--------------------|
| You need a union type (`string \| number`) | `type` alias |
| You need a conditional or mapped type | `type` alias |
| You need to express a tuple shape | `type` alias |
| The shape is used only once, internally | Inline type in the function signature |
| Augmenting a global you don't own | Use `declare module` / `declare global` carefully — merging can conflict with package types |
| You want to prevent accidental merging | `type` alias — cannot be merged, which is sometimes desirable for internal types |
| Expressing computed/template literal keys | `type` alias with mapped types: `type Getters<T> = { [K in keyof T as \`get${Capitalize<string & K>}\`]: () => T[K] }` |

---

References checked via TypeScript 5.x official handbook (typescriptlang.org) for `implements` inference behaviour, declaration merging semantics, `satisfies` operator (TS 4.9+), and method vs property function bivariance rules.