---
topic: abstract-classes
complexity: moderate
---

# 10 — Abstract Classes

> **An abstract class is a partial blueprint — it can define shared logic AND force subclasses to implement specific methods.**
> You can never instantiate an abstract class directly. It exists only to be extended.

---

## The Core Idea

```ts
abstract class Shape {
  // concrete method — shared by all shapes
  describe(): string {
    return `I am a ${this.constructor.name} with area ${this.area().toFixed(2)}`;
  }

  // abstract method — every subclass MUST implement this
  abstract area(): number;
}

class Circle extends Shape {
  constructor(readonly radius: number) { super(); }

  override area(): number {
    return Math.PI * this.radius ** 2;
  }
}

class Rectangle extends Shape {
  constructor(
    readonly width: number,
    readonly height: number,
  ) { super(); }

  override area(): number {
    return this.width * this.height;
  }
}

// new Shape(); // ❌ Error: Cannot create an instance of an abstract class

new Circle(5).describe();       // "I am a Circle with area 78.54"
new Rectangle(4, 6).describe(); // "I am a Rectangle with area 24.00"
```

---

## Abstract Members

Both **methods** and **properties** can be abstract.

```ts
abstract class BaseRepository<T> {
  // abstract property — subclass must declare it
  abstract readonly tableName: string;

  // abstract method — subclass must implement it
  abstract findById(id: string): Promise<T | null>;
  abstract save(entity: T): Promise<void>;

  // concrete method — uses the abstract members
  async findOrFail(id: string): Promise<T> {
    const entity = await this.findById(id);
    if (entity === null) {
      throw new Error(`${this.tableName}: record ${id} not found`);
    }
    return entity;
  }
}

interface User {
  id: string;
  email: string;
}

class UserRepository extends BaseRepository<User> {
  override readonly tableName = "users";

  override async findById(id: string): Promise<User | null> {
    // query database ...
    return { id, email: "alice@example.com" };
  }

  override async save(user: User): Promise<void> {
    // insert/update ...
    console.log(`Saved user ${user.id}`);
  }
}

const repo = new UserRepository();
repo.findOrFail("123"); // uses shared concrete logic in BaseRepository
```

---

## Abstract Class vs Interface — The Real Distinction

| Criterion | Abstract Class | Interface |
|-----------|---------------|-----------|
| Can have implemented methods | ✅ yes | ❌ no |
| Can have constructor logic | ✅ yes | ❌ no |
| Can hold state (fields) | ✅ yes | ❌ no |
| Runtime presence | ✅ yes (prototype exists) | ❌ no (erased) |
| A class can `extends` multiple | ❌ one only | N/A |
| A class can `implements` multiple | N/A | ✅ yes |
| Encodes shared behavior | ✅ perfect for this | ❌ no |
| Pure contract / dependency injection | ❌ heavy | ✅ prefer interface |

**Rule:** if you need **both** shared implementation **and** forced overrides in one base → use abstract class.
If you only need a contract (no shared logic, no state) → use an interface.

---

## Template Method Pattern

Abstract classes are the natural home of the **Template Method** pattern:
define the algorithm skeleton in the base, let subclasses fill in the steps.

```ts
abstract class DataExporter {
  // Template method — defines the algorithm
  async export(data: unknown[]): Promise<void> {
    const validated = await this.validate(data);
    const formatted = this.format(validated);
    await this.write(formatted);
  }

  // Concrete step — shared
  protected async validate(data: unknown[]): Promise<unknown[]> {
    if (data.length === 0) throw new Error("No data to export");
    return data;
  }

  // Abstract steps — subclass decides
  protected abstract format(data: unknown[]): string;
  protected abstract write(content: string): Promise<void>;
}

class CsvExporter extends DataExporter {
  protected override format(data: unknown[]): string {
    return data.map(row => JSON.stringify(row)).join("\n");
  }

  protected override async write(content: string): Promise<void> {
    await Bun.write("output.csv", content);
  }
}

class JsonExporter extends DataExporter {
  protected override format(data: unknown[]): string {
    return JSON.stringify(data, null, 2);
  }

  protected override async write(content: string): Promise<void> {
    await Bun.write("output.json", content);
  }
}

// Caller depends on DataExporter — doesn't know which format
const exporter: DataExporter = new CsvExporter();
await exporter.export([{ id: 1, name: "Alice" }]);
```

---

## Mixing Abstract + Concrete + Private

```ts
abstract class HttpHandler {
  readonly #timeout: number;

  constructor(timeoutMs = 5000) {
    this.#timeout = timeoutMs;
  }

  // Concrete — shared validation
  protected validateStatus(status: number): void {
    if (status < 200 || status >= 600) {
      throw new RangeError(`Invalid HTTP status: ${status}`);
    }
  }

  // Concrete — shared timeout accessor
  get timeout(): number {
    return this.#timeout;
  }

  // Abstract — each handler decides what to do with the request
  abstract handle(request: Request): Promise<Response>;
}

class JsonHandler extends HttpHandler {
  override async handle(request: Request): Promise<Response> {
    const body = await request.json() as unknown;
    return Response.json({ received: body });
  }
}
```

---

## Abstract Class Constructor — Shared Initialization

```ts
abstract class EventEmitterBase {
  readonly #listeners = new Map<string, Set<(...args: unknown[]) => void>>();

  on(event: string, listener: (...args: unknown[]) => void): void {
    if (!this.#listeners.has(event)) {
      this.#listeners.set(event, new Set());
    }
    this.#listeners.get(event)!.add(listener);
  }

  protected emit(event: string, ...args: unknown[]): void {
    this.#listeners.get(event)?.forEach(fn => fn(...args));
  }

  abstract start(): void;
  abstract stop(): void;
}

class FileWatcher extends EventEmitterBase {
  #interval: ReturnType<typeof setInterval> | null = null;

  override start(): void {
    this.#interval = setInterval(() => {
      this.emit("change", { path: "/watched/file.txt" });
    }, 1000);
  }

  override stop(): void {
    if (this.#interval !== null) {
      clearInterval(this.#interval);
      this.#interval = null;
    }
  }
}

const watcher = new FileWatcher();
watcher.on("change", (e) => console.log("changed:", e));
watcher.start();
// ... later
watcher.stop();
```

---

## Visualization

```mermaid
classDiagram
    class Shape {
        <<abstract>>
        +describe() string
        +area()* number
    }

    class Circle {
        +radius: number
        +area() number
    }

    class Rectangle {
        +width: number
        +height: number
        +area() number
    }

    Shape <|-- Circle    : extends
    Shape <|-- Rectangle : extends
```

```
         «abstract» Shape
         ┌─────────────────────────┐
         │ describe()  ← concrete  │  shared logic lives here
         │ area()      ← abstract  │  ← subclass MUST implement
         └────────────┬────────────┘
                      │ extends
         ┌────────────┼────────────┐
         ▼                         ▼
       Circle                  Rectangle
  ┌──────────────┐          ┌──────────────┐
  │ radius       │          │ width        │
  │ area() ✅   │          │ height       │
  └──────────────┘          │ area() ✅   │
                             └──────────────┘

  new Shape()   ← ❌ compile error
  new Circle()  ← ✅ concrete subclass
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `new AbstractClass()` | Compile error — TypeScript prevents it |
| Subclass that doesn't implement all abstract members | Compile error — TypeScript lists every missing member |
| Abstract method with a body | Compile error — abstract methods must have no implementation |
| `abstract` on a `private` method | Not allowed — abstract members must be `public` or `protected` (subclass needs to override them) |
| Abstract class `implements` an interface | Allowed — abstract class can partially satisfy it; subclasses must cover the rest |
| Calling abstract method from constructor | Works at the class level but the subclass override is not yet bound — can lead to undefined behavior at runtime |
| `instanceof AbstractClass` | Works — abstract classes exist at runtime as normal prototypes |

```ts
// ⚠️ Don't call abstract (overrideable) methods from constructors
abstract class Dangerous {
  constructor() {
    // This runs before the subclass constructor —
    // `this.init()` calls the subclass version before the subclass
    // has set up its own fields. Avoid this pattern.
    this.init();
  }
  abstract init(): void;
}
```

---

## When NOT to Use Abstract Classes

| Situation | Better alternative |
|-----------|-------------------|
| You only need a contract, no shared code | `interface` — lighter, composable, no runtime overhead |
| You need multiple inheritance | Interfaces + mixins — a class can only extend one class |
| The shared logic keeps growing | Extract it into a standalone class and use composition |
| You want to swap implementations at runtime | Interface + dependency injection — abstract classes are harder to mock |
| The "shared" logic belongs to one specific subtype | Move it to that subtype; don't pull it up to a parent just to share |
| Third-party base class you don't control | Wrap it (decorator/adapter pattern) — don't extend it |