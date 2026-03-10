---
topic: access-modifiers
complexity: medium
updated: 2025-07-27
typescript: "5.8+"
---

# 04 — Access Modifiers

> **Access modifiers control what is visible, what is mutable, and what is unreachable.**
> This is the enforcement mechanism behind encapsulation.

---

## The Four Modifiers at a Glance

```ts
class Example {
  public    visible = 1;   // accessible everywhere (default)
  protected internal = 2;  // accessible in this class + subclasses
  private   soft = 3;      // TypeScript-only, erased at runtime
  #hard = 4;               // ES private — runtime enforced, truly hidden
}
```

```
Modifier     │ Same class │ Subclass │ Outside │ Runtime enforced?
─────────────┼────────────┼──────────┼─────────┼──────────────────
public       │     ✓      │    ✓     │    ✓    │ —
protected    │     ✓      │    ✓     │    ✗    │ No (TS only)
private      │     ✓      │    ✗     │    ✗    │ No (TS only)
# (ES priv)  │     ✓      │    ✗     │    ✗    │ Yes
```

---

## `public` — Default

Everything is `public` unless you say otherwise.
No annotation needed — but you can write it explicitly for clarity.

```ts
class User {
  public name: string;       // explicit
  email: string;             // also public — implicit

  constructor(name: string, email: string) {
    this.name  = name;
    this.email = email;
  }
}

const u = new User("Alice", "alice@example.com");
u.name;   // ✓ accessible
u.email;  // ✓ accessible
```

---

## `private` — Soft Privacy (TypeScript Only)

`private` is a **compile-time** restriction only.
The emitted JavaScript has no trace of it — it can be bypassed at runtime.

```ts
class BankAccount {
  private balance: number;

  constructor(initial: number) {
    this.balance = initial;
  }

  deposit(amount: number): void {
    this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
}

const acc = new BankAccount(100);
acc.balance;           // ✗ TypeScript error
(acc as any).balance;  // ✓ works at runtime — private is erased
```

`private` is useful for communicating intent and catching mistakes during
development. It is **not** a security boundary.

### Bracket Notation Escape Hatch

TypeScript's `private` also allows access via **bracket notation** during
type checking — this is intentional, to support patterns like unit testing:

```ts
class Secret {
  private key = "abc-123";
}

const s = new Secret();
s.key;        // ✗ Error — direct access blocked
s["key"];     // ✅ OK — bracket notation bypasses private check
```

This is another reason `private` is "soft" — if you need true encapsulation,
use `#` fields instead.

### Cross-Instance `private` Access

TypeScript (like Java, C#, and C++) allows instances of the **same class**
to access each other's `private` members:

```ts
class Wallet {
  private balance: number;

  constructor(initial: number) {
    this.balance = initial;
  }

  hasMoreThan(other: Wallet): boolean {
    // ✅ Accessing other.balance — same class, allowed
    return this.balance > other.balance;
  }
}

const a = new Wallet(100);
const b = new Wallet(50);
a.hasMoreThan(b); // true
```

This is a deliberate design choice — `private` restricts access by **class**,
not by **instance**. The same applies to `#` fields.

---

## `#` ES Private Fields — Hard Privacy (Runtime Enforced)

`#field` is part of the ECMAScript specification (ES2022).
The JavaScript runtime itself enforces the restriction — not just the compiler.

```ts
class BankAccount {
  #balance: number;

  constructor(initial: number) {
    this.#balance = initial;
  }

  deposit(amount: number): void {
    this.#balance += amount;
  }

  getBalance(): number {
    return this.#balance;
  }
}

const acc = new BankAccount(100);
acc.#balance;            // ✗ TypeScript error
(acc as any).#balance;   // ✗ SyntaxError at runtime — truly inaccessible
(acc as any)["#balance"]; // undefined — the bracket key "#balance" is NOT the same as the private #balance
```

### `#` Fields Under the Hood — WeakMap Polyfill

When compiling to `target < ES2021`, TypeScript uses a `WeakMap` to emulate
`#` private fields. The emitted code looks roughly like:

```ts
// TypeScript source
class Dog {
  #name: string;
  constructor(name: string) { this.#name = name; }
}

// Compiled output (target ES2020 or below)
var _Dog_name;
class Dog {
  constructor(name) {
    _Dog_name.set(this, void 0);
    _Dog_name.set(this, name);
  }
}
_Dog_name = new WeakMap();
```

With `target: "ESNext"` (as in this repo), the `#` syntax is emitted natively
and there is **no WeakMap overhead**. If you change your target, be aware of
the runtime cost.

### Why `#` Is the Right Default for Truly Private State

```ts
class LRUCache<K, V> {
  readonly #map: Map<K, V>;  // impossible to corrupt from outside
  readonly #head: Node<K, V>;
  readonly #tail: Node<K, V>;

  // The Map and linked list MUST stay in sync.
  // #private makes it structurally impossible to break this invariant.
}
```

If the invariant breaks, the cache is corrupted. `#` means no external code —
not even via `as any` — can touch the internals.

---

## `protected` — For Subclasses

`protected` is like `private` but also accessible in classes that extend
this one. Used for internal helpers that subclasses need to override.

```ts
class Logger {
  protected format(msg: string): string {
    return `[${new Date().toISOString()}] ${msg}`;
  }

  log(msg: string): void {
    console.log(this.format(msg));
  }
}

class PrefixLogger extends Logger {
  constructor(private prefix: string) {
    super();
  }

  protected override format(msg: string): string {
    return super.format(`[${this.prefix}] ${msg}`);
  }
}

const logger = new PrefixLogger("AUTH");
logger.log("login");
// [2025-01-01T00:00:00.000Z] [AUTH] login

logger.format("x"); // ✗ Error — protected, not accessible outside class hierarchy
```

---

## `readonly` — Immutability After Construction

`readonly` is not an access modifier in the traditional sense, but it works
alongside them to prevent reassignment after the field is initialized.

```ts
class Config {
  readonly host: string;
  readonly port: number;

  constructor(host: string, port: number) {
    this.host = host; // ✓ allowed in constructor
    this.port = port;
  }

  update(): void {
    this.host = "other"; // ✗ Error — cannot reassign readonly
  }
}

const cfg = new Config("localhost", 3000);
cfg.host = "other"; // ✗ Error — cannot reassign readonly
```

Combine with `#` for the strongest encapsulation:

```ts
class Token {
  readonly #value: string; // set once, never reassigned, never reachable

  constructor(value: string) {
    this.#value = value;
  }

  toString(): string {
    return `Bearer ${this.#value}`;
  }
}
```

---

## `private` vs `#` — Side-by-Side Comparison

```ts
class A {
  private x = 1;
  #y = 2;
}

const a = new A();

// TypeScript compile-time — both error:
a.x;  // Error: Property 'x' is private
a.#y; // Error: Property '#y' is not accessible outside class 'A'

// JavaScript runtime — different story:
(a as any).x;        // 1        ← private is gone in JS output
(a as any)["#y"];    // undefined ← # field is truly hidden
(a as any).#y;       // SyntaxError ← can't even reference it
```

| Question | `private` | `#` |
|---|---|---|
| Caught at compile time? | ✓ | ✓ |
| Caught at runtime? | ✗ | ✓ |
| Bypassable with `as any`? | ✓ yes | ✗ no |
| Bypassable with bracket notation? | ✓ `s["key"]` works | ✗ no |
| Cross-instance access (same class)? | ✓ | ✓ |
| Works in subclass? | ✗ | ✗ |
| Inherited by subclass? | ✗ | ✗ |
| Named same as parent's field in subclass? | ✗ (conflict) | ✓ (no conflict, separate field) |
| Runtime cost (target ESNext) | none (erased) | none (native) |
| Runtime cost (target < ES2021) | none (erased) | WeakMap per field |

---

## Visualization

```mermaid
flowchart TD
    EXT["External Code"]
    SUB["Subclass"]
    CLS["Class Internals"]

    EXT -->|public| CLS
    EXT -. "private ✗" .-> CLS
    EXT -. "# ✗ runtime" .-> CLS
    EXT -. "protected ✗" .-> CLS

    SUB -->|public| CLS
    SUB -->|protected| CLS
    SUB -. "private ✗" .-> CLS
    SUB -. "# ✗" .-> CLS

    style EXT fill:#7f1d1d,color:#fef2f2
    style SUB fill:#1e3a5f,color:#eff6ff
    style CLS fill:#14532d,color:#f0fdf4
```

```
Visibility walls:

public    ──── no wall ────────── anyone
protected ──── wall for outside ─ class + subclasses only
private   ──── soft wall ──────── class only (TS compile check)
#private  ──── hard wall ──────── class only (JS runtime check)
```

---

## When to Use Which

| Scenario | Use |
|---|---|
| Public API — meant to be used from outside | `public` (or omit — it's the default) |
| Internal implementation detail | `#private` |
| Internal helper a subclass needs to override | `protected` |
| You only need TS-level protection (no `as any` risk) | `private` |
| Field must never be reassigned after construction | `readonly` |
| Maximum hardening (set once, truly hidden) | `readonly #field` |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Subclass re-declares `#field` with same name | Allowed — `#` fields are scoped per class, no conflict. Each class holds its own private slot |
| `private` field accessed via `as any` | Compiles and runs — `private` is erased in output JS |
| `private` field accessed via bracket notation | `s["key"]` compiles and runs — TypeScript intentionally allows this as an escape hatch |
| `#` field accessed via `(obj as any)["#field"]` | `undefined` — the bracket key `"#field"` is not the same as the private `#field` |
| Cross-instance `private` / `#` access | Both allow `other.field` within the **same class** — privacy is per-class, not per-instance |
| `protected` accessed from outside the hierarchy | TypeScript compile error |
| `protected` member exposed by subclass | A subclass can re-declare a `protected` member as `public` — intentional by design |
| Cross-hierarchy `protected` access | `Derived1` cannot access `protected` members of a sibling `Derived2` even if they share the same base class — TypeScript error |
| `readonly` on an array | Reference is frozen, array contents are still mutable — use `readonly T[]` to freeze both |
| `private` in constructor parameter shorthand | `constructor(private x: number)` — declares, assigns, and hides in one line |
| `#` field with `target < ES2021` | Compiled to a `WeakMap` — slight runtime overhead. With `target: "ESNext"`, emitted natively |
| `#` field in `JSON.stringify()` | Private `#` fields are **not** enumerable and **not** included in `JSON.stringify()` output — you must expose them via a `toJSON()` method |

---

References checked via TypeScript 5.8 official handbook (Member Visibility section) for cross-instance access, bracket notation escape hatch, cross-hierarchy `protected` rules, and WeakMap polyfill behaviour.