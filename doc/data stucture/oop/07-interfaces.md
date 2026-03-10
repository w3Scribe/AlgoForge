---
topic: interfaces
complexity: moderate
---

# 07 — Interfaces

> **An interface is a pure contract — it describes a shape with zero runtime presence.**
> A class that `implements` an interface must satisfy every declared member.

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
}

const c = new C();
c.y = 10; // ❌ Error: Property 'y' does not exist on type 'C'
```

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

---

## When NOT to Use an Interface

| Situation | Better alternative |
|-----------|--------------------|
| You need a union type (`string \| number`) | `type` alias |
| You need a conditional or mapped type | `type` alias |
| You need to express a tuple shape | `type` alias |
| The shape is used only once, internally | Inline type in the function signature |
| Augmenting a global you don't own | Use `declare module` / `declare global` carefully — merging can conflict with package types |