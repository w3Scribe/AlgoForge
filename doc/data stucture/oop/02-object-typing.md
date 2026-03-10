---
topic: object-typing
complexity: simple
updated: 2025-07-27
typescript: "5.8+"
---

# 02 — Object Typing

> **How TypeScript describes the shape of an object.**
> Every class, interface, and data structure in this repo is an object type at its core.

---

## Defining Object Shapes

Three ways to describe the same shape — pick based on context.

```ts
// Inline object type
const user: { id: number; name: string } = { id: 1, name: "Alice" };

// Named type alias — reusable
type UserType = {
  id: number;
  name: string;
};

// Interface — also a named shape, preferred for class contracts
interface IUser {
  id: number;
  name: string;
}
```

All three describe the same shape — inline, `type`, and `interface`.
Note: you cannot declare a `type` and `interface` with the same name in the same scope.
The difference between `type` and `interface` is in how they compose
and extend — covered in `07-interfaces.md`.

---

## Optional Properties `?`

A property marked `?` may be present or absent. Its type becomes `T | undefined`.

```ts
interface Config {
  host: string;
  port: number;
  timeout?: number;  // may or may not exist
}

const cfg: Config = { host: "localhost", port: 3000 };  // OK — timeout omitted
const cfg2: Config = { host: "localhost", port: 3000, timeout: 5000 }; // also OK

// Accessing an optional property — must handle undefined
const t = cfg.timeout;         // type: number | undefined
const safe = cfg.timeout ?? 30_000; // use nullish coalescing to provide default
```

Never assume an optional property is present without a null check or default.

---

## `readonly` Properties

A `readonly` property can be set once (at construction), never mutated after.

```ts
interface Point {
  readonly x: number;
  readonly y: number;
}

const p: Point = { x: 10, y: 20 };
p.x = 5; // Error: Cannot assign to 'x' because it is a read-only property

// readonly in a type alias — same behavior
type Config = {
  readonly host: string;
  readonly port: number;
};
```

### `readonly` does not mean deep immutability

```ts
interface State {
  readonly tags: string[];
}

const state: State = { tags: ["a", "b"] };
state.tags = ["c"];      // Error — cannot reassign the reference
state.tags.push("c");    // OK   — the array contents are still mutable
```

To freeze contents too, use `readonly T[]` or `ReadonlyArray<T>`:

```ts
interface State {
  readonly tags: readonly string[];
}

const state: State = { tags: ["a", "b"] };
state.tags.push("c"); // Error — readonly array cannot be mutated
```

### `as const` — Deep Readonly Literals

`as const` makes an entire literal expression deeply `readonly` with
literal types preserved. This is the idiomatic way to create deeply
immutable config objects and tuple constants.

```ts
const routes = {
  home:    "/",
  about:   "/about",
  contact: "/contact",
} as const;

// type: { readonly home: "/"; readonly about: "/about"; readonly contact: "/contact" }
// Every value is a string literal, not just `string`

routes.home;           // type: "/"  — not string
routes.home = "/new";  // Error — readonly

// as const on arrays creates readonly tuples
const sizes = [320, 768, 1024] as const;
// type: readonly [320, 768, 1024]
sizes.push(1280); // Error — readonly tuple
```

Use `as const` instead of manually writing `readonly` on every property
when the entire structure should be immutable. Combine with `satisfies`
(see below) for shape-checked immutable constants.

---

## Index Signatures

When you don't know the property names ahead of time but you know the type
of both keys and values, use an index signature.

```ts
// All values must be numbers — keys are dynamic strings
interface ScoreBoard {
  [player: string]: number;
}

const board: ScoreBoard = {};
board["alice"] = 100;
board["bob"]   = 85;
board["alice"]; // number
```

### Mixing named and indexed properties

Named properties must be assignable to the index signature's value type:

```ts
interface Options {
  debug: boolean;               // named property
  [key: string]: boolean;       // index signature — all other keys must also be boolean
}

// This would error:
interface Bad {
  name: string;                 // Error — string is not assignable to number
  [key: string]: number;
}
```

### `noUncheckedIndexedAccess` (strict mode)

With `"noUncheckedIndexedAccess": true` in `tsconfig.json`, index access
returns `T | undefined` — not just `T`:

```ts
const board: ScoreBoard = { alice: 100 };

const score = board["alice"];  // type: number | undefined (with noUncheckedIndexedAccess)
const safe  = board["alice"] ?? 0; // must handle the undefined case
```

This is the correct default for production. It's already set in this repo's `tsconfig.json`.

---

## `Record<K, V>`

`Record` is the idiomatic way to type a plain key-value map when keys
are from a known union.

```ts
type Role = "admin" | "editor" | "viewer";

// Every role MUST have a label — missing one is a compile error
const roleLabels: Record<Role, string> = {
  admin:  "Administrator",
  editor: "Content Editor",
  viewer: "Read Only",
};

// With dynamic string keys
const cache: Record<string, number> = {};
cache["hits"] = 42;
```

`Record<string, T>` is equivalent to `{ [key: string]: T }` but more readable.
Prefer `Record` when the key type comes from a union — TypeScript will enforce
that every member of the union has an entry.

### `satisfies` + `as const` — Shape-Checked Immutable Config

Combine `as const` for deep immutability with `satisfies` for shape validation:

```ts
type Routes = Record<string, `/${string}`>;

const routes = {
  home:    "/",
  about:   "/about",
  contact: "/contact",
} as const satisfies Routes;

// routes.home is type "/" (literal) — inference preserved
// TypeScript also validated every value starts with "/"
```

This pattern is the modern standard for config objects, feature flags,
and route maps in production TypeScript (TS 4.9+).

---

## `satisfies` Operator (TS 4.9+)

`satisfies` validates that an object matches a type **while preserving
the inferred literal types** of its values. Useful when you want both
type checking and full inference.

```ts
type Colors = "red" | "green" | "blue";
type RGB    = [number, number, number];

// Without satisfies: palette is typed as Record<Colors, string | RGB>
// — you lose the specific type of each value
const palette = {
  red:   [255, 0, 0],
  green: "#00ff00",
  blue:  [0, 0, 255],
} satisfies Record<Colors, string | RGB>;

// TypeScript still knows the exact type of each value:
palette.green.toUpperCase(); // OK — inferred as string, not string | RGB
palette.red[0];              // OK — inferred as [number, number, number]

// And it catches mistakes:
const bad = {
  red:   [255, 0, 0],
  green: "#00ff00",
  bleu:  [0, 0, 255],  // Error — "bleu" is not a key of Colors
} satisfies Record<Colors, string | RGB>;
```

### `satisfies` vs type annotation

```ts
// Type annotation — values are widened to Record<Colors, string | RGB>
const a: Record<Colors, string | RGB> = { red: [255,0,0], green: "#00ff00", blue: [0,0,255] };
a.green.toUpperCase(); // Error — type is string | RGB, not string

// satisfies — values keep their inferred type
const b = { red: [255,0,0], green: "#00ff00", blue: [0,0,255] } satisfies Record<Colors, string | RGB>;
b.green.toUpperCase(); // OK — inferred as string
```

> **When to use which:**
> - `: Type` annotation — when you want to constrain the variable to that type permanently (consumers see `Type`)
> - `satisfies Type` — when you want type-checking but want consumers to see the narrow inferred type
> - `as const satisfies Type` — when you want both deep immutability AND shape validation

---

## `accessor` Auto-Accessors (TS 4.9+ / ES2022 Decorators)

The `accessor` keyword declares a property that is automatically backed
by a hidden `get`/`set` pair. Useful with decorators and class-based
state management.

```ts
class Reactive {
  accessor count = 0;
  // Desugars to:
  // #__count = 0;
  // get count()      { return this.#__count; }
  // set count(value)  { this.#__count = value; }
}

const r = new Reactive();
r.count;      // 0 — calls getter
r.count = 5;  // calls setter
```

Auto-accessors are most useful when combined with TC39 standard decorators
(TS 5.0+), which can intercept the get/set to add reactivity, validation,
or logging. If you don't need decorator interception, prefer plain fields.

---

## Visualization

```mermaid
flowchart TD
    OBJ["Object Type"] --> NP["Named Properties\nid: string\nname: string"]
    OBJ --> OP["Optional Properties\ntimeout?: number"]
    OBJ --> RO["Readonly Properties\nreadonly host: string"]
    OBJ --> IS["Index Signature\n[key: string]: number"]
    OBJ --> AC["accessor keyword\nauto get/set pair"]

    NP  --> REC["Record&lt;K, V&gt;\nkeys from union K"]
    IS  --> REC
    OBJ --> SAT["satisfies / as const\nvalidate shape +\nkeep inferred types"]
```

```
Shape summary:

{ id: number; name: string }        ← named, required
{ id: number; name?: string }       ← name is optional (string | undefined)
{ readonly id: number }             ← id cannot be reassigned
{ [key: string]: number }           ← any string key, value must be number
Record<"a" | "b", number>           ← exactly keys "a" and "b", both number
{ ... } satisfies SomeType          ← type-checked but inference preserved
{ ... } as const                    ← deeply readonly + literal types
{ ... } as const satisfies SomeType ← both: shape-checked + immutable + literal
accessor count = 0                  ← auto get/set, decorator-friendly (TS 4.9+)
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Accessing a missing property | Returns `undefined` at runtime — TypeScript errors only if the type doesn't include `undefined` |
| `readonly` on array reference | Prevents reassignment of the array variable, NOT mutation of its contents — use `readonly T[]` for that |
| `as const` on non-literal | `as const` only works on literal expressions (object literals, array literals, string/number/boolean literals). You cannot write `someVariable as const` |
| Index signature + named property type mismatch | Named properties must be assignable to the index signature value type — otherwise compile error |
| `noUncheckedIndexedAccess: true` | Index access returns `T \| undefined` — you must handle the `undefined` case explicitly |
| `satisfies` vs `:` annotation | `:` widens types to the annotation. `satisfies` checks shape but preserves narrow inferred types |
| `as const satisfies` order | Must be `as const satisfies Type` — the reverse is a syntax error |
| `accessor` without decorators | Works but provides no benefit over plain fields — only useful when decorators intercept the auto-generated get/set |

### `{}` vs `object` vs `Record<string, unknown>`

These three are often confused. They are **not interchangeable**:

| Type | What it accepts | Use when |
|------|----------------|----------|
| `{}` | **Everything** except `null` and `undefined` — including `string`, `number`, `boolean`. Almost never what you want | Avoid in application code. Appears in library typings |
| `object` | Any non-primitive — objects, arrays, functions, class instances. Does NOT accept `string`, `number`, etc. | You need "some object, I don't know the shape" |
| `Record<string, unknown>` | Any object with string keys and unknown values. Forces callers to narrow values before use | Generic data bag / parsed JSON / unknown-shape config |

```ts
const a: {} = "hello";                      // ✅ — {} accepts primitives!
const b: object = "hello";                  // ❌ — object rejects primitives
const c: Record<string, unknown> = "hello"; // ❌ — must be an object

// Prefer this hierarchy:
// Known shape → interface or type alias
// Unknown object → Record<string, unknown>
// Unknown value → unknown
// Never use {} as a parameter type in application code
```

---

References checked via TypeScript 5.8 official handbook, TS 4.9 release notes (`satisfies`, auto-accessors), and TS 5.0 release notes (`const` type params / standard decorators).