---
topic: getters-setters
complexity: simple
updated: 2025-07-27
typescript: "5.8+"
---

# 05 — Getters & Setters

> **Getters and setters let you expose computed values and validate writes — while looking like plain field access from the outside.**

---

## The Problem They Solve

Without getters/setters, you face a choice:

```ts
class Circle {
  radius: number; // public — anyone can set it to -1
}

const c = new Circle();
c.radius = -5; // nothing stops this — invalid state
```

You could make it `private` and add `getRadius()` / `setRadius()` methods —
but that forces callers to write `c.getRadius()` instead of `c.radius`.

Getters and setters give you **the control of a method with the syntax of a field**.

---

## Basic Syntax

```ts
class Circle {
  #radius: number;

  constructor(radius: number) {
    this.#radius = radius;
  }

  // getter — called when you read circle.radius
  get radius(): number {
    return this.#radius;
  }

  // setter — called when you write circle.radius = x
  set radius(value: number) {
    if (value < 0) throw new RangeError("Radius cannot be negative");
    this.#radius = value;
  }
}

const c = new Circle(5);

c.radius;       // 5   — calls getter
c.radius = 10;  // OK  — calls setter, value is valid
c.radius = -1;  // throws RangeError — setter rejects invalid value
```

From the outside it looks like a plain property.
The getter and setter run silently on every read and write.

---

## Getter Without Setter — Computed / Derived Values

A getter with no setter creates an **effectively read-only** computed property.
Use this when a value is derived from other state.

```ts
class Rectangle {
  constructor(
    private width: number,
    private height: number,
  ) {}

  get area(): number {
    return this.width * this.height;
  }

  get perimeter(): number {
    return 2 * (this.width + this.height);
  }

  get isSquare(): boolean {
    return this.width === this.height;
  }
}

const r = new Rectangle(4, 5);
r.area;       // 20   — computed on every read
r.perimeter;  // 18
r.isSquare;   // false

r.area = 100; // Error — no setter defined
```

---

## Getter That Caches (Lazy Computation)

If a getter is expensive, compute once and cache the result.

```ts
class DataSet {
  readonly #values: readonly number[];
  #cachedMean: number | null = null;

  constructor(values: readonly number[]) {
    this.#values = values;
  }

  get mean(): number {
    if (this.#cachedMean === null) {
      const sum = this.#values.reduce((a, b) => a + b, 0);
      this.#cachedMean = sum / this.#values.length;
    }
    return this.#cachedMean;
  }
}

const ds = new DataSet([1, 2, 3, 4, 5]);
ds.mean; // computed: 3
ds.mean; // cached: 3 — no recalculation
```

---

## Setter With Transformation

Setters can transform the input before storing it.

```ts
class User {
  #email: string = "";

  get email(): string {
    return this.#email;
  }

  set email(value: string) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed.includes("@")) {
      throw new Error(`Invalid email: ${value}`);
    }
    this.#email = trimmed;
  }
}

const u = new User();
u.email = "  Alice@EXAMPLE.COM  ";
u.email; // "alice@example.com" — trimmed and lowercased
```

---

## `accessor` Auto-Accessors (TS 4.9+ / ES Decorators)

The `accessor` keyword declares a property that is automatically backed by
a hidden `#private` field with a generated `get`/`set` pair. It desugars at
the class level — no manual boilerplate needed.

```ts
class Counter {
  accessor count = 0;
  // Desugars to:
  // #__count = 0;
  // get count()       { return this.#__count; }
  // set count(value)  { this.#__count = value; }

  increment(): void {
    this.count++;
  }
}

const c = new Counter();
c.count;      // 0 — calls the generated getter
c.count = 5;  // calls the generated setter
c.increment();
c.count;      // 6
```

### Why `accessor` Exists

Auto-accessors are designed to work with **TC39 standard decorators** (TS 5.0+).
A decorator can intercept the auto-generated `get`/`set` to add reactivity,
validation, logging, or observable behaviour — without the class author writing
explicit getter/setter code.

```ts
// Conceptual decorator example (TC39 stage 3 decorators)
function observable<T>(
  _target: ClassAccessorDecoratorTarget<unknown, T>,
  context: ClassAccessorDecoratorContext,
): ClassAccessorDecoratorResult<unknown, T> {
  return {
    set(value: T) {
      console.log(`${String(context.name)} changed to`, value);
      _target.set.call(this, value);
    },
  };
}

class Settings {
  @observable accessor theme = "dark";
}

const s = new Settings();
s.theme = "light"; // logs: "theme changed to light"
```

**When to use `accessor`:**
- You plan to attach standard decorators that need `get`/`set` interception
- You want a field that can later gain getter/setter logic without changing the public API

**When NOT to use `accessor`:**
- You have no decorators — a plain field is simpler and equivalent
- You need custom getter-only (computed) or setter-only (write-gate) behaviour — use explicit `get`/`set`

---

## Getter for Exposing Private State Safely

A common pattern: store data in a `#private` field,
expose a read-only view via a getter.
Never expose a mutable reference directly.

```ts
class Stack<T> {
  readonly #items: T[] = [];

  push(value: T): void {
    this.#items.push(value);
  }

  pop(): T | undefined {
    return this.#items.pop();
  }

  get size(): number {
    return this.#items.length;
  }

  get isEmpty(): boolean {
    return this.#items.length === 0;
  }

  // Safe snapshot — returns a copy, not the internal array
  get items(): readonly T[] {
    return [...this.#items];
  }
}

const s = new Stack<number>();
s.push(1);
s.push(2);

s.size;    // 2
s.isEmpty; // false
s.items;   // [1, 2] — copy, mutating it won't affect the stack
```

---

## Visualization

```mermaid
flowchart LR
    EXT["External Code\nc.radius"]
    G["get radius()\nreturn #radius"]
    S["set radius(v)\nvalidate → store"]
    F["#radius\n(private field)"]

    EXT -->|read| G --> F
    EXT -->|write| S --> F

    style F fill:#1e3a5f,color:#eff6ff
    style G fill:#14532d,color:#f0fdf4
    style S fill:#7f1d1d,color:#fef2f2
```

```
From outside:     c.radius        c.radius = 10
                      ↓                 ↓
Internally:     get radius()    set radius(10)
                  return #r       validate → #r = 10
```

---

## Getter as a Type Guard (`this is Type`)

A getter (or method) can act as a **type guard** using the `this is Type`
return type. This narrows the instance type in conditional checks.

```ts
class Box<T> {
  value?: T;

  get hasValue(): this is { value: T } {
    return this.value !== undefined;
  }
}

const box = new Box<string>();
box.value = "hello";

if (box.hasValue) {
  // box.value is narrowed to `string` — no `undefined`
  console.log(box.value.toUpperCase()); // "HELLO"
}
```

This pattern is useful for lazy-loaded resources, optional state containers,
and form fields where "has value" should narrow the type for downstream code.

---

## Different Types for Getter and Setter (TS 4.3+)

Since TypeScript 4.3, getters and setters can have **different types**.
The setter can accept a wider type that gets normalized before storage.

```ts
class Temperature {
  #celsius: number;

  constructor(celsius: number) {
    this.#celsius = celsius;
  }

  // getter returns number
  get value(): number {
    return this.#celsius;
  }

  // setter accepts string | number — wider than the getter
  set value(input: string | number) {
    const n = typeof input === "string" ? parseFloat(input) : input;
    if (Number.isNaN(n)) throw new RangeError("Invalid temperature");
    this.#celsius = n;
  }
}

const t = new Temperature(20);
t.value;        // 20  — type: number (getter)
t.value = 25;   // OK  — number accepted
t.value = "30"; // OK  — string accepted, parsed to 30
t.value;        // 30  — type: number (getter always returns number)
```

This is especially useful for APIs where you want to accept flexible
input but always return a normalized type.

---

## Getter vs Plain Method — When to Use Each

```ts
class Order {
  #items: OrderItem[] = [];

  // ✅ getter — value derived from state, no side effects, no params
  get total(): number {
    return this.#items.reduce((sum, item) => sum + item.price, 0);
  }

  // ✅ method — takes parameters
  itemsByCategory(category: string): OrderItem[] {
    return this.#items.filter(i => i.category === category);
  }

  // ❌ getter — has a side effect (logging). Use a method instead.
  get totalWithLog(): number {
    console.log("computing total"); // side effect in getter = bad
    return this.#items.reduce((sum, item) => sum + item.price, 0);
  }
}
```

| Use `get` when | Use a method when |
|---|---|
| Value is derived from existing state | The operation needs parameters |
| No side effects | The operation has side effects |
| Semantically a "property" to callers | Semantically an "action" or "query" |
| Cheap or cached computation | Expensive, needs explicit call site |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Getter only (no setter) | Assigning is a **TypeScript error** — but in JS it silently fails unless in strict mode. TypeScript automatically marks the property as `readonly` |
| Setter only (no getter) | Reading returns `undefined` — almost always a design mistake |
| Setter type inference | If the setter parameter has no explicit type annotation, TS infers it from the getter's return type |
| Infinite loop in getter | A getter that reads its own computed property causes a stack overflow — ensure it reads the raw `#field`, not itself |
| Getter on an interface | Interfaces can declare `readonly` properties — any implementing class can satisfy with a getter |
| `Object.keys()` on getters | Getters defined in a class body live on the **prototype**, not the instance — they do NOT appear in `Object.keys(instance)` (which only lists own enumerable properties). Use `Object.getOwnPropertyDescriptor(Class.prototype, 'prop')` to inspect them |
| `for...in` / `JSON.stringify()` | Prototype getters are **not enumerable** by default — they won't appear in `for...in` loops or `JSON.stringify()` output. If you need serialization, implement a `toJSON()` method |
| Different getter/setter types | Supported since TS 4.3 — setter can accept a wider type than what the getter returns |
| Getter vs `readonly` field | Both prevent external mutation. Getter runs logic on every access; `readonly` is a static value set once. Getter has a tiny runtime cost per read |
| `accessor` keyword | Auto-generates a `get`/`set` pair backed by a hidden `#` field. Only useful when combined with TC39 decorators (TS 5.0+) |
| `accessor` in `Object.keys()` | Same as manual getters — lives on the prototype, not the instance. Not enumerable by default |
| `this is Type` in getter | A getter can be a type guard — return type `this is { value: T }` narrows the instance type after a truthy check |

---

References checked via TypeScript 5.8 official handbook (Getters/Setters, accessor keyword), TS 4.3 release notes (different get/set types), TS 4.9 release notes (auto-accessors), and TS 5.5 release notes (this-based type guards).