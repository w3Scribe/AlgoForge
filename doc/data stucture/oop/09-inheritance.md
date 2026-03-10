---
topic: inheritance
complexity: moderate
---

# 09 — Inheritance

> **Inheritance lets a child class acquire the fields and methods of a parent class.**
> Use it only when the relationship is genuinely "is-a" — keep chains shallow.

---

## The Core Idea

```ts
class Animal {
  constructor(readonly name: string) {}

  speak(): string {
    return `${this.name} makes a sound.`;
  }
}

class Dog extends Animal {
  override speak(): string {
    return `${this.name} barks.`;
  }
}

const d = new Dog("Rex");
d.speak(); // "Rex barks."
d.name;    // "Rex"  — inherited from Animal
```

`Dog` **extends** `Animal`.
- `Dog` inherits all public/protected fields and methods from `Animal`.
- `Dog` can override them with its own implementation.
- Every `Dog` **is-an** `Animal` — TypeScript's type system enforces this.

---

## `super` — Calling the Parent

`super()` must be called before `this` is used in a child constructor.
`super.method()` calls the parent's version of a method.

```ts
class Vehicle {
  constructor(
    readonly make: string,
    readonly year: number,
  ) {}

  describe(): string {
    return `${this.year} ${this.make}`;
  }
}

class ElectricCar extends Vehicle {
  constructor(
    make: string,
    year: number,
    readonly rangeKm: number,
  ) {
    super(make, year); // must come first
  }

  override describe(): string {
    return `${super.describe()} (EV, ${this.rangeKm}km range)`;
  }
}

const car = new ElectricCar("Tesla", 2024, 580);
car.describe(); // "2024 Tesla (EV, 580km range)"
```

---

## The `override` Keyword (TS 4.3+)

`override` makes method overriding **explicit and checked** at compile time.
If the parent method is renamed or removed, TypeScript catches the mismatch immediately.

```ts
class Logger {
  log(message: string): void {
    console.log(`[INFO] ${message}`);
  }
}

class PrefixLogger extends Logger {
  readonly #prefix: string;

  constructor(prefix: string) {
    super();
    this.#prefix = prefix;
  }

  // "override" documents intent AND is verified by the compiler
  override log(message: string): void {
    super.log(`${this.#prefix} ${message}`);
  }
}

const logger = new PrefixLogger("[DB]");
logger.log("Query executed"); // "[INFO] [DB] Query executed"
```

Enable `noImplicitOverride: true` in `tsconfig.json` to **require** `override`
on every method that shadows a parent — highly recommended in production.

---

## `protected` — The Inheritance-Scoped Modifier

`protected` members are accessible in the class **and all subclasses**,
but not from outside.

```ts
class Shape {
  protected validatePositive(value: number, label: string): void {
    if (value <= 0) throw new RangeError(`${label} must be positive`);
  }

  area(): number {
    return 0;
  }
}

class Rectangle extends Shape {
  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    super();
    this.validatePositive(width, "width");    // accessible in subclass
    this.validatePositive(height, "height");
  }

  override area(): number {
    return this.width * this.height;
  }
}

// new Shape().validatePositive(5, "x"); // Error — protected from outside
new Rectangle(10, 5).area(); // 50
```

---

## Liskov Substitution in Practice

A subclass must be **safely usable** wherever the parent is expected.
Overriding a method must not weaken the contract.

```ts
class ReadOnlyList<T> {
  protected readonly items: readonly T[];

  constructor(items: T[]) {
    this.items = [...items];
  }

  get(index: number): T | undefined {
    return this.items[index];
  }

  get length(): number {
    return this.items.length;
  }
}

class FilteredList<T> extends ReadOnlyList<T> {
  readonly #predicate: (item: T) => boolean;

  constructor(items: T[], predicate: (item: T) => boolean) {
    super(items);
    this.#predicate = predicate;
  }

  // still returns T | undefined — contract is intact
  override get(index: number): T | undefined {
    return this.items.filter(this.#predicate)[index];
  }

  override get length(): number {
    return this.items.filter(this.#predicate).length;
  }
}

const list = new FilteredList([1, 2, 3, 4, 5], n => n % 2 === 0);
list.get(0);  // 2
list.length;  // 2
```

---

## Checking Inheritance at Runtime

```ts
class Base {}
class Child extends Base {}
class Other {}

const c = new Child();

c instanceof Child; // true
c instanceof Base;  // true  — Child extends Base
c instanceof Other; // false
```

`instanceof` walks the prototype chain — it returns `true` for any class
in the inheritance hierarchy.

---

## Visualization

```mermaid
classDiagram
    direction TB

    class Animal {
        +name: string
        +speak() string
    }

    class Dog {
        +speak() string
    }

    class GuideDog {
        +ownerName: string
        +speak() string
        +guide() string
    }

    Animal <|-- Dog      : extends
    Dog    <|-- GuideDog : extends
```

```
                      Animal
                   ┌──────────────┐
                   │ name         │
                   │ speak()      │   parent method
                   └──────┬───────┘
                          │ extends
                   ┌──────▼───────┐
                   │    Dog       │
                   │ speak()      │   overridden
                   └──────┬───────┘
                          │ extends
                   ┌──────▼───────┐
                   │  GuideDog    │
                   │ ownerName    │
                   │ speak()      │   overridden again
                   │ guide()      │   new method
                   └──────────────┘
```

---

## Inheritance vs Composition — The Real Decision

| Criterion | Use Inheritance | Use Composition |
|-----------|----------------|-----------------|
| Relationship | Is-a (genuine) | Has-a |
| Behavior varies at runtime | no | yes — swap the composed object |
| Extending a third-party class | risky | prefer wrapping |
| Deep chains (3+ levels) | fragile | flat and safe |
| Share behavior across unrelated classes | not possible | mixin or composed helper |
| Testability | harder to isolate | easy to stub composed parts |

> **Default to composition. Use inheritance only when the "is-a" is genuine, stable, and shallow.**

```ts
// Inheritance for code reuse only — wrong reason
class Button extends EventEmitter { /* ... */ }

// Composition — Button HAS-A emitter, it is NOT an EventEmitter
class Button {
  readonly #emitter = new EventEmitter();
  on(event: string, cb: () => void): void { this.#emitter.on(event, cb); }
}
```

---

## Edge Cases & Gotchas

| Case | What Happens |
|------|-------------|
| Forgetting `super()` in child constructor | TypeScript error: must call `super` before accessing `this` |
| Overriding without `override` (with `noImplicitOverride`) | Compile error — intentional, prevents silent shadowing |
| Calling overridden method via `super` in grandchild | Calls the immediate parent's version, not the root base |
| `#private` fields in parent | Child class cannot access them — not inherited at all |
| `private` (TS) fields in parent | Child cannot access them (compile error) |
| Static methods and inheritance | `Child.staticMethod()` resolves to parent if not overridden |
| Overriding a property with `get`/`set` | Must override both getter and setter if parent declared both |
| Widening parameter types in override | Not allowed by default — parameter types must be compatible |

---

## When NOT to Use Inheritance

- **Deep chains (3+ levels)** — a change at the top breaks everything below. Refactor to composition.
- **Mixin behavior** — if multiple unrelated classes need the same capability, don't force a shared parent. Use mixins or helper classes.
- **Code reuse only** — if the only reason to extend is to avoid duplicating a helper method, extract that helper into a standalone function or class instead.
- **Third-party base classes** — extending classes you don't own creates tight coupling to their internals. Use the wrapper/decorator pattern instead.
- **Testing** — deeply inherited hierarchies are hard to mock and isolate. Flat composition is far easier to test.