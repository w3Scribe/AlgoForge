---
topic: set
frequency: high
primary_stack: [node, bun, react]
complexity: simple
---

# Set

## What is it?

A **Set** is a collection of **unique values** — duplicates are silently ignored.

The defining property is **membership testing**: "is this value in the set?" — answered in O(1), not O(n) like an array scan.

---

## Core Operations

| Operation | Description | Time |
|-----------|-------------|------|
| `add(x)` | Insert value (no-op if already present) | O(1) avg |
| `has(x)` | Check membership | O(1) avg |
| `delete(x)` | Remove value | O(1) avg |
| `size` | Number of unique elements | O(1) |
| `clear()` | Remove all elements | O(n) |

Space: **O(n)**

> "avg" means average case. Hash collisions can degrade to O(n) worst case, but this is rare with a good hash function.

---

## Mental Model

```
Array:   [1, 2, 2, 3, 1]      ← duplicates allowed, membership = O(n) scan
Set:     {1, 2, 3}            ← duplicates impossible, membership = O(1)
```

Internally a Set is a **hash table** — each value is hashed to a bucket index.
`has(x)` computes `hash(x)`, jumps directly to that bucket, checks equality.
No traversal. No comparison loop.

---

## How a Hash Set Works Internally

```
add("apple")
  hash("apple") → 3
  buckets[3] → ["apple"]

add("banana")
  hash("banana") → 7
  buckets[7] → ["banana"]

has("apple")
  hash("apple") → 3
  buckets[3].includes("apple") → true   ← O(1)

has("grape")
  hash("grape") → 5
  buckets[5] → empty → false            ← O(1)
```

Collision (two values hash to same bucket) is resolved by chaining or open addressing.
JS engines handle this automatically — you never manage buckets manually.

---

## Implementation

JS/TS `Set` is built-in and production-grade. You rarely need to implement one from scratch.

```ts
// Built-in Set — use this in production
const seen = new Set<string>();

seen.add("a");
seen.add("b");
seen.add("a");   // no-op — already present

seen.has("a");   // true  — O(1)
seen.has("z");   // false — O(1)
seen.size;       // 2

seen.delete("a");
seen.size;       // 1
```

### Custom typed wrapper — when you need a richer API

```ts
export class TypedSet<T> {
  readonly #inner: Set<T>;

  constructor(initial?: readonly T[]) {
    this.#inner = new Set(initial);
  }

  add(value: T): this {
    this.#inner.add(value);
    return this; // fluent
  }

  has(value: T): boolean {
    return this.#inner.has(value);
  }

  delete(value: T): boolean {
    return this.#inner.delete(value);
  }

  get size(): number {
    return this.#inner.size;
  }

  // Set operations not on the built-in
  union(other: TypedSet<T>): TypedSet<T> {
    return new TypedSet([...this.#inner, ...other.#inner]);
  }

  intersection(other: TypedSet<T>): TypedSet<T> {
    return new TypedSet([...this.#inner].filter(v => other.has(v)));
  }

  difference(other: TypedSet<T>): TypedSet<T> {
    return new TypedSet([...this.#inner].filter(v => !other.has(v)));
  }

  isSubsetOf(other: TypedSet<T>): boolean {
    for (const v of this.#inner) {
      if (!other.has(v)) return false;
    }
    return true;
  }

  [Symbol.iterator](): IterableIterator<T> {
    return this.#inner[Symbol.iterator]();
  }
}
```

---

## Visualization

```mermaid
flowchart TD
    A([add / has / delete]) --> H["hash(value)"]
    H --> B["bucket index"]
    B --> C{bucket empty?}
    C -->|yes - add| D["store value in bucket"]
    C -->|no  - has| E["compare with existing\nreturn true/false"]
    C -->|collision| F["chain: append to bucket list"]
```

### Set operations

```
A = {1, 2, 3}     B = {2, 3, 4}

union(A, B)        = {1, 2, 3, 4}   ← everything
intersection(A, B) = {2, 3}         ← only shared
difference(A, B)   = {1}            ← in A but not B
```

---

## Where Sets Appear in Real Systems

| System | How Set is used |
|--------|-----------------|
| **React `useEffect` deps** | Internally compared as a set — referential equality per item |
| **Vite module graph** | `Set<string>` tracks which module IDs have been processed during HMR |
| **ESLint / TypeScript** | `Set<string>` tracks visited file paths during dependency graph traversal |
| **Deduplication middleware** | Request IDs stored in a Set to detect and drop duplicate submissions |
| **CSS-in-JS (e.g. Stitches)** | Injected class names tracked in a Set to avoid re-injecting rules |
| **WebSocket room membership** | Each room holds a `Set<WebSocket>` of connected clients |

---

## Array vs Set — The Core Tradeoff

```
Problem: find duplicates in a list of 1,000,000 user IDs

Array approach:
  for each id:
    if array.includes(id) → O(n) scan each time
  Total: O(n²) — 1,000,000,000,000 operations

Set approach:
  for each id:
    if set.has(id) → O(1) each time
  Total: O(n) — 1,000,000 operations
```

Any time you write `array.includes()` or `array.indexOf()` in a hot loop — that is a signal to replace the array with a Set.

---

## Object Keys as Set Members

JS `Set` uses **SameValueZero** equality. This means:

```ts
const s = new Set<object>();
const a = { id: 1 };
const b = { id: 1 };

s.add(a);
s.has(a); // true  — same reference
s.has(b); // false — different reference, even though value looks identical
```

For value-based deduplication of objects, use a `Set<string>` with a serialized key:

```ts
const seen = new Set<string>();
const dedup = <T extends Record<string, unknown>>(items: T[], key: keyof T): T[] =>
  items.filter(item => {
    const k = String(item[key]);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `add` duplicate | Silently ignored — size unchanged |
| `delete` non-existent value | Returns `false`, set unchanged |
| `NaN` | `Set` treats all `NaN` as equal — `add(NaN)` twice → only one entry |
| `-0` and `+0` | Treated as equal — only one stored |
| Object values | Identity-based — two objects with same shape are two distinct members |

---

## When NOT to Use a Set

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need key → value mapping | Set stores values only, no associated data | Map |
| Need ordered deduplication with index access | Set has no index | Array with manual dedup |
| Need to count occurrences | Set only tracks presence, not frequency | `Map<T, number>` |
| Values are objects needing value-equality | Reference equality causes false negatives | `Set<string>` with serialized key |