---
topic: static-members
complexity: simple
updated: 2025-07-27
typescript: "5.8+"
---

# 06 — Static Members

> **Static members belong to the class itself — not to any instance.**
> One copy, shared across all usage. No `new` required.

---

## Instance vs Static — The Core Difference

```ts
class Counter {
  // instance field — each instance gets its own copy
  count = 0;

  // static field — one copy, shared by all
  static total = 0;

  increment(): void {
    this.count++;
    Counter.total++;
  }
}

const c1 = new Counter();
const c2 = new Counter();

c1.increment();
c1.increment();
c2.increment();

c1.count;     // 2   — c1's own counter
c2.count;     // 1   — c2's own counter
Counter.total; // 3  — shared across all instances
```

---

## Static Fields

Declared with `static`. Accessed via the **class name**, not `this`.

```ts
class Config {
  static readonly VERSION  = "2.1.0";
  static readonly BASE_URL = "https://api.example.com";
  static requestTimeout    = 5000; // mutable static
}

Config.VERSION;        // "2.1.0"
Config.BASE_URL;       // "https://api.example.com"
Config.requestTimeout; // 5000
Config.requestTimeout = 10_000; // update globally
```

`static readonly` is the idiomatic way to define **app-wide constants**
that belong to a class namespace rather than a module export.

> **Prefer top-level `export const` for simple constants.**
> Use `static readonly` only when the constant is semantically tied to the class (e.g., `Color.BLACK`, `HttpStatus.OK`).

---

## Static Methods

Static methods are called on the class, not on an instance.
They have no access to `this` (instance state) — only to other `static` members.

```ts
class MathUtils {
  static clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  static randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}

MathUtils.clamp(15, 0, 10); // 10
MathUtils.lerp(0, 100, 0.5); // 50
MathUtils.randomInt(1, 6);   // 1–6
```

No `new MathUtils()` needed — these are stateless utilities grouped under a namespace.

> **In modern TypeScript, prefer standalone exported functions over static-method utility classes.**
> `export const clamp = (...)` is simpler, tree-shakeable, and doesn't require a class wrapper.
> Use static methods when the methods logically belong to a class that also has instances or state.

---

## Static Factory Methods

The most common use of `static` methods in production:
a **named constructor** that validates, transforms, or selects
the right instance to return.

```ts
class Color {
  private constructor(
    readonly r: number,
    readonly g: number,
    readonly b: number,
  ) {}

  // Named constructors — clearer than overloaded constructors
  static fromRGB(r: number, g: number, b: number): Color {
    if ([r, g, b].some(v => v < 0 || v > 255)) {
      throw new RangeError("RGB values must be 0–255");
    }
    return new Color(r, g, b);
  }

  static fromHex(hex: string): Color {
    const n = parseInt(hex.replace("#", ""), 16);
    return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }

  static readonly BLACK = new Color(0, 0, 0);
  static readonly WHITE = new Color(255, 255, 255);

  toString(): string {
    return `rgb(${this.r}, ${this.g}, ${this.b})`;
  }
}

Color.fromRGB(255, 0, 0).toString(); // "rgb(255, 0, 0)"
Color.fromHex("#00ff00").toString(); // "rgb(0, 255, 0)"
Color.BLACK.toString();              // "rgb(0, 0, 0)"
```

Notice `private constructor` — this forces all callers to use the named
factory methods. You can never do `new Color(...)` from outside.

---

## Static + `#private` — Singleton Pattern

Singletons ensure only one instance ever exists.
Static `#private` field holds the single instance.

```ts
class AppConfig {
  static #instance: AppConfig | null = null;

  readonly #settings: Map<string, string>;

  private constructor() {
    this.#settings = new Map();
  }

  static getInstance(): AppConfig {
    if (AppConfig.#instance === null) {
      AppConfig.#instance = new AppConfig();
    }
    return AppConfig.#instance;
  }

  set(key: string, value: string): void {
    this.#settings.set(key, value);
  }

  get(key: string): string | undefined {
    return this.#settings.get(key);
  }
}

const cfg1 = AppConfig.getInstance();
const cfg2 = AppConfig.getInstance();

cfg1 === cfg2; // true — same instance
cfg1.set("theme", "dark");
cfg2.get("theme"); // "dark" — same object
```

---

## Static Initializer Blocks (ES2022)

For complex static initialization that needs multiple steps or try/catch:

```ts
class DatabasePool {
  static readonly maxConnections: number;
  static readonly connectionString: string;

  static {
    const env = process.env["DATABASE_URL"];
    if (!env) throw new Error("DATABASE_URL is required");
    DatabasePool.connectionString = env;
    DatabasePool.maxConnections = parseInt(process.env["DB_MAX_CONN"] ?? "10", 10);
  }
}
```

Static blocks run once when the class is first evaluated — before any
instance is created. A class can have **multiple** static blocks — they execute in source order.

```ts
class Registry {
  static readonly #entries = new Map<string, string>();
  static readonly size: number;

  static {
    // Block 1 — populate entries
    Registry.#entries.set("default", "/");
    Registry.#entries.set("admin", "/admin");
  }

  static {
    // Block 2 — derive computed statics from block 1's results
    Registry.size = Registry.#entries.size;
  }

  static get(key: string): string | undefined {
    return Registry.#entries.get(key);
  }
}

Registry.size;          // 2
Registry.get("admin");  // "/admin"
```

Static blocks can access `#private` static fields of the same class — this is one of their
key advantages over standalone initialization code outside the class body.

---

## Visualization

```mermaid
flowchart TD
    CLS["Class (Counter)"]
    SF["static total = 0\n(one shared copy)"]
    I1["instance c1\n count: 0"]
    I2["instance c2\n count: 0"]

    CLS --> SF
    CLS -->|new| I1
    CLS -->|new| I2

    I1 -->|increment| SF
    I2 -->|increment| SF

    style CLS fill:#1e3a5f,color:#eff6ff
    style SF  fill:#7f1d1d,color:#fef2f2
    style I1  fill:#14532d,color:#f0fdf4
    style I2  fill:#14532d,color:#f0fdf4
```

```
                   Class
                ┌──────────────────────┐
                │ static total = 0     │◄── shared, one copy
                │ static VERSION = "1" │
                └──────────┬───────────┘
                           │ new
              ┌────────────┼────────────┐
              ▼            ▼            ▼
          instance 1   instance 2   instance 3
          count: 2     count: 1     count: 0
                (each has its own count)
```

---

## `this` in Static Methods — Refers to the Class

Inside a static method, `this` is the **class itself** (or the subclass if called from one).
This enables polymorphic factory methods:

```ts
class Base {
  static create(): InstanceType<typeof Base> {
    return new this();
  }

  describe(): string {
    return `I am a ${this.constructor.name}`;
  }
}

class Child extends Base {
  readonly extra = true;
}

const b = Base.create();   // Base instance
const c = Child.create();  // Child instance — `this` is Child
c.describe();              // "I am a Child"
```

> **Caveat:** `this` typing in static methods requires care.
> TypeScript infers `this` as `typeof Base`, not `typeof Child`.
> If you need the return type to narrow per subclass, use `this is` patterns
> or explicit generic signatures.

---

## When to Use Static

| Use static when | Avoid static when |
|---|---|
| The value/behavior is **class-level**, not per-instance | The behavior depends on instance state |
| Named constructors / factory methods | You need polymorphism (static methods don't override cleanly across deep chains) |
| App-wide constants belonging to a type | The data should be configurable per instance |
| Singleton pattern | Testability matters — singletons are hard to reset between tests |
| Utility functions grouped under a namespace | The functions are generic enough to be plain module exports — prefer `export function` |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Accessing `this` inside a static method | `this` refers to the **class** (not an instance) — `this.staticField` works, `this.instanceField` does not |
| Static field in a subclass | Subclass gets its own copy — `Child.total` and `Parent.total` are independent |
| `static readonly` mutation attempt | TypeScript error at compile time |
| Static initializer throws | The entire module fails to load — wrap in try/catch if the source is unreliable |
| Singleton in tests | Static `#instance` persists between tests — always provide a `static reset()` method for test teardown |
| Reserved static names | `name`, `length`, `call`, `apply`, `bind`, and `prototype` cannot be used as static member names — they conflict with built-in `Function` prototype properties. TypeScript emits error `2699` |
| Static field in a generic class | `static` members **cannot** reference the class's type parameter `T` — `T` is per-instance, `static` is per-class. Use a generic static method instead: `static foo<U>(x: U): U` |
| Module-scoped alternative | For constants or pure functions, a top-level `export const` / `export function` is simpler, tree-shakeable, and does not require a class. Reserve `static` for members that genuinely belong to the class |

---

References checked via TypeScript 5.x official handbook (typescriptlang.org) for static blocks (TS 4.4+), reserved static names, and static `this` typing behaviour.