---
topic: solid-principles
complexity: advanced
---

# 14 — SOLID Principles

> **SOLID is five design principles that make object-oriented code easier to extend, maintain, and test.**
> Each principle addresses a specific way that code becomes fragile as it grows.

---

## The Five Principles at a Glance

| Letter | Principle | One-line summary |
|--------|-----------|-----------------|
| **S** | Single Responsibility | One class, one reason to change |
| **O** | Open / Closed | Open for extension, closed for modification |
| **L** | Liskov Substitution | Subclasses must be safe drop-in replacements |
| **I** | Interface Segregation | Many small focused interfaces over one large one |
| **D** | Dependency Inversion | Depend on abstractions, not concretions |

---

## S — Single Responsibility Principle

> A class should have **one reason to change**.
> If a class handles multiple concerns, changing one concern risks breaking the others.

### Bad — three responsibilities crammed into one class

```ts
class UserService {
  // Responsibility 1: database access
  async findUser(id: string): Promise<{ id: string; email: string } | null> {
    // raw SQL inside a "service" — wrong layer
    return null;
  }

  // Responsibility 2: password hashing
  hashPassword(plain: string): string {
    return plain; // pretend hash
  }

  // Responsibility 3: email sending
  async sendWelcomeEmail(to: string): Promise<void> {
    console.log(`Sending to ${to}`);
  }
}
// Changing the email provider forces you to touch UserService.
// Changing the DB schema forces you to touch UserService.
// Changing the hash algorithm forces you to touch UserService.
```

### Good — one class, one responsibility

```ts
// --- Responsibility 1: data access ---
interface UserRepository {
  findById(id: string): Promise<{ id: string; email: string } | null>;
  save(user: { id: string; email: string }): Promise<void>;
}

class PgUserRepository implements UserRepository {
  async findById(id: string) {
    // postgres query
    return { id, email: "alice@example.com" };
  }
  async save(_user: { id: string; email: string }) {
    // postgres insert/update
  }
}

// --- Responsibility 2: password security ---
interface Hasher {
  hash(plain: string): string;
  verify(plain: string, hashed: string): boolean;
}

class BcryptHasher implements Hasher {
  hash(plain: string): string    { return `hashed:${plain}`; }
  verify(plain: string, hashed: string): boolean { return `hashed:${plain}` === hashed; }
}

// --- Responsibility 3: notifications ---
interface Mailer {
  send(to: string, subject: string, body: string): Promise<void>;
}

class SmtpMailer implements Mailer {
  async send(to: string, subject: string, _body: string): Promise<void> {
    console.log(`SMTP → ${to}: ${subject}`);
  }
}

// --- Orchestration class: coordinates, owns none of the above ---
class UserRegistration {
  constructor(
    private readonly repo:   UserRepository,
    private readonly hasher: Hasher,
    private readonly mailer: Mailer,
  ) {}

  async register(email: string, password: string): Promise<void> {
    const id   = crypto.randomUUID();
    const hash = this.hasher.hash(password);
    await this.repo.save({ id, email });
    await this.mailer.send(email, "Welcome!", `Your id is ${id}`);
    console.log(`Registered ${email} with hash ${hash}`);
  }
}
```

**Signal:** if you need to say "and" when describing what a class does, it has too many responsibilities.

---

## O — Open / Closed Principle

> Classes should be **open for extension** but **closed for modification**.
> Add new behaviour by adding new code — never by editing existing, tested code.

### Bad — every new discount type requires editing the class

```ts
class OrderPricer {
  calculate(orderTotal: number, discountType: string): number {
    if (discountType === "percentage") return orderTotal * 0.9;
    if (discountType === "fixed")      return orderTotal - 10;
    if (discountType === "bulk")       return orderTotal * 0.8;
    // Adding "loyalty" discount requires editing this class ← violation
    return orderTotal;
  }
}
```

### Good — new discount types are added without touching existing code

```ts
// Extension point — the interface stays closed to modification
interface DiscountStrategy {
  apply(total: number): number;
}

// Each discount is a new class — existing classes never touched
class PercentageDiscount implements DiscountStrategy {
  constructor(private readonly percent: number) {}
  apply(total: number): number { return total * (1 - this.percent / 100); }
}

class FixedDiscount implements DiscountStrategy {
  constructor(private readonly amount: number) {}
  apply(total: number): number { return Math.max(0, total - this.amount); }
}

class BulkDiscount implements DiscountStrategy {
  constructor(
    private readonly threshold: number,
    private readonly rate: number,
  ) {}
  apply(total: number): number {
    return total >= this.threshold ? total * (1 - this.rate) : total;
  }
}

// LoyaltyDiscount added later — zero existing code changed
class LoyaltyDiscount implements DiscountStrategy {
  apply(total: number): number { return total * 0.85; }
}

class OrderPricer {
  constructor(private readonly discount: DiscountStrategy) {}

  calculate(total: number): number {
    return this.discount.apply(total);
  }
}

// Usage
const pricer = new OrderPricer(new PercentageDiscount(10));
pricer.calculate(100); // 90
```

**Signal:** if adding a feature requires a `git blame` change to an existing class body, OCP is likely violated.

---

## L — Liskov Substitution Principle

> If `S` is a subtype of `T`, then objects of type `T` may be replaced with objects of type `S`
> without altering the correctness of the program.
> A subclass must be a **safe drop-in** for its parent — never weaker, never surprising.

### Bad — subclass breaks the parent's contract

```ts
class Rectangle {
  constructor(
    protected width:  number,
    protected height: number,
  ) {}

  setWidth(w: number):  void { this.width  = w; }
  setHeight(h: number): void { this.height = h; }
  area(): number { return this.width * this.height; }
}

// Classic LSP violation — Square IS-A Rectangle mathematically,
// but forcing equal sides breaks Rectangle's independent width/height contract.
class Square extends Rectangle {
  constructor(side: number) { super(side, side); }

  override setWidth(w: number): void {
    this.width  = w;
    this.height = w; // secretly changes height — caller doesn't expect this
  }

  override setHeight(h: number): void {
    this.width  = h;
    this.height = h;
  }
}

function testRectangle(r: Rectangle): void {
  r.setWidth(5);
  r.setHeight(4);
  // Any Rectangle should give area 20 here
  console.assert(r.area() === 20, `Expected 20, got ${r.area()}`);
}

testRectangle(new Rectangle(0, 0)); // passes
testRectangle(new Square(0));       // FAILS — area is 16, not 20
```

### Good — model the genuine is-a correctly

```ts
// Both share a read-only interface for area calculation
interface Shape {
  readonly area: number;
}

// No inheritance — they are independent
class Rectangle implements Shape {
  constructor(
    readonly width:  number,
    readonly height: number,
  ) {}

  get area(): number { return this.width * this.height; }
}

class Square implements Shape {
  constructor(readonly side: number) {}
  get area(): number { return this.side ** 2; }
}

// Works correctly for any Shape — LSP satisfied
function printArea(shape: Shape): void {
  console.log(`Area: ${shape.area}`);
}

printArea(new Rectangle(5, 4)); // Area: 20
printArea(new Square(5));       // Area: 25
```

**Signal:** if a subclass throws for inputs the parent handled, ignores calls the parent honoured, or changes observable behaviour of inherited methods, LSP is violated.

### TypeScript enforcement: `override` + `noImplicitOverride`

```ts
// tsconfig.json: "noImplicitOverride": true
// Forces every method that shadows a parent to be explicitly marked override.
// If the parent method is removed or renamed, the compiler immediately flags it.

class Base {
  process(input: string): string { return input.trim(); }
}

class Child extends Base {
  override process(input: string): string {
    return super.process(input).toLowerCase();
  }
  // Without override keyword → compile error with noImplicitOverride
}
```

---

## I — Interface Segregation Principle

> Clients should not be forced to depend on methods they do not use.
> Split large interfaces into smaller, focused ones.

### Bad — fat interface forces all implementors to stub unused methods

```ts
interface Worker {
  work(): void;
  eat(): void;
  sleep(): void;
  processPayroll(): void;
  generateReport(): void;
}

// A robot worker — doesn't eat or sleep, but must implement them
class RobotWorker implements Worker {
  work():              void { console.log("working"); }
  eat():               void { /* unused — ISP violation */ }
  sleep():             void { /* unused — ISP violation */ }
  processPayroll():    void { /* unused */ }
  generateReport():    void { /* unused */ }
}
```

### Good — small focused interfaces, composed as needed

```ts
// Split by cohesion
interface Workable   { work(): void; }
interface Feedable   { eat(): void; sleep(): void; }
interface Payable    { processPayroll(): void; }
interface Reportable { generateReport(): void; }

// Human worker — implements all that apply
class HumanWorker implements Workable, Feedable, Payable {
  work():           void { console.log("working"); }
  eat():            void { console.log("eating"); }
  sleep():          void { console.log("sleeping"); }
  processPayroll(): void { console.log("payroll processed"); }
}

// Robot worker — only implements what makes sense
class RobotWorker implements Workable, Reportable {
  work():            void { console.log("processing task"); }
  generateReport():  void { console.log("generating diagnostics"); }
}

// Caller only depends on what it actually needs
function runShift(worker: Workable): void {
  worker.work();
}

runShift(new HumanWorker()); // ok
runShift(new RobotWorker()); // ok
```

**Signal:** if you find yourself writing `throw new Error("not implemented")` to satisfy an interface method, the interface is too broad — split it.

---

## D — Dependency Inversion Principle

> High-level modules should not depend on low-level modules.
> Both should depend on **abstractions**.
> Abstractions should not depend on details — details should depend on abstractions.

### Bad — high-level class hardcodes a concrete low-level class

```ts
// Low-level module
class MySQLDatabase {
  query(sql: string): unknown[] {
    console.log(`MySQL: ${sql}`);
    return [];
  }
}

// High-level module directly depends on the concrete class
class ReportGenerator {
  // Hardcoded dependency — cannot be swapped without editing this class
  private readonly db = new MySQLDatabase();

  generate(reportId: string): string {
    const rows = this.db.query(`SELECT * FROM reports WHERE id = '${reportId}'`);
    return JSON.stringify(rows);
  }
}
```

### Good — both depend on the abstraction

```ts
// Abstraction — neither side owns it
interface Database {
  query(sql: string): unknown[];
}

// Low-level detail implements the abstraction
class MySQLDatabase implements Database {
  query(sql: string): unknown[] {
    console.log(`MySQL: ${sql}`);
    return [];
  }
}

class InMemoryDatabase implements Database {
  private readonly data: Record<string, unknown[]> = {};

  seed(key: string, rows: unknown[]): void {
    this.data[key] = rows;
  }

  query(sql: string): unknown[] {
    // simplified: return seeded data
    const match = /FROM (\w+)/.exec(sql);
    return match ? (this.data[match[1]] ?? []) : [];
  }
}

// High-level module depends only on the interface
class ReportGenerator {
  constructor(private readonly db: Database) {}

  generate(reportId: string): string {
    const rows = this.db.query(`SELECT * FROM reports WHERE id = '${reportId}'`);
    return JSON.stringify(rows);
  }
}

// Production
const prod = new ReportGenerator(new MySQLDatabase());
prod.generate("r1");

// Tests — no real DB, no network
const testDb = new InMemoryDatabase();
testDb.seed("reports", [{ id: "r1", title: "Q1 Summary" }]);
const test = new ReportGenerator(testDb);
test.generate("r1"); // works with fake DB
```

**Signal:** if you call `new ConcreteClass()` inside a constructor of a high-level class, you are hardcoding a dependency. Inject it instead.

---

## Visualization

```mermaid
flowchart TD
    S["S — Single Responsibility\nOne class → one reason to change"]
    O["O — Open / Closed\nExtend via new classes,\nnever edit existing ones"]
    L["L — Liskov Substitution\nSubclass must honour\nparent's full contract"]
    I["I — Interface Segregation\nMany small interfaces\nover one large one"]
    D["D — Dependency Inversion\nDepend on abstractions,\nnot concretions"]

    SRP_OUT["UserRepository\nHasher\nMailer\n(3 focused classes)"]
    OCP_OUT["DiscountStrategy interface\n+ PercentageDiscount\n+ FixedDiscount\n+ LoyaltyDiscount"]
    LSP_OUT["Shape interface\nRectangle implements Shape\nSquare implements Shape"]
    ISP_OUT["Workable\nFeedable\nPayable\nReportable"]
    DIP_OUT["Database interface\nMySQLDatabase\nInMemoryDatabase"]

    S --> SRP_OUT
    O --> OCP_OUT
    L --> LSP_OUT
    I --> ISP_OUT
    D --> DIP_OUT

    style S   fill:#1e3a5f,color:#eff6ff
    style O   fill:#14532d,color:#f0fdf4
    style L   fill:#713f12,color:#fefce8
    style I   fill:#4c1d95,color:#ede9fe
    style D   fill:#7f1d1d,color:#fef2f2
```

```
SOLID — mental model

  S  ──  split responsibilities across classes
         cohesion goes up, coupling goes down

  O  ──  new feature = new class, not an edit
         Strategy, Decorator, and Plugin patterns live here

  L  ──  substitutability — never surprise the caller
         noImplicitOverride + careful contract design

  I  ──  keep interfaces small and purposeful
         fat interface = forced stubs = hidden coupling

  D  ──  inject dependencies, never instantiate them inside
         testability is the first reward
```

---

## All Five Together — A Mini System

```ts
// S: each class has one job
// O: new validators added without changing Validator class
// L: all validators safely replace Validator in any caller
// I: ValidationRule is small and focused
// D: FormValidator depends on the abstract rule, not a concrete one

interface ValidationRule {
  validate(value: string): string | null; // null = valid, string = error message
}

// New rules added here without touching FormValidator
class RequiredRule implements ValidationRule {
  validate(value: string): string | null {
    return value.trim() === "" ? "This field is required" : null;
  }
}

class MinLengthRule implements ValidationRule {
  constructor(private readonly min: number) {}
  validate(value: string): string | null {
    return value.length < this.min
      ? `Must be at least ${this.min} characters`
      : null;
  }
}

class EmailRule implements ValidationRule {
  validate(value: string): string | null {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? null
      : "Must be a valid email address";
  }
}

// High-level module — depends on the abstraction
class FormValidator {
  constructor(private readonly rules: readonly ValidationRule[]) {}

  validate(value: string): readonly string[] {
    return this.rules
      .map(rule => rule.validate(value))
      .filter((err): err is string => err !== null);
  }
}

// Compose at the call site — DIP: inject, don't instantiate inside
const emailValidator = new FormValidator([
  new RequiredRule(),
  new MinLengthRule(5),
  new EmailRule(),
]);

emailValidator.validate("");              // ["This field is required", "Must be at least 5 characters", "Must be a valid email address"]
emailValidator.validate("bad");          // ["Must be at least 5 characters", "Must be a valid email address"]
emailValidator.validate("a@b.com");      // []
```

---

## Edge Cases & Common Mistakes

| Principle | Common mistake | Fix |
|-----------|---------------|-----|
| SRP | "Orchestration" classes that grow into god objects | Extract collaborators; inject them |
| SRP | Utility classes with 50 unrelated static methods | Group by domain, or use standalone module functions |
| OCP | Abstract base class that still needs editing for each new subtype | The abstraction is wrong — redesign the extension point |
| LSP | Throwing `UnsupportedOperationError` in a subclass method | The class does not truly IS-A the parent — use an interface instead |
| LSP | Overriding a method to do nothing (silently swallowing) | Same — the contract is violated |
| ISP | One catch-all `IService` interface shared across layers | Split by consumer: `IReadableStore`, `IWritableStore`, etc. |
| DIP | `new ConcreteClass()` inside a constructor | Constructor-inject the dependency |
| DIP | Depending on `abstract class` when an `interface` suffices | Prefer `interface` — lighter and more flexible |

---

## When SOLID Becomes Over-Engineering

SOLID is not free — every principle adds indirection. Apply it where the cost pays off:

| Situation | Verdict |
|-----------|---------|
| A script that runs once | Skip SOLID — direct code is clearer |
| A class that will never change | Premature abstraction if you split it just in case |
| A small team with one use case | Inject dependencies only where testing demands it |
| Growing codebase with multiple contributors | SOLID pays dividends here — follow it strictly |
| Library / public API | Follow all five — consumers depend on stability |
| Rapid prototype | Ignore SOLID initially; refactor once the shape is known |

> The goal of SOLID is **changeability** — if the code never needs to change, SOLID adds cost with no return.

---

References checked via TypeScript 5.x official handbook (typescriptlang.org) for `override`, `noImplicitOverride`, `implements`, `abstract`, and class heritage behaviour.