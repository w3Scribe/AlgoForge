---
topic: oop-design-patterns
complexity: advanced
---

# 15 — OOP Design Patterns

> **Design patterns are proven solutions to recurring structural problems in object-oriented code.**
> They are not library APIs — they are blueprints you implement yourself, adapted to your context.

---

## The Four Patterns Covered

| Pattern | Category | Core Idea |
|---------|----------|-----------|
| Strategy | Behavioral | Swap algorithms at runtime without changing the caller |
| Observer | Behavioral | Notify many dependents when one object changes state |
| Factory | Creational | Delegate object construction to a dedicated method or class |
| Decorator | Structural | Add behavior to an object without changing its class |

---

## 1 — Strategy

> Define a family of algorithms, encapsulate each one, and make them interchangeable.

The caller depends on a **strategy interface** — the concrete algorithm is injected.

```ts
// --- Strategy interface ---
interface SortStrategy<T> {
  sort(items: T[], compareFn: (a: T, b: T) => number): T[];
}

// --- Concrete strategies ---
class QuickSort<T> implements SortStrategy<T> {
  sort(items: T[], compareFn: (a: T, b: T) => number): T[] {
    if (items.length <= 1) return items;
    const [pivot, ...rest] = items;
    const left  = rest.filter(x => compareFn(x, pivot!) < 0);
    const right = rest.filter(x => compareFn(x, pivot!) >= 0);
    return [
      ...this.sort(left, compareFn),
      pivot!,
      ...this.sort(right, compareFn),
    ];
  }
}

class StableSort<T> implements SortStrategy<T> {
  sort(items: T[], compareFn: (a: T, b: T) => number): T[] {
    return [...items].sort(compareFn); // JS Array.sort is stable in V8 (Node 11+)
  }
}

// --- Context: uses the strategy ---
class DataGrid<T> {
  #strategy: SortStrategy<T>;

  constructor(strategy: SortStrategy<T>) {
    this.#strategy = strategy;
  }

  // Swap strategy at runtime
  setStrategy(strategy: SortStrategy<T>): void {
    this.#strategy = strategy;
  }

  render(items: T[], compareFn: (a: T, b: T) => number): T[] {
    return this.#strategy.sort(items, compareFn);
  }
}

// Usage
const grid = new DataGrid(new StableSort<number>());
grid.render([3, 1, 4, 1, 5], (a, b) => a - b); // [1, 1, 3, 4, 5]

grid.setStrategy(new QuickSort<number>());
grid.render([3, 1, 4, 1, 5], (a, b) => a - b); // [1, 1, 3, 4, 5]
```

**Real-world uses:** animation easing functions (GSAP eases), compression algorithms, payment processors, authentication strategies (Passport.js).

---

## 2 — Observer

> Define a one-to-many dependency so that when one object changes state, all dependents are notified automatically.

```ts
// --- Observer contract ---
interface Observer<T> {
  update(event: string, data: T): void;
}

// --- Subject (Observable) ---
class EventBus<EventMap extends Record<string, unknown>> {
  readonly #listeners = new Map<
    keyof EventMap,
    Set<Observer<EventMap[keyof EventMap]>>
  >();

  subscribe<K extends keyof EventMap>(
    event: K,
    observer: Observer<EventMap[K]>,
  ): () => void {
    const set = this.#listeners.get(event) ?? new Set();
    set.add(observer as Observer<EventMap[keyof EventMap]>);
    this.#listeners.set(event, set);

    // Return an unsubscribe function
    return () => set.delete(observer as Observer<EventMap[keyof EventMap]>);
  }

  notify<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    this.#listeners.get(event)?.forEach(obs => {
      obs.update(event as string, data as EventMap[keyof EventMap]);
    });
  }
}

// --- Concrete observers ---
type AppEvents = {
  "user:login":  { userId: string; timestamp: Date };
  "user:logout": { userId: string };
  "cart:update": { itemCount: number };
};

class AuditLogger implements Observer<AppEvents[keyof AppEvents]> {
  update(event: string, data: AppEvents[keyof AppEvents]): void {
    console.log(`[AUDIT] ${event}:`, JSON.stringify(data));
  }
}

class MetricsCollector implements Observer<AppEvents[keyof AppEvents]> {
  readonly #counts: Partial<Record<string, number>> = {};

  update(event: string, _data: AppEvents[keyof AppEvents]): void {
    this.#counts[event] = (this.#counts[event] ?? 0) + 1;
  }

  getCount(event: string): number {
    return this.#counts[event] ?? 0;
  }
}

// Usage
const bus     = new EventBus<AppEvents>();
const logger  = new AuditLogger();
const metrics = new MetricsCollector();

const unsubscribe = bus.subscribe("user:login", logger);
bus.subscribe("user:login",  metrics);
bus.subscribe("user:logout", metrics);

bus.notify("user:login",  { userId: "u1", timestamp: new Date() });
bus.notify("user:logout", { userId: "u1" });

metrics.getCount("user:login");  // 1
metrics.getCount("user:logout"); // 1

unsubscribe(); // logger no longer receives events
```

**Real-world uses:** DOM `addEventListener`, RxJS, Redux store subscriptions, React context updates, Node.js `EventEmitter`, Vite HMR broadcast.

---

## 3 — Factory

> Define an interface for creating objects, but let subclasses or methods decide which class to instantiate.

### Simple Factory Method

```ts
type LogLevel = "debug" | "info" | "warn" | "error";

interface Logger {
  log(level: LogLevel, message: string): void;
}

class ConsoleLogger implements Logger {
  log(level: LogLevel, message: string): void {
    const prefix = `[${level.toUpperCase()}]`;
    if (level === "error") console.error(prefix, message);
    else if (level === "warn") console.warn(prefix, message);
    else console.log(prefix, message);
  }
}

class JsonLogger implements Logger {
  log(level: LogLevel, message: string): void {
    process.stdout.write(
      JSON.stringify({ level, message, ts: new Date().toISOString() }) + "\n",
    );
  }
}

class SilentLogger implements Logger {
  log(_level: LogLevel, _message: string): void { /* no-op */ }
}

// Factory function — one place decides which impl to create
function createLogger(env: string): Logger {
  if (env === "test")       return new SilentLogger();
  if (env === "production") return new JsonLogger();
  return new ConsoleLogger();
}

const logger = createLogger(process.env["NODE_ENV"] ?? "development");
logger.log("info", "Server started");
```

### Abstract Factory — Families of Objects

```ts
interface Button  { render(): string; onClick(): void; }
interface Input   { render(): string; onChange(v: string): void; }

// Abstract factory — creates a family of related UI components
interface UIFactory {
  createButton(label: string): Button;
  createInput(placeholder: string): Input;
}

// Concrete factory 1 — web
class WebUIFactory implements UIFactory {
  createButton(label: string): Button {
    return {
      render:  () => `<button>${label}</button>`,
      onClick: () => console.log(`Web button "${label}" clicked`),
    };
  }

  createInput(placeholder: string): Input {
    return {
      render:    () => `<input placeholder="${placeholder}">`,
      onChange:  (v) => console.log(`Web input changed: ${v}`),
    };
  }
}

// Concrete factory 2 — mobile (React Native style)
class MobileUIFactory implements UIFactory {
  createButton(label: string): Button {
    return {
      render:  () => `<TouchableOpacity><Text>${label}</Text></TouchableOpacity>`,
      onClick: () => console.log(`Mobile button "${label}" tapped`),
    };
  }

  createInput(placeholder: string): Input {
    return {
      render:   () => `<TextInput placeholder="${placeholder}" />`,
      onChange: (v) => console.log(`Mobile input changed: ${v}`),
    };
  }
}

// Client depends only on the abstract factory
function buildLoginForm(factory: UIFactory): void {
  const emailInput  = factory.createInput("Email");
  const submitBtn   = factory.createButton("Log In");

  console.log(emailInput.render());
  console.log(submitBtn.render());
}

buildLoginForm(new WebUIFactory());
buildLoginForm(new MobileUIFactory());
```

**Real-world uses:** `React.createElement` / JSX, database driver factories, test fixture factories, `document.createElement`, Vite plugin factories.

---

## 4 — Decorator

> Attach additional responsibilities to an object dynamically.
> Decorators provide a flexible alternative to subclassing for extending functionality.

```ts
// --- Component interface ---
interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown): Promise<T>;
}

// --- Concrete component ---
class FetchHttpClient implements HttpClient {
  async get<T>(url: string): Promise<T> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
    return res.json() as Promise<T>;
  }

  async post<T>(url: string, body: unknown): Promise<T> {
    const res = await fetch(url, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`POST ${url} failed: ${res.status}`);
    return res.json() as Promise<T>;
  }
}

// --- Decorator base — wraps another HttpClient ---
abstract class HttpClientDecorator implements HttpClient {
  constructor(protected readonly client: HttpClient) {}
  abstract get<T>(url: string): Promise<T>;
  abstract post<T>(url: string, body: unknown): Promise<T>;
}

// --- Concrete decorator 1: retry ---
class RetryDecorator extends HttpClientDecorator {
  constructor(
    client: HttpClient,
    private readonly maxRetries = 3,
  ) {
    super(client);
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;
        if (attempt < this.maxRetries) {
          await new Promise(r => setTimeout(r, 2 ** attempt * 100));
        }
      }
    }
    throw lastError;
  }

  get<T>(url: string): Promise<T> {
    return this.withRetry(() => this.client.get<T>(url));
  }

  post<T>(url: string, body: unknown): Promise<T> {
    return this.withRetry(() => this.client.post<T>(url, body));
  }
}

// --- Concrete decorator 2: logging ---
class LoggingDecorator extends HttpClientDecorator {
  async get<T>(url: string): Promise<T> {
    console.log(`→ GET ${url}`);
    const start = Date.now();
    try {
      const result = await this.client.get<T>(url);
      console.log(`← GET ${url} (${Date.now() - start}ms)`);
      return result;
    } catch (err) {
      console.error(`✗ GET ${url} failed`, err);
      throw err;
    }
  }

  async post<T>(url: string, body: unknown): Promise<T> {
    console.log(`→ POST ${url}`);
    const start = Date.now();
    try {
      const result = await this.client.post<T>(url, body);
      console.log(`← POST ${url} (${Date.now() - start}ms)`);
      return result;
    } catch (err) {
      console.error(`✗ POST ${url} failed`, err);
      throw err;
    }
  }
}

// --- Concrete decorator 3: auth ---
class AuthDecorator extends HttpClientDecorator {
  constructor(
    client: HttpClient,
    private readonly getToken: () => string,
  ) {
    super(client);
  }

  // In a real implementation you would inject the token into the request.
  // Shown here as a pass-through with token retrieval side effect.
  get<T>(url: string): Promise<T> {
    const _token = this.getToken(); // available for header injection
    return this.client.get<T>(url);
  }

  post<T>(url: string, body: unknown): Promise<T> {
    const _token = this.getToken();
    return this.client.post<T>(url, body);
  }
}

// --- Compose decorators ---
const client: HttpClient =
  new LoggingDecorator(
    new RetryDecorator(
      new AuthDecorator(
        new FetchHttpClient(),
        () => localStorage.getItem("token") ?? "",
      ),
      3,
    ),
  );

// client.get("/api/users") now has: logging + retry + auth + real fetch
```

**Real-world uses:** Express/Koa middleware chains, React HOCs, `class-transformer` decorators, `typeorm` column decorators, Vite plugin pipeline, `winston` transports.

---

## Visualization

```mermaid
flowchart TD
    subgraph Strategy
        SCtx["DataGrid\n(context)"]
        SI["SortStrategy\n(interface)"]
        SS1["StableSort"]
        SS2["QuickSort"]
        SCtx -->|"depends on"| SI
        SI <|.. SS1
        SI <|.. SS2
    end

    subgraph Observer
        OSubj["EventBus\n(subject)"]
        OObs["Observer\n(interface)"]
        OC1["AuditLogger"]
        OC2["MetricsCollector"]
        OSubj -->|"notifies"| OObs
        OObs <|.. OC1
        OObs <|.. OC2
    end

    subgraph Factory
        FF["createLogger()\n(factory)"]
        FL1["ConsoleLogger"]
        FL2["JsonLogger"]
        FL3["SilentLogger"]
        FF -->|"creates"| FL1
        FF -->|"creates"| FL2
        FF -->|"creates"| FL3
    end

    subgraph Decorator
        DC["FetchHttpClient\n(concrete)"]
        DR["RetryDecorator"]
        DL["LoggingDecorator"]
        DC -->|"wrapped by"| DR
        DR -->|"wrapped by"| DL
    end
```

```
Strategy                Observer               Factory               Decorator
────────────────         ──────────────         ─────────────         ──────────────────
Context ──► interface    Subject ──► many       Factory ──► create    Wrapper(Wrapper(Core))
           │                        observers              objects              │
     ┌─────┤                                                           adds behavior
     │     │                                                           at each layer
   Algo1  Algo2
   (swap)
```

---

## Pattern Decision Guide

| You want to... | Use |
|----------------|-----|
| Swap an algorithm or behavior at runtime | Strategy |
| Broadcast state changes to many listeners | Observer |
| Centralize and control object creation | Factory |
| Add capabilities without changing the original class | Decorator |
| Share state between many related classes | Abstract Class |
| Enforce a contract across unrelated classes | Interface |
| Add behaviors to multiple unrelated classes | Mixin |

---

## Combining Patterns

Patterns work together — most real systems use several at once:

```ts
// Strategy + Observer + Factory in one system

type PaymentMethod = "card" | "paypal" | "crypto";

interface PaymentStrategy {
  charge(amount: number): Promise<{ success: boolean; txId: string }>;
}

// Factory creates the right strategy
function createPaymentStrategy(method: PaymentMethod): PaymentStrategy {
  switch (method) {
    case "card":   return new CardStrategy();
    case "paypal": return new PayPalStrategy();
    case "crypto": return new CryptoStrategy();
  }
}

class CardStrategy implements PaymentStrategy {
  async charge(amount: number) {
    return { success: true, txId: `card-${amount}-${Date.now()}` };
  }
}

class PayPalStrategy implements PaymentStrategy {
  async charge(amount: number) {
    return { success: true, txId: `pp-${amount}-${Date.now()}` };
  }
}

class CryptoStrategy implements PaymentStrategy {
  async charge(amount: number) {
    return { success: true, txId: `crypto-${amount}-${Date.now()}` };
  }
}

type CheckoutEvents = {
  "payment:success": { txId: string; amount: number };
  "payment:failure": { reason: string };
};

class Checkout {
  #strategy: PaymentStrategy;
  readonly #bus: EventBus<CheckoutEvents>;

  constructor(method: PaymentMethod, bus: EventBus<CheckoutEvents>) {
    this.#strategy = createPaymentStrategy(method); // Factory
    this.#bus = bus;
  }

  setMethod(method: PaymentMethod): void {
    this.#strategy = createPaymentStrategy(method); // Strategy swap
  }

  async pay(amount: number): Promise<void> {
    try {
      const result = await this.#strategy.charge(amount); // Strategy
      this.#bus.notify("payment:success", { txId: result.txId, amount }); // Observer
    } catch (err) {
      this.#bus.notify("payment:failure", { reason: String(err) });
    }
  }
}
```

---

## Edge Cases & Production Notes

| Case | Behavior / Risk |
|------|----------------|
| Strategy — null strategy | Guard against `undefined` strategy; default to a safe no-op |
| Observer — memory leaks | Observers that are never unsubscribed hold references and prevent GC. Always return and call the unsubscribe function |
| Observer — synchronous errors | One observer throwing will abort notification for subsequent observers — wrap in try/catch inside `notify` |
| Factory — invalid input | Throw a descriptive error or return a null object rather than silently returning `undefined` |
| Decorator — deep chains | Each wrapper adds a frame to call stacks; very deep chains (10+) impact stack traces and debugging |
| Decorator — interface drift | If the base interface changes, all decorators must update — use abstract decorator base class to catch misses at compile time |
| Combining patterns | Keep each class small and focused; the combination should emerge from composition, not from cramming all patterns into one class |

---

## When NOT to Use These Patterns

| Pattern | Avoid when |
|---------|-----------|
| Strategy | You only ever have one algorithm. Don't abstract prematurely. |
| Observer | The notification chain is synchronous and deeply ordered — use direct calls instead. Async observer chains are hard to debug. |
| Factory | The construction is trivial (`new Foo()`). A factory adds indirection with no payoff. |
| Decorator | You're adding behavior to every instance of a class. Use class extension or a mixin instead. Decorators shine when behavior is *selectively* added. |
| Any pattern | If you're introducing a pattern to follow a convention rather than to solve a real structural problem, don't. |