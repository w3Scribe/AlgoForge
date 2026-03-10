---
topic: generics-with-classes
complexity: advanced
---

# 11 — Generics with Classes

> **Generics let you write one class that works safely for many types.**
> `T` is a type parameter — substituted at the call site, checked at compile time.

---

## The Core Idea

Without generics you either repeat code or lose type safety:

```ts
// ❌ Repeated — one class per type
class NumberBox {
  constructor(private value: number) {}
  getValue(): number { return this.value; }
}

class StringBox {
  constructor(private value: string) {}
  getValue(): string { return this.value; }
}

// ❌ Unsafe — any loses type information
class AnyBox {
  constructor(private value: any) {}
  getValue(): any { return this.value; }
}
```

With generics — one class, fully typed:

```ts
// ✅ Generic — reusable and type-safe
class Box<T> {
  constructor(private readonly value: T) {}

  getValue(): T {
    return this.value;
  }

  map<R>(fn: (value: T) => R): Box<R> {
    return new Box(fn(this.value));
  }
}

const numBox = new Box(42);
numBox.getValue();                  // type: number
numBox.map(n => n * 2).getValue();  // type: number — 84

const strBox = new Box("hello");
strBox.getValue();                  // type: string
strBox.map(s => s.length);          // Box<number>
```

`T` is inferred from the constructor argument — no need to write `new Box<string>("hello")`.

---

## Generic Constraints — `<T extends X>`

Constrain `T` to types that have certain properties:

```ts
interface HasId {
  id: string;
}

class Repository<T extends HasId> {
  readonly #items = new Map<string, T>();

  add(item: T): void {
    this.#items.set(item.id, item);
  }

  get(id: string): T | undefined {
    return this.#items.get(id);
  }

  getAll(): T[] {
    return [...this.#items.values()];
  }

  remove(id: string): boolean {
    return this.#items.delete(id);
  }
}

interface User {
  id:    string;
  name:  string;
  email: string;
}

interface Product {
  id:    string;
  title: string;
  price: number;
}

const users    = new Repository<User>();
const products = new Repository<Product>();

users.add({ id: "u1", name: "Alice", email: "alice@example.com" });
users.get("u1")?.name; // "Alice"

products.add({ id: "p1", title: "Keyboard", price: 79 });
products.get("p1")?.price; // 79
```

`T extends HasId` means "T must have at least an `id: string`".
You can still access `.id` inside the class body safely.

---

## Multiple Type Parameters

```ts
class Pair<A, B> {
  constructor(
    readonly first:  A,
    readonly second: B,
  ) {}

  swap(): Pair<B, A> {
    return new Pair(this.second, this.first);
  }

  map<C>(fn: (a: A, b: B) => C): C {
    return fn(this.first, this.second);
  }
}

const pair = new Pair("key", 42);
pair.first;          // type: string
pair.second;         // type: number

const swapped = pair.swap();
swapped.first;       // type: number
swapped.second;      // type: string

pair.map((k, v) => `${k}=${v}`); // "key=42"
```

---

## Generic Methods on Non-Generic Classes

A class doesn't need to be generic — individual methods can introduce their own type parameters:

```ts
class ArrayUtils {
  // Generic method on a non-generic class
  static chunk<T>(array: readonly T[], size: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      result.push(array.slice(i, i + size) as T[]);
    }
    return result;
  }

  static zip<A, B>(a: readonly A[], b: readonly B[]): Array<[A, B]> {
    const len = Math.min(a.length, b.length);
    return Array.from({ length: len }, (_, i) => [a[i]!, b[i]!]);
  }

  static groupBy<T, K extends string>(
    items: readonly T[],
    keyFn: (item: T) => K,
  ): Record<K, T[]> {
    const result = {} as Record<K, T[]>;
    for (const item of items) {
      const key = keyFn(item);
      (result[key] ??= []).push(item);
    }
    return result;
  }
}

ArrayUtils.chunk([1, 2, 3, 4, 5], 2);
// [[1, 2], [3, 4], [5]]

ArrayUtils.zip(["a", "b", "c"], [1, 2, 3]);
// [["a", 1], ["b", 2], ["c", 3]]

ArrayUtils.groupBy(
  [{ role: "admin", name: "Alice" }, { role: "user", name: "Bob" }, { role: "admin", name: "Carol" }],
  item => item.role,
);
// { admin: [{...Alice}, {...Carol}], user: [{...Bob}] }
```

---

## Generic Interfaces Implemented by Generic Classes

```ts
interface Cache<K, V> {
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  readonly size: number;
}

class MapCache<K, V> implements Cache<K, V> {
  readonly #store = new Map<K, V>();

  get(key: K): V | undefined        { return this.#store.get(key); }
  set(key: K, value: V): void       { this.#store.set(key, value); }
  has(key: K): boolean              { return this.#store.has(key); }
  delete(key: K): boolean           { return this.#store.delete(key); }
  clear(): void                     { this.#store.clear(); }
  get size(): number                { return this.#store.size; }
}

// Any class satisfying Cache<K,V> can be swapped in
function memoize<K, V>(
  fn: (key: K) => V,
  cache: Cache<K, V>,
): (key: K) => V {
  return (key: K): V => {
    if (cache.has(key)) return cache.get(key)!;
    const value = fn(key);
    cache.set(key, value);
    return value;
  };
}

const cache  = new MapCache<number, number>();
const square = memoize((n: number) => n * n, cache);

square(5);  // 25 — computed
square(5);  // 25 — from cache
cache.size; // 1
```

---

## Default Type Parameters (TS 2.3+)

Provide a default so callers don't always have to specify:

```ts
class EventEmitter<EventMap extends Record<string, unknown> = Record<string, unknown>> {
  readonly #listeners = new Map<keyof EventMap, Set<(data: unknown) => void>>();

  on<K extends keyof EventMap>(
    event: K,
    listener: (data: EventMap[K]) => void,
  ): this {
    const set = this.#listeners.get(event) ?? new Set();
    set.add(listener as (data: unknown) => void);
    this.#listeners.set(event, set);
    return this;
  }

  emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    this.#listeners.get(event)?.forEach(fn => fn(data));
  }
}

// Typed event map — fully type-safe listeners
type AppEvents = {
  login:  { userId: string };
  logout: { userId: string };
  error:  { message: string; code: number };
};

const emitter = new EventEmitter<AppEvents>();

emitter.on("login",  ({ userId }) => console.log(`User ${userId} logged in`));
emitter.on("error",  ({ message, code }) => console.error(`${code}: ${message}`));

emitter.emit("login", { userId: "u1" });         // ✅
// emitter.emit("login", { userId: 42 });        // ❌ userId must be string
// emitter.emit("unknown", {});                  // ❌ not in AppEvents
```

---

## Bounded Generic — `keyof` Constraint

Safely access known properties of an object:

```ts
function pluck<T, K extends keyof T>(
  items: readonly T[],
  key: K,
): Array<T[K]> {
  return items.map(item => item[key]);
}

const users = [
  { id: 1, name: "Alice", active: true },
  { id: 2, name: "Bob",   active: false },
];

pluck(users, "name");   // ["Alice", "Bob"]  — type: string[]
pluck(users, "id");     // [1, 2]            — type: number[]
pluck(users, "active"); // [true, false]     — type: boolean[]
// pluck(users, "xyz"); // ❌ "xyz" is not a key of the element type
```

---

## Real-World Pattern — Generic Result Type

Avoid throwing exceptions; encode success/failure in the type:

```ts
type Ok<T>  = { readonly ok: true;  readonly value: T };
type Err<E> = { readonly ok: false; readonly error: E };
type Result<T, E = Error> = Ok<T> | Err<E>;

const ok  = <T>(value: T): Ok<T>   => ({ ok: true,  value });
const err = <E>(error: E): Err<E>  => ({ ok: false, error });

class UserService {
  readonly #users = new Map<string, { id: string; email: string }>();

  find(id: string): Result<{ id: string; email: string }, string> {
    const user = this.#users.get(id);
    return user ? ok(user) : err(`User ${id} not found`);
  }

  create(id: string, email: string): Result<{ id: string; email: string }, string> {
    if (this.#users.has(id)) return err(`User ${id} already exists`);
    const user = { id, email };
    this.#users.set(id, user);
    return ok(user);
  }
}

const svc = new UserService();
const result = svc.create("u1", "alice@example.com");

if (result.ok) {
  console.log(result.value.email); // "alice@example.com"
} else {
  console.error(result.error);     // never reached here
}
```

---

## Visualization

```mermaid
flowchart TD
    GenericClass["class Box&lt;T&gt;"]
    NumBox["Box&lt;number&gt;\nvalue: number"]
    StrBox["Box&lt;string&gt;\nvalue: string"]
    UserRepo["Repository&lt;User&gt;\nmap: Map&lt;string, User&gt;"]
    ProdRepo["Repository&lt;Product&gt;\nmap: Map&lt;string, Product&gt;"]

    GenericClass -->|"T = number"| NumBox
    GenericClass -->|"T = string"| StrBox
    GenericClass -->|"T = User\nextends HasId"| UserRepo
    GenericClass -->|"T = Product\nextends HasId"| ProdRepo

    style GenericClass fill:#1e3a5f,color:#eff6ff
    style NumBox       fill:#14532d,color:#f0fdf4
    style StrBox       fill:#14532d,color:#f0fdf4
    style UserRepo     fill:#713f12,color:#fefce8
    style ProdRepo     fill:#713f12,color:#fefce8
```

```
  class Box<T>
  ┌─────────────────────────────┐
  │  T — substituted at use     │
  │                             │
  │  new Box(42)   → T=number   │──► getValue(): number
  │  new Box("hi") → T=string   │──► getValue(): string
  │  new Box(user) → T=User     │──► getValue(): User
  └─────────────────────────────┘

  T extends HasId  (constraint)
  ┌─────────────────────────────┐
  │ T must have: id: string     │
  │ Inside class body, .id is   │
  │ always safely accessible    │
  └─────────────────────────────┘
```

---

## Generics Cheat Sheet

| Syntax | Meaning |
|--------|---------|
| `class Foo<T>` | `T` is a type parameter for the whole class |
| `<T extends X>` | `T` must structurally satisfy `X` |
| `<T = DefaultType>` | `T` defaults to `DefaultType` if not specified |
| `<K extends keyof T>` | `K` must be a known key of `T` |
| `method<R>(fn: (t: T) => R): R` | Method introduces its own type parameter `R` |
| `interface I<K, V>` | Generic interface — class must supply both `K` and `V` |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `new T()` inside a class | Not allowed — TypeScript doesn't know `T` is constructible. Pass a factory: `(new () => T)` |
| `typeof T` at runtime | Erased — generics exist at compile time only. Use `instanceof` with a concrete class |
| Storing `T[]` as a field | Safe — arrays of `T` work fine as long as you don't need runtime type checks |
| Circular generic reference | Allowed: `class Tree<T> { children: Tree<T>[] = [] }` |
| `extends` on multiple constraints | Use intersection: `<T extends HasId & HasName>` |
| `noUncheckedIndexedAccess` | Array access `arr[i]` returns `T | undefined` — use `!` only when bounds are guaranteed |

---

## When NOT to Use Generics

| Situation | Why it's wrong | Alternative |
|-----------|---------------|-------------|
| The class only ever operates on one type | Unnecessary abstraction | Concrete typed class |
| You're using `T` but only ever pass `unknown` to it | Not using the type safety | Use `unknown` directly |
| Deep nested generics `Foo<Bar<Baz<T>>>` | Unreadable, hard to maintain | Flatten with type aliases |
| Generics just to avoid writing the type twice | Cosmetic use | Type alias |
| Runtime type checks on `T` (like `T instanceof X`) | Generics are erased at runtime | Pass a type guard or factory function as a parameter |