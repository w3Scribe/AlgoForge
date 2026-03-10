---
topic: classes-basics
complexity: simple
updated: 2025-07-27
typescript: "5.8+"
---

# 03 — Classes Basics

> **A class is a blueprint. An instance is the real object built from it.**
> Every data structure in this repo — Stack, Queue, LRUCache — is a class.

---

## Class → Instance

```ts
class User {
  name: string;
  age: number;

  constructor(name: string, age: number) {
    this.name = name;
    this.age = age;
  }

  greet(): string {
    return `Hi, I'm ${this.name}`;
  }
}

const alice = new User("Alice", 30);
const bob   = new User("Bob",   25);

alice.greet(); // "Hi, I'm Alice"
bob.greet();   // "Hi, I'm Bob"
```

`new User(...)` runs the constructor and returns a fresh, independent instance.
`alice` and `bob` share no state — changing one never affects the other.

---

## `this` Keyword

Inside any method, `this` refers to the **specific instance** the method was called on.

```ts
class Counter {
  count = 0;

  increment(): void { this.count++; }
  reset(): void     { this.count = 0; }
}

const c1 = new Counter();
const c2 = new Counter();

c1.increment();
c1.increment();

c1.count; // 2  — c1's own state
c2.count; // 0  — c2 untouched
```

### `this` loses context in callbacks

```ts
class Timer {
  seconds = 0;

  // ❌ regular method — `this` is undefined when passed as callback
  tickBad(): void  { this.seconds++; }

  // ✅ arrow function property — `this` is always the instance
  tick = (): void => { this.seconds++; };
}

const t = new Timer();
setInterval(t.tick, 1000);    // works — arrow captures `this`
setInterval(t.tickBad, 1000); // runtime error — `this` is undefined
```

**Rule:** Use arrow function properties (`method = () => {}`) when a method
will be passed as a callback or event handler.

---

## Parameter Properties (Shorthand)

TypeScript lets you declare and assign fields directly in the constructor signature.
This is the idiomatic TypeScript style — eliminates boilerplate.

```ts
// Verbose (manual assignment)
class PointVerbose {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}
```

```ts
// Idiomatic TypeScript — parameter properties (same result, less code)
class Point {
  constructor(
    readonly x: number,
    readonly y: number,
  ) {}

  distanceTo(other: Point): number {
    return Math.sqrt((this.x - other.x) ** 2 + (this.y - other.y) ** 2);
  }
}

const p1 = new Point(0, 0);
const p2 = new Point(3, 4);
p1.distanceTo(p2); // 5
```

Adding a visibility modifier (`public`, `private`, `protected`) or `readonly` to a constructor parameter automatically:
1. Declares the field on the class
2. Assigns `this.field = param` in the constructor

---

## Field Initializers

Fields can have default values set at declaration — no constructor needed for simple cases.

```ts
class Config {
  host    = "localhost";  // default
  port    = 3000;         // default
  debug   = false;        // default
  retries = 3;

  constructor(overrides?: Partial<Config>) {
    if (overrides) {
      if (overrides.host    !== undefined) this.host    = overrides.host;
      if (overrides.port    !== undefined) this.port    = overrides.port;
      if (overrides.debug   !== undefined) this.debug   = overrides.debug;
      if (overrides.retries !== undefined) this.retries = overrides.retries;
    }
  }
}

const cfg = new Config({ port: 8080 });
cfg.host;  // "localhost"
cfg.port;  // 8080
```

> **Note:** avoid `Object.assign(this, overrides)` — it bypasses `readonly` checks
> and lets unrelated properties slip through. Explicit assignment is safer under strict mode.

### Definite assignment assertion `!`

When TypeScript cannot prove a field is always assigned in the constructor
(e.g. assigned in a helper method), use `!` to suppress the error:

```ts
class Service {
  db!: Database; // assigned in init(), not constructor

  async init(): Promise<void> {
    this.db = await Database.connect();
  }
}
```

Use sparingly — it disables the null check. Prefer initializing in the constructor.

### `declare` — Type-Only Field Re-declarations

When `target >= ES2022` (or `useDefineForClassFields: true`), class fields are
initialized **after** the parent constructor completes. This means a child field
declaration will **overwrite** anything the parent set — even with `undefined`.

Use `declare` to re-declare a field with a narrower type without emitting any
JavaScript — no runtime side effect, just a type-level override:

```ts
interface Animal { dateOfBirth: unknown; }
interface Dog extends Animal { breed: string; }

class AnimalHouse {
  resident: Animal;
  constructor(animal: Animal) {
    this.resident = animal;
  }
}

class DogHouse extends AnimalHouse {
  // Does NOT emit JS code — only narrows the type
  declare resident: Dog;

  constructor(dog: Dog) {
    super(dog);
  }
}

const house = new DogHouse({ dateOfBirth: "2020-01-01", breed: "Labrador" });
house.resident.breed; // "Labrador" — type is Dog, not Animal
```

Without `declare`, the field re-declaration would emit `this.resident = undefined`
after `super()`, overwriting the value the parent just set.

---

---

## Class Initialization Order

The order fields and constructors run is defined by JavaScript and can surprise you:

1. **Base class** fields are initialized
2. **Base class** constructor runs
3. **Derived class** fields are initialized (overwrites any same-named parent fields!)
4. **Derived class** constructor runs

```ts
class Base {
  name = "base";
  constructor() {
    console.log("My name is " + this.name);
  }
}

class Derived extends Base {
  name = "derived";
}

new Derived();
// Prints "base", NOT "derived"
// Because the base constructor runs BEFORE derived fields are initialized
```

This is why `declare` (above) exists — it lets you narrow a type without
re-initializing the field and accidentally overwriting the parent's value.

---

## Class Expressions

Classes can be assigned to variables just like functions. The class doesn't
need a name — the variable binding is enough:

```ts
const createWidget = class<T> {
  content: T;
  constructor(value: T) {
    this.content = value;
  }
};

const w = new createWidget("hello");
w.content; // "hello" — type: string
```

Class expressions are useful for mixins, factory functions, and cases where
you want to define a class inline without polluting the module scope.

---

## Methods

Methods are functions defined on the class body. They have access to `this`.

```ts
class Rectangle {
  constructor(
    private width: number,
    private height: number,
  ) {}

  area(): number    { return this.width * this.height; }
  perimeter(): number { return 2 * (this.width + this.height); }
  scale(factor: number): Rectangle {
    return new Rectangle(this.width * factor, this.height * factor);
  }
}

const rect = new Rectangle(4, 5);
rect.area();          // 20
rect.perimeter();     // 18
rect.scale(2).area(); // 80
```

Methods that return `this` (or a new instance) enable **fluent / chained** APIs:

```ts
class QueryBuilder {
  #parts: string[] = [];

  select(col: string): this {
    this.#parts.push(`SELECT ${col}`);
    return this;
  }

  from(table: string): this {
    this.#parts.push(`FROM ${table}`);
    return this;
  }

  build(): string {
    return this.#parts.join(" ");
  }
}

new QueryBuilder()
  .select("*")
  .from("users")
  .build();
// "SELECT * FROM users"
```

### The `this` Return Type

When a method returns `this`, TypeScript infers the return type as the
polymorphic `this` type. Subclasses automatically get the narrower type
back — enabling type-safe fluent APIs across inheritance:

```ts
class Builder {
  #parts: string[] = [];

  add(part: string): this {
    this.#parts.push(part);
    return this;       // ← returns `this`, not `Builder`
  }

  build(): string {
    return this.#parts.join(" ");
  }
}

class HtmlBuilder extends Builder {
  bold(text: string): this {
    return this.add(`<b>${text}</b>`);
  }
}

// Every method returns HtmlBuilder, not Builder — chaining works
new HtmlBuilder()
  .add("Hello")
  .bold("world")     // returns HtmlBuilder
  .add("!")
  .build();
// "Hello <b>world</b> !"
```

---

## Inheriting Built-in Types

Subclassing `Error`, `Array`, `Map`, etc. has historically been problematic
when compiling to targets below ES6. With `target: "ESNext"` (as in this repo),
the issue is resolved — but be aware of it if you ever change targets.

```ts
class AppError extends Error {
  constructor(
    message: string,
    readonly code: number,
  ) {
    super(message);
    // Not needed with target ESNext, but required for ES5:
    // Object.setPrototypeOf(this, AppError.prototype);
  }
}

const err = new AppError("Not found", 404);
err instanceof AppError; // true
err instanceof Error;    // true
err.code;                // 404
err.message;             // "Not found"
err.stack;               // stack trace — inherited from Error
```

With `target: "ESNext"`, `new.target` is handled natively and the prototype
chain is correct. If your target is `ES5`, you must manually call
`Object.setPrototypeOf(this, YourClass.prototype)` after `super()`.

---

## Visualization

```mermaid
flowchart TD
    CLS["class User { ... }"]
    CTR["constructor(name, age)"]
    F["fields\n name: string\n age: number"]
    M["methods\n greet(): string"]

    CLS --> CTR
    CLS --> F
    CLS --> M

    CTR --> I1["new User('Alice', 30)\n{ name: 'Alice', age: 30 }"]
    CTR --> I2["new User('Bob', 25)\n{ name: 'Bob', age: 25 }"]

    style CLS fill:#1e3a5f,color:#eff6ff
    style I1  fill:#14532d,color:#f0fdf4
    style I2  fill:#14532d,color:#f0fdf4
```

```
Class (blueprint)              Instance (real object)
┌──────────────────┐           ┌──────────────────────┐
│  name: string    │  new  ──► │  name: "Alice"       │
│  age: number     │           │  age: 30             │
│  greet()         │           │  greet() → "Hi, ..." │
└──────────────────┘           └──────────────────────┘
                                ┌──────────────────────┐
                       new  ──► │  name: "Bob"         │
                                │  age: 25             │
                                │  greet() → "Hi, ..." │
                                └──────────────────────┘
```

---

## Where Classes Are Justified

Use a class when **at least two** of these are true:

- Internal state that must stay consistent (a counter, a list, a map)
- Multiple methods that all need access to that shared private state
- Instances need to be independent from each other
- You need `instanceof` checks or a defined prototype chain

```ts
// ✅ class justified — mutable state + multiple methods sharing it
class Stack<T> {
  #items: T[] = [];
  push(v: T): void      { this.#items.push(v); }
  pop(): T | undefined  { return this.#items.pop(); }
  get size(): number    { return this.#items.length; }
}

// ❌ class not justified — just a function
class Adder {
  add(a: number, b: number): number { return a + b; }
}
// Use a plain function instead:
const add = (a: number, b: number): number => a + b;
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Calling a method without `new` | `TypeError: Cannot call a class as a function` — TypeScript catches this at compile time |
| `this` in a regular callback | `undefined` in strict mode — use arrow function properties instead |
| Field declared but never assigned | TypeScript errors under `strictPropertyInitialization: true` — assign in constructor or use `!` |
| Two instances with same data | They are different objects — `alice === bob` is `false` even if all fields match |
| Subclass forgetting `super()` | `ReferenceError: Must call super constructor before accessing 'this'` |
| Initialization order | Base fields → base constructor → derived fields → derived constructor. A derived field with the same name **overwrites** the parent's value |
| `declare` field | Emits no JavaScript — only narrows the type. Use for type-only re-declarations in subclasses |
| Class expression without a name | Valid — the class is bound to the variable. `typeof` returns the constructor type |
| Subclassing `Array` / `Error` | Works correctly with `target: "ESNext"`. For `ES5` targets, `instanceof` breaks unless you manually fix the prototype chain |
| Returning `this` from methods | TypeScript infers the polymorphic `this` type — subclasses see their own type returned, enabling fluent APIs |
| Empty class `class Foo {}` | Has no members — any non-null/undefined value is assignable to `Foo` in TypeScript's structural type system. Avoid empty classes |

---

References checked via TypeScript 5.8 official handbook (Classes page) for initialization order, `declare` fields, class expressions, inheriting built-in types, `this` return type, and parameter properties.