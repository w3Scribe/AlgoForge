---
topic: structural-typing
complexity: moderate
updated: 2025-07-27
typescript: "5.8+"
---

# 08 — Structural Typing

> **TypeScript checks shapes, not names.**
> If two types have the same structure, they are compatible — regardless of what they are called.
> This is the single most important mental model shift coming from Java, C#, or other nominal type systems.

---

## The Core Idea

```ts
class Dog {
  name: string;
  constructor(name: string) { this.name = name; }
  speak(): string { return "woof"; }
}

class Robot {
  name: string;
  constructor(name: string) { this.name = name; }
  speak(): string { return "beep"; }
}

function greet(entity: { name: string; speak(): string }): string {
  return `${entity.name} says: ${entity.speak()}`;
}

greet(new Dog("Rex"));   // ✅ "Rex says: woof"
greet(new Robot("R2"));  // ✅ "R2 says: beep"
```

`Dog` and `Robot` have no relationship declared — they are structurally compatible, so both work.

---

## Assignability Rules

A type `A` is assignable to type `B` when:
- `A` has **at least** all the members that `B` declares
- Each shared member's type is compatible

```ts
type Point2D = { x: number; y: number };
type Point3D = { x: number; y: number; z: number };

const p3: Point3D = { x: 1, y: 2, z: 3 };
const p2: Point2D = p3; // ✅ Point3D has everything Point2D needs

// const p3b: Point3D = p2; // ❌ p2 is missing .z
```

More specific types (more members) are assignable to less specific types (fewer members).
The direction of assignability always flows toward the less demanding type.

---

## Duck Typing in Practice

Structural typing is the mechanism behind TypeScript's duck typing — if it has the right methods and properties, it satisfies the type.

```ts
interface Serializable {
  serialize(): string;
}

// No `implements` keyword — this class still satisfies Serializable
class User {
  constructor(
    readonly id: number,
    readonly email: string,
  ) {}

  serialize(): string {
    return JSON.stringify({ id: this.id, email: this.email });
  }
}

class Session {
  constructor(
    readonly token: string,
    readonly expiresAt: Date,
  ) {}

  serialize(): string {
    return JSON.stringify({ token: this.token, expiresAt: this.expiresAt });
  }
}

function persist(item: Serializable): void {
  localStorage.setItem("data", item.serialize());
}

persist(new User(1, "a@b.com"));          // ✅
persist(new Session("abc", new Date()));  // ✅
```

Neither `User` nor `Session` explicitly `implements Serializable` — but both satisfy its shape.

---

## Excess Property Checks

Structural typing has one important exception: **object literals** are checked more strictly.
When you assign an object literal directly to a typed variable, TypeScript rejects extra properties.

```ts
interface Config {
  timeout: number;
  retries: number;
}

// ❌ Object literal — excess property check fires
const cfg: Config = {
  timeout: 3000,
  retries: 3,
  debug: true, // Error: 'debug' does not exist in type 'Config'
};

// ✅ Via variable — excess property check is bypassed
const raw = { timeout: 3000, retries: 3, debug: true };
const cfg2: Config = raw; // structural check only — passes
```

This asymmetry is intentional — it catches likely typos in literal assignments while staying flexible for variable passing.

> **Workaround to trigger excess property checks on variables:**
> Use `satisfies` (TS 4.9+) to validate the shape without widening, or explicitly annotate the variable's type.

---

## The `satisfies` Operator (TypeScript 4.9+)

`satisfies` checks that a value conforms to a type **without widening** it.
You get type safety AND retain the literal/inferred type.

```ts
type Theme = "light" | "dark" | "system";

type AppConfig = {
  theme: Theme;
  fontSize: number;
  shortcuts: Record<string, string>;
};

// Without satisfies — widened to AppConfig, loses specific types
const config1: AppConfig = {
  theme: "dark",
  fontSize: 14,
  shortcuts: { save: "Ctrl+S" },
};
// config1.theme is type Theme, not "dark"

// With satisfies — validated against AppConfig, keeps narrow types
const config2 = {
  theme: "dark",
  fontSize: 14,
  shortcuts: { save: "Ctrl+S" },
} satisfies AppConfig;

config2.theme;           // type: "dark"  (not widened to Theme)
config2.shortcuts.save;  // ✅ string — known key retained
```

`satisfies` is the correct tool when you want type-checking without losing inference.

### `as const satisfies` — Immutable + Validated (TS 4.9+)

Combine `as const` and `satisfies` to get deep readonly **and** shape validation
while preserving every literal type:

```ts
type Route = {
  path: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  auth: boolean;
};

const routes = [
  { path: "/users",    method: "GET",  auth: false },
  { path: "/users",    method: "POST", auth: true },
  { path: "/settings", method: "PUT",  auth: true },
] as const satisfies readonly Route[];

// routes[0].method is type "GET" — not widened to the union
// routes is readonly — cannot push, pop, or reassign elements
// Each element is validated against Route at compile time

// routes.push({ path: "/x", method: "GET", auth: false });
// ❌ Error: Property 'push' does not exist on type 'readonly [...]'
```

This pattern is ideal for **route tables, config arrays, and enum-like lookup objects**
where you want both compile-time validation and maximum type narrowing.

---

## Structural Typing with Functions

Function types are also checked structurally — based on parameter and return types, not names.

```ts
type Transformer<T, R> = (input: T) => R;

const parseLength = (s: string): number => s.length;
const parseNum    = (s: string): number => parseInt(s, 10);

function applyAll<T, R>(
  inputs: readonly T[],
  fn: Transformer<T, R>,
): R[] {
  return inputs.map(fn);
}

applyAll(["hello", "world"], parseLength); // [5, 5]
applyAll(["42", "7"], parseNum);           // [42, 7]
```

---

## Interfaces vs Structural Compatibility

Even explicit `implements` is just a structural check under the hood.

```ts
interface Logger {
  log(message: string): void;
  warn(message: string): void;
}

// Explicit — clearly signals intent
class ConsoleLogger implements Logger {
  log(message: string): void  { console.log(message); }
  warn(message: string): void { console.warn(message); }
}

// Implicit — also satisfies Logger structurally
const silentLogger = {
  log(_: string): void  { /* no-op */ },
  warn(_: string): void { /* no-op */ },
};

function runWithLogger(logger: Logger): void {
  logger.log("started");
}

runWithLogger(new ConsoleLogger()); // ✅
runWithLogger(silentLogger);        // ✅ — plain object works too
```

Use explicit `implements` when:
- You want the compiler to tell you immediately when the interface changes
- The class is public API and intent must be documented

---

## Visualization

```mermaid
flowchart TD
    A["Type A\n{ name: string\n  speak(): string\n  fly(): void }"]
    B["Type B\n{ name: string\n  speak(): string }"]

    A -->|"assignable to B\nA has all B's members"| B
    B -. "NOT assignable to A\nB is missing fly()" .-> A

    style A fill:#14532d,color:#f0fdf4
    style B fill:#1e3a5f,color:#eff6ff
```

```
Nominal Typing (Java, C#)              Structural Typing (TypeScript)
─────────────────────────              ──────────────────────────────
class Dog {}                           class Dog { name: string }
class Cat {}                           class Cat { name: string }

Dog x = new Cat(); // ❌ error         function f(x: { name: string })
// different names = incompatible      f(new Dog()) // ✅
                                       f(new Cat()) // ✅
                                       // same shape = compatible
```

---

## Assignability Summary Table

| Scenario | Compatible? | Reason |
|---|---|---|
| `Point3D` → `Point2D` | ✅ | 3D has all of 2D's members |
| `Point2D` → `Point3D` | ❌ | 2D is missing `.z` |
| Object literal with extra prop | ❌ | Excess property check on literals |
| Variable with extra prop | ✅ | Structural check only |
| `satisfies` with wrong shape | ❌ | Compile-time error, no widening |
| Plain object vs interface | ✅ | Shape matches, no `implements` needed |
| Function with compatible signature | ✅ | Parameter + return types match |

---

## Edge Cases & Production Notes

| Case | Behavior |
|------|----------|
| Empty type `{}` | Every non-null/undefined value is assignable to `{}` — avoid as a parameter type. Use `Record<string, unknown>` or `object` instead |
| Optional members `?` | A type without the optional member is still assignable |
| Method vs property function | `{ fn(): void }` and `{ fn: () => void }` are mostly compatible but differ in how `this` is typed. In `--strict` mode, method signatures are **bivariant** in parameters while property functions are checked **strictly** (contravariant) |
| `readonly` mismatch | A mutable type is assignable to a `readonly` type but not vice versa |
| Private/protected members | Classes with `private` or `protected` members require the **same class** for assignment — structural check is bypassed for these. `#private` (ES) fields also break structural compatibility |
| `satisfies` on arrays | Checks each element matches the element type; retains tuple types when applicable |
| `as const satisfies` | Combines deep immutability with shape validation — ideal for route tables, config arrays, theme definitions |
| `noUncheckedIndexedAccess` | With this `tsconfig` flag, index signatures return `T \| undefined` — affects structural assignability when a target type expects `T` |

```ts
// Private members break structural compatibility
class A { private x = 1; }
class B { private x = 1; }

const a: A = new B(); // ❌ — even though shape is identical
                      // TypeScript requires the exact same class for private members

// ES #private fields also break structural compatibility
class C { #x = 1; }
class D { #x = 1; }

const c: C = new D(); // ❌ — each class has its own unique #x slot
```

---

## When NOT to Use Structural Typing Alone

| Scenario | Risk | Better approach |
|---|---|---|
| Large public API | Accidental structural match causes wrong type to pass | Use explicit `implements` with named interface |
| Domain objects with same shape but different semantics | `UserId` and `ProductId` are both `number` — easily confused | Use branded/opaque types (`unique symbol` brands preferred) |
| Security boundaries | Any object shaped like an auth token passes checks | Combine with runtime validation (Zod, Valibot, class-validator) |
| Refactor safety | Removing a member from an interface silently breaks structural matches | Use explicit `implements` so the compiler flags all violators |
| Exhaustive config validation | Extra properties on a variable pass silently | Use `satisfies` to enforce shape on the value itself |

### Branded Types — Prevent Accidental Structural Match

The classic approach uses a phantom `__brand` property:

```ts
type UserId    = number & { readonly __brand: "UserId" };
type ProductId = number & { readonly __brand: "ProductId" };

const toUserId    = (id: number): UserId    => id as UserId;
const toProductId = (id: number): ProductId => id as ProductId;

function getUser(id: UserId): void { /* ... */ }

const uid = toUserId(1);
const pid = toProductId(42);

getUser(uid); // ✅
getUser(pid); // ❌ — ProductId is not assignable to UserId
getUser(1);   // ❌ — plain number is not branded
```

### Modern Branded Types — `unique symbol` (Preferred)

Using `unique symbol` produces a brand that is **truly unique per declaration**
and impossible to accidentally recreate — stronger than a string literal brand:

```ts
declare const UserIdBrand: unique symbol;
declare const ProductIdBrand: unique symbol;

type UserId    = number & { readonly [UserIdBrand]: never };
type ProductId = number & { readonly [ProductIdBrand]: never };

const toUserId    = (id: number): UserId    => id as UserId;
const toProductId = (id: number): ProductId => id as ProductId;

function getUser(id: UserId): void { /* ... */ }

const uid = toUserId(1);
const pid = toProductId(42);

getUser(uid); // ✅
getUser(pid); // ❌ — brands are unique symbols, never compatible
getUser(1);   // ❌ — plain number is not branded
```

> **Why `unique symbol` is stronger:** two separate `unique symbol` declarations
> are never compatible — even if they have the same name. String literal brands
> like `"UserId"` can be accidentally matched if another type uses the same string.

Branded types are the idiomatic TypeScript solution when two values share the same primitive type but must never be interchangeable.

---

References checked via TypeScript 5.x official handbook (typescriptlang.org) for structural typing assignability rules, excess property checks, `satisfies` operator (TS 4.9+), `as const satisfies` pattern, method vs property function bivariance, and `unique symbol` branded type approach.