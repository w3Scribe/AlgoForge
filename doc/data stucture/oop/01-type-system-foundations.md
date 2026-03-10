---
topic: type-system-foundations
complexity: simple
updated: 2025-07-27
typescript: "5.8+"
---

# 01 — Type System Foundations

> **Before classes, understand how TypeScript reasons about values.**
> Every OOP concept in this repo is built on top of these fundamentals.

---

## What is TypeScript's Type System?

TypeScript adds a **static type layer** on top of JavaScript.
Types exist **only at compile time** — they are completely erased in the emitted JS.
Their job is to catch mistakes before the code ever runs.

```
TypeScript source  →  type checker  →  JavaScript output (types stripped)
```

The type system is **structural** — compatibility is based on shape, not name.
Two types with the same shape are interchangeable even if they have different names.
More on this in `08-structural-typing.md`.

---

## Primitive Types

The seven runtime primitives. Every JS value is one of these at its core.

```ts
const name:    string    = "Alice";
const age:     number    = 30;
const active:  boolean   = true;
const nothing: null      = null;
const missing: undefined = undefined;
const id:      symbol    = Symbol("id");
const big:     bigint    = 9007199254740991n;
```

TypeScript **infers** primitives — you rarely need to annotate them:

```ts
const name = "Alice"; // inferred: string
const age  = 30;      // inferred: number
const flag = true;    // inferred: boolean
```

Only annotate when inference is wrong or when declaring without initializing:

```ts
let result: string;  // no value yet — annotation required
result = "done";
```

---

## `any` vs `unknown`

Two escape hatches. They look similar but behave completely differently.

```ts
// any — disables type checking entirely. Avoid.
let x: any = "hello";
x.toFixed(2);   // no error — TS trusts you blindly, even if wrong
x = 42;         // fine
x();            // fine — TS allows calling it as a function

// unknown — the type-safe escape hatch.
// You must narrow before using.
let y: unknown = "hello";
y.toUpperCase(); // Error — can't use unknown without narrowing first

if (typeof y === "string") {
  y.toUpperCase(); // OK — narrowed to string inside this block
}
```

| | `any` | `unknown` |
|---|---|---|
| Assignable to anything | ✓ | ✗ |
| Usable without narrowing | ✓ | ✗ |
| Type-safe | ✗ | ✓ |

**Rule:** Never use `any`. Use `unknown` when the type is genuinely unknown, then narrow with a guard before using the value.

---

## Union `|`

A value that can be **one of several types**.

```ts
type ID = string | number;

const printId = (id: ID): void => {
  if (typeof id === "number") {
    console.log(id.toFixed(0));  // narrowed: number
  } else {
    console.log(id.toUpperCase()); // narrowed: string
  }
};

printId(101);      // "101"
printId("abc-9");  // "ABC-9"
```

TypeScript forces you to **handle every branch** — if you try to call
`.toFixed()` without narrowing, it errors because `string` doesn't have it.

### Discriminated Unions

The most important union pattern for real-world code. Add a literal `type`
(or `kind` / `status`) field so TypeScript can narrow automatically.

```ts
type Shape =
  | { type: "circle";    radius: number }
  | { type: "rectangle"; width: number; height: number }
  | { type: "triangle";  base: number;  height: number };

const area = (s: Shape): number => {
  switch (s.type) {
    case "circle":    return Math.PI * s.radius ** 2;
    case "rectangle": return s.width * s.height;
    case "triangle":  return 0.5 * s.base * s.height;
  }
};
```

Each branch narrows `s` to the specific variant — you get full autocomplete
on `.radius`, `.width`, etc. without any casts. This is the preferred way
to model state machines, API responses, and action types (Redux, Zustand).

---

## Intersection `&`

A value that must satisfy **multiple types simultaneously**.

```ts
type Named   = { name: string };
type Aged    = { age: number };
type Person  = Named & Aged;   // must have BOTH name AND age

const alice: Person = { name: "Alice", age: 30 }; // OK
const bob: Person   = { name: "Bob" };             // Error — missing age
```

Most useful when combining interfaces or adding properties to an existing type:

```ts
type WithTimestamps<T> = T & {
  createdAt: Date;
  updatedAt: Date;
};

type UserRecord = WithTimestamps<{ id: string; name: string }>;
// { id: string; name: string; createdAt: Date; updatedAt: Date }
```

---

## Literal Types

A type that is **one exact value**, not just the general category.

```ts
type Direction  = "north" | "south" | "east" | "west";
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
type DiceRoll   = 1 | 2 | 3 | 4 | 5 | 6;

const move = (dir: Direction): void => { /* ... */ };

move("north"); // OK
move("up");    // Error — "up" is not assignable to Direction
```

Literal types turn stringly-typed code into compile-time verified enumerations.
Prefer them over plain `string` for any value with a fixed set of valid options.

---

## `type` vs `interface`

Both define the **shape** of an object. The differences are subtle but real.

```ts
// interface — extendable, can be merged, preferred for public APIs
interface User {
  id: string;
  name: string;
}

// type alias — more flexible, can represent unions, intersections, primitives
type ID = string | number;
type UserAlias = { id: string; name: string };
```

### Key differences

| Feature | `interface` | `type` |
|---|---|---|
| Extend with `extends` | ✓ | ✓ (via `&`) |
| Declaration merging | ✓ — two `interface Foo` merge | ✗ — two `type Foo` is an error |
| Union / intersection types | ✗ | ✓ |
| Computed / mapped types | ✗ | ✓ |
| Error messages | often clearer, named | sometimes verbose / inlined |
| Compiler perf with `extends` | ✓ faster — flat hierarchy | `&` intersections can be slower |

```ts
// Declaration merging — only interfaces can do this
interface Window {
  myPlugin: () => void;
}
// Now the global Window type has myPlugin — used in .d.ts augmentation files

// type cannot merge
type Point = { x: number };
type Point = { y: number }; // Error: Duplicate identifier 'Point'
```

**Rule of thumb:**
- Use `interface` for class contracts and public-facing shapes
  (`extends` is more performant than `&` for the compiler).
- Use `type` for unions, intersections, mapped types, and utility compositions.

---

## `never` — The Bottom Type

`never` represents a value that **can never exist**.

```ts
// A function that never returns (throws or loops forever)
const fail = (msg: string): never => {
  throw new Error(msg);
};

// Exhaustive check — ensures every union member is handled
type Shape = "circle" | "square" | "triangle";

const area = (shape: Shape): number => {
  switch (shape) {
    case "circle":   return Math.PI;
    case "square":   return 1;
    case "triangle": return 0.5;
    default: {
      // If you add a new Shape without handling it here,
      // TypeScript errors: shape is not assignable to never
      const _exhaustive: never = shape;
      return _exhaustive;
    }
  }
};
```

The `never` trick in `default` is the standard TypeScript pattern for exhaustive switch statements. Add a new union member → TypeScript immediately flags every unhandled `switch`.

### `NoInfer<T>` (TS 5.4+)

Prevents a type parameter from being inferred from a specific position.
Useful when a function has multiple places that could influence `T`,
and you want inference from only one of them.

```ts
// Without NoInfer — "blue" widens T to include "blue" even though
// it's not in the allowedColors source
const createPalette = <T extends string>(
  allowedColors: T[],
  defaultColor: T,
): void => { /* ... */ };

createPalette(["red", "green"], "blue"); // ✅ but shouldn't be — "blue" is inferred into T

// With NoInfer — defaultColor does NOT influence T
const createPaletteSafe = <T extends string>(
  allowedColors: T[],
  defaultColor: NoInfer<T>,
): void => { /* ... */ };

createPaletteSafe(["red", "green"], "blue");  // ❌ Error — "blue" is not "red" | "green"
createPaletteSafe(["red", "green"], "red");   // ✅
```

`NoInfer` is a built-in utility type — it produces no runtime code.

---

## Type Guards — Narrowing `unknown`

Narrowing is how you go from a wide type (`unknown`, `string | number`) to a specific one.

```ts
// typeof — for primitives
const double = (x: unknown): number => {
  if (typeof x !== "number") throw new TypeError("expected number");
  return x * 2; // x is narrowed to number here
};

// instanceof — for class instances
const formatError = (err: unknown): string => {
  if (err instanceof Error) return err.message; // narrowed to Error
  return String(err);
};

// Custom type guard — for objects
interface Cat { meow(): void }
interface Dog { bark(): void }

const isCat = (animal: Cat | Dog): animal is Cat => {
  return "meow" in animal;
};

const speak = (animal: Cat | Dog): void => {
  if (isCat(animal)) {
    animal.meow(); // narrowed to Cat
  } else {
    animal.bark(); // narrowed to Dog
  }
};
```

### Inferred Type Predicates (TS 5.5+)

TypeScript 5.5 can **automatically infer** type predicates from simple
filter/guard functions — no explicit `x is T` annotation needed:

```ts
// TS 5.5+ infers: (x: unknown) => x is number
const isNumber = (x: unknown) => typeof x === "number";

// TS 5.5+ infers: <T>(x: T) => x is NonNullable<T>
const isNonNullish = <T,>(x: T) => x != null;

const raw = [1, null, 2, undefined, 3];
const nums = raw.filter(isNonNullish);
// nums: number[] — previously required explicit type predicate
nums.push(null); // ❌ Error in TS 5.5+ — nums is number[]
```

This means `.filter(x => x != null)` now returns the narrowed array type
automatically. You still need manual `x is T` for complex guards.

---

## `const` Type Parameters (TS 5.0+)

Adding `const` to a type parameter tells TypeScript to infer literal
types instead of widening. This replaces the need for callers to write
`as const` on every argument.

```ts
// Without const — T is inferred as string[]
const getRoutes = <T extends readonly string[]>(routes: T): T => routes;
const r1 = getRoutes(["home", "about"]); // string[]

// With const — T is inferred as readonly ["home", "about"]
const getRoutesConst = <const T extends readonly string[]>(routes: T): T => routes;
const r2 = getRoutesConst(["home", "about"]); // readonly ["home", "about"]
```

Use `const` type parameters in utility functions, route definitions,
config builders, and any generic that benefits from preserving literal inference.

---

## Visualization

```mermaid
flowchart TD
    U(["unknown value"]) --> TG{"type guard\ntypeof / instanceof / in"}
    TG -->|string| S["string methods\n.toUpperCase()"]
    TG -->|number| N["number methods\n.toFixed()"]
    TG -->|object| O["object properties\n.name .id"]
    TG -->|never| EX["exhaustive check\nshould never reach here"]
```

```
Type hierarchy (simplified):

  unknown                 ← widest — you know nothing
    ├── string
    ├── number
    ├── boolean
    ├── object
    │     └── User, Array, Map ...
    └── null / undefined

  any                     ← escape hatch — bypasses all checks

  never                   ← narrowest — no value can exist here
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `typeof null` | Returns `"object"` — a JS historical bug. Always check `=== null` separately |
| `typeof NaN` | Returns `"number"` — use `Number.isNaN()` not `typeof` |
| `unknown` in a union | `string \| unknown` collapses to `unknown` — unknown absorbs everything |
| `never` in a union | `string \| never` collapses to `string` — never contributes nothing |
| `unknown` in an intersection | `string & unknown` collapses to `string` — unknown is the identity |
| `never` in an intersection | `string & never` collapses to `never` — never absorbs everything |
| Literal type widening | `let x = "hello"` infers `string` (widened); `const x = "hello"` infers `"hello"` (literal). Use `as const` on objects/arrays to keep all properties narrow. Use `const` type parameters (TS 5.0+) in generics to preserve literals without `as const` at the call site |
| `NaN === NaN` | Always `false` in JS. TS 5.6+ warns on `=== NaN` checks — use `Number.isNaN()` |
| Inferred type predicates (TS 5.5+) | `.filter(x => x != null)` now narrows the array element type automatically — previously returned the unnarrowed type |

---

References checked via TypeScript 5.8 official handbook, TS 5.0–5.8 release notes for `const` type parameters, `NoInfer`, inferred type predicates, and `satisfies` behaviour.