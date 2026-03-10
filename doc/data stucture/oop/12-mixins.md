---
topic: mixins
complexity: advanced
---

# 12 — Mixins

> **Mixins are a pattern for adding reusable behaviors to classes horizontally — without inheritance.**
> A class can only `extends` one parent. Mixins let you compose multiple independent capabilities onto any class.

---

## The Problem Mixins Solve

```ts
// You need Serializable AND Validatable AND Timestamped behavior
// on multiple unrelated classes — but you can only extend one parent.

class User extends Serializable { /* ... */ }        // what about Validatable?
class Product extends Validatable { /* ... */ }      // what about Serializable?

// Mixins solve this — compose all three onto any class
class User    extends Timestamped(Validatable(Serializable(Base))) { /* ... */ }
class Product extends Timestamped(Serializable(Base)) { /* ... */ }
```

---

## The TypeScript Mixin Pattern

A mixin is a **function that takes a class and returns a new class** with added behavior.

```ts
// The constructor type that mixins accept
type Constructor<T = object> = new (...args: unknown[]) => T;

// A mixin — takes a base class, returns an extended class
const Timestamped = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    readonly createdAt: Date = new Date();
    updatedAt: Date = new Date();

    touch(): void {
      this.updatedAt = new Date();
    }
  };

const Activatable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    #active = false;

    get isActive(): boolean {
      return this.#active;
    }

    activate(): void   { this.#active = true; }
    deactivate(): void { this.#active = false; }
  };

// Base class — must be a class (even an empty one)
class Base {}

// Compose mixins
class User extends Timestamped(Activatable(Base)) {
  constructor(readonly name: string) {
    super();
  }
}

const user = new User("Alice");
user.name;        // "Alice"
user.createdAt;   // Date — from Timestamped
user.isActive;    // false — from Activatable
user.activate();
user.isActive;    // true
user.touch();
user.updatedAt;   // updated Date
```

---

## Typed Mixin — Constraining the Base

Sometimes a mixin should only apply to classes that already have certain members.
Constrain the base type so the mixin can safely use those members.

```ts
type Constructor<T = object> = new (...args: unknown[]) => T;

interface HasName {
  name: string;
}

// This mixin only applies to classes that have a `name` field
const Greetable = <TBase extends Constructor<HasName>>(Base: TBase) =>
  class extends Base {
    greet(): string {
      return `Hello, I am ${this.name}`;
    }
  };

class Person {
  constructor(readonly name: string) {}
}

class GreetablePerson extends Greetable(Person) {}

new GreetablePerson("Alice").greet(); // "Hello, I am Alice"

// class Thing {}
// class Bad extends Greetable(Thing) {}
// ❌ Error — Thing doesn't satisfy HasName
```

---

## Multiple Mixins — Composing Behaviors

```ts
type Constructor<T = object> = new (...args: unknown[]) => T;

// --- Mixin 1: Serializable ---
const Serializable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    serialize(): string {
      return JSON.stringify(this);
    }

    static deserialize<T>(this: Constructor<T>, json: string): T {
      return Object.assign(Object.create(this.prototype as object) as object, JSON.parse(json) as object) as T;
    }
  };

// --- Mixin 2: Validatable ---
const Validatable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    readonly #errors: string[] = [];

    get errors(): readonly string[] {
      return this.#errors;
    }

    get isValid(): boolean {
      return this.#errors.length === 0;
    }

    protected addError(message: string): void {
      this.#errors.push(message);
    }

    protected clearErrors(): void {
      this.#errors.length = 0;
    }
  };

// --- Mixin 3: Loggable ---
const Loggable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    log(message: string): void {
      console.log(`[${this.constructor.name}] ${message}`);
    }
  };

// --- Compose all three ---
class Base {}

class FormField extends Serializable(Validatable(Loggable(Base))) {
  constructor(readonly label: string, private value: string) {
    super();
  }

  setValue(v: string): void {
    this.clearErrors();
    if (v.trim() === "") this.addError(`${this.label} is required`);
    this.value = v;
    this.log(`set to "${v}"`);
  }
}

const field = new FormField("Email", "");
field.setValue("");
field.isValid;   // false
field.errors;    // ["Email is required"]
field.serialize(); // JSON string
```

---

## Mixin Type Extraction — Naming the Result

Anonymous mixin classes make type annotations awkward.
Use a named type alias for the composed class.

```ts
type Constructor<T = object> = new (...args: unknown[]) => T;

const Flyable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    fly(): string { return "flying"; }
  };

const Swimmable = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    swim(): string { return "swimming"; }
  };

class Animal {
  constructor(readonly name: string) {}
}

// Named composed type
const Duck = Flyable(Swimmable(Animal));
type Duck = InstanceType<typeof Duck>;

const donald: Duck = new Duck("Donald");
donald.fly();   // "flying"
donald.swim();  // "swimming"
donald.name;    // "Donald"
```

---

## Real-World Pattern — Mixin for React-Like Components

```ts
type Constructor<T = object> = new (...args: unknown[]) => T;

interface ComponentState {
  mounted: boolean;
}

// Lifecycle mixin
const WithLifecycle = <TBase extends Constructor<ComponentState>>(Base: TBase) =>
  class extends Base {
    mount(): void {
      this.mounted = true;
      this.onMount();
    }

    unmount(): void {
      this.mounted = false;
      this.onUnmount();
    }

    protected onMount(): void {}
    protected onUnmount(): void {}
  };

// Subscription management mixin
const WithSubscriptions = <TBase extends Constructor>(Base: TBase) =>
  class extends Base {
    readonly #cleanups: Array<() => void> = [];

    addCleanup(fn: () => void): void {
      this.#cleanups.push(fn);
    }

    runCleanups(): void {
      for (const fn of this.#cleanups) fn();
      this.#cleanups.length = 0;
    }
  };

class BaseComponent implements ComponentState {
  mounted = false;
}

class DataWidget extends WithSubscriptions(WithLifecycle(BaseComponent)) {
  #data: string[] = [];

  protected override onMount(): void {
    // simulate a subscription
    const interval = setInterval(() => {
      this.#data.push(new Date().toISOString());
    }, 1000);

    this.addCleanup(() => clearInterval(interval));
  }

  protected override onUnmount(): void {
    this.runCleanups();
  }

  getData(): string[] {
    return [...this.#data];
  }
}

const widget = new DataWidget();
widget.mount();
// ... later
widget.unmount(); // all cleanups run, interval cleared
```

---

## Visualization

```mermaid
flowchart TD
    Base["class Base {}"]
    Loggable["Loggable(Base)\n+ log()"]
    Validatable["Validatable(Loggable)\n+ errors\n+ isValid\n+ addError()"]
    Serializable["Serializable(Validatable)\n+ serialize()"]
    FormField["class FormField extends Serializable(...)"]

    Base --> Loggable
    Loggable --> Validatable
    Validatable --> Serializable
    Serializable --> FormField

    style Base       fill:#374151,color:#f9fafb
    style Loggable   fill:#1e3a5f,color:#eff6ff
    style Validatable fill:#14532d,color:#f0fdf4
    style Serializable fill:#713f12,color:#fefce8
    style FormField  fill:#4c1d95,color:#ede9fe
```

```
Mixin composition — right to left application

  Loggable ──┐
             ▼
  Validatable(Loggable(Base))
             │
  Serializable(Validatable(Loggable(Base)))
             │
  class FormField extends ─────────────────┘

  FormField instance has:
  ├── log()         from Loggable
  ├── errors        from Validatable
  ├── isValid       from Validatable
  ├── addError()    from Validatable
  ├── serialize()   from Serializable
  └── setValue()    defined on FormField itself
```

---

## Mixin vs Other Patterns

| Pattern | Relationship | Runtime overhead | Multiple behaviors | TypeScript support |
|---------|-------------|-----------------|-------------------|-------------------|
| Inheritance | is-a (one parent) | none | one chain only | native |
| Mixin | has-behaviors | minimal (prototype) | unlimited | good with helper types |
| Composition (field) | has-a | slight (wrapper object) | unlimited | excellent |
| Interface | contract only | none (erased) | unlimited | native |

Use mixins when:
- Behavior is reusable across **unrelated** class hierarchies
- You specifically need the behavior to appear as methods **on the class** (not as a separate object)
- Composition via a field would feel unnatural (e.g., lifecycle hooks, serialization, logging)

---

## Edge Cases & Production Notes

| Case | Behavior |
|------|----------|
| `#private` fields in a mixin | Each application creates a new closure — each composed class has its own private state correctly isolated |
| `instanceof` checks | `new User() instanceof User` works; checking `instanceof Timestamped` does not — mixins don't produce stable references |
| Method name collision | If two mixins define the same method name, the outermost mixin (last applied) wins — document and avoid |
| Constructor arguments in mixins | Mixins use `...args: unknown[]` — they can't type-safely forward constructor arguments. Pass configuration via methods or setters instead |
| TypeScript `noUncheckedIndexedAccess` | Array operations inside mixins work normally; just handle `T | undefined` from indexed access |
| Mixin applied to abstract class | Works, but the result is still abstract if the base class is abstract |
| Deep mixin chains | Each layer adds one prototype in the chain — keep chains to 3–4 mixins maximum |

---

## When NOT to Use Mixins

| Situation | Better alternative |
|-----------|--------------------|
| Simple shared logic (no class methods needed) | Plain utility function or module |
| You only need one behavior added | Composition via a field (`this.#logger = new Logger()`) |
| The behavior has complex constructor dependencies | Composition or dependency injection |
| You need to check mixin membership at runtime | Composition — a field reference is easy to check |
| Many mixins with overlapping method names | Refactor into a single explicit class hierarchy or composition |
| The team is unfamiliar with the pattern | The cognitive overhead is real — document thoroughly or use composition |