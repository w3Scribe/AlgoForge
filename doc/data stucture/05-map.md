---
topic: map
frequency: high
primary_stack: [node, bun, react]
complexity: simple
---

# Map

## What is it?

A **Map** is a collection of **key → value** pairs where every key is unique.

The defining property: look up, insert, or delete a value by its key in **O(1)** average time — regardless of how many entries exist.

---

## Core Operations

| Operation | Description | Time |
|-----------|-------------|------|
| `set(k, v)` | Insert or update key → value | O(1) avg |
| `get(k)` | Retrieve value by key | O(1) avg |
| `has(k)` | Check if key exists | O(1) avg |
| `delete(k)` | Remove key-value pair | O(1) avg |
| `size` | Number of entries | O(1) |
| `clear()` | Remove all entries | O(n) |

Space: **O(n)**

---

## Mental Model

```
Map is a lookup table — given a key, jump directly to its value.
No scanning. No comparing every entry.

set("user:1", { name: "Alice" })
set("user:2", { name: "Bob" })

get("user:1") → { name: "Alice" }   ← O(1), direct
get("user:9") → undefined           ← O(1), direct miss
```

Internally a Map is a **hash table** — the key is hashed to a bucket index,
the value is stored there. `get(k)` hashes `k`, jumps to that bucket, returns
the value. No traversal.

---

## How a Hash Map Works Internally

```
set("name", "Alice")
  hash("name") → bucket 4
  buckets[4] = { key: "name", value: "Alice" }

set("role", "admin")
  hash("role") → bucket 9
  buckets[9] = { key: "role", value: "admin" }

get("name")
  hash("name") → bucket 4
  return buckets[4].value   → "Alice"   ← one jump, O(1)

get("age")
  hash("age") → bucket 2
  buckets[2] → empty        → undefined ← one jump, O(1)
```

**Collision** — two keys hash to the same bucket — is resolved by chaining
(a list of entries per bucket) or open addressing. JS engines handle this
automatically.

---

## Map vs Plain Object `{}`

This is one of the most common JS mistakes. They look similar but behave differently.

| Feature | `Map` | `{}` (object) |
|---------|-------|---------------|
| Key types | Any value — objects, numbers, functions | String or Symbol only |
| Key order | Insertion order guaranteed | Not guaranteed (in practice usually preserved) |
| `size` | O(1) built-in property | Must count manually |
| Prototype pollution | No prototype — no inherited keys | Has prototype — `"toString"`, `"constructor"` etc. are keys |
| Iteration | `for...of`, `entries()`, `keys()`, `values()` | `for...in` iterates prototype chain too |
| Performance | Optimized for frequent add/delete | Optimized for fixed shape (V8 hidden classes) |

**Rule:** Use `Map` when keys are dynamic, unknown at compile time, or non-string.
Use a typed object / `Record<K, V>` when the shape is fixed and known.

---

## Implementation

JS/TS `Map` is built-in and production-grade. Use it directly.

```ts
// Built-in Map
const cache = new Map<string, number>();

cache.set("hits", 0);
cache.set("hits", cache.get("hits")! + 1); // update
cache.get("hits");   // 1
cache.has("hits");   // true
cache.delete("hits");
cache.size;          // 0
```

### Pattern — frequency counter

The single most common Map pattern in real code:

```ts
const frequency = <T>(items: readonly T[]): Map<T, number> => {
  const map = new Map<T, number>();
  for (const item of items) {
    map.set(item, (map.get(item) ?? 0) + 1);
  }
  return map;
};

frequency(["a", "b", "a", "c", "b", "a"]);
// Map { "a" → 3, "b" → 2, "c" → 1 }
```

### Pattern — groupBy

```ts
const groupBy = <T, K>(
  items: readonly T[],
  keyFn: (item: T) => K
): Map<K, T[]> => {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const group = map.get(key) ?? [];
    group.push(item);
    map.set(key, group);
  }
  return map;
};

groupBy(users, u => u.role);
// Map { "admin" → [...], "viewer" → [...] }
```

### Pattern — memoization

```ts
const memoize = <Args extends readonly unknown[], R>(
  fn: (...args: Args) => R
): ((...args: Args) => R) => {
  const cache = new Map<string, R>();
  return (...args: Args): R => {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key) as R;
    const result = fn(...args);
    cache.set(key, result);
    return result;
  };
};
```

---

## Visualization

```mermaid
flowchart TD
    K([key]) --> H["hash(key)"]
    H --> I["bucket index"]
    I --> B{bucket state}
    B -->|empty| S["store key+value"]
    B -->|same key| U["update value"]
    B -->|collision - diff key| C["chain: append to bucket list"]
    B -->|get| R["return value"]
```

### Map patterns at a glance

```
frequency counter:
  items → Map<item, count>
  "a","b","a" → { a:2, b:1 }

groupBy:
  items → Map<group, item[]>
  users by role → { admin:[...], viewer:[...] }

memoization:
  args → Map<serializedArgs, result>
  fn(1,2) → { "[1,2]": 3 }

index / lookup table:
  id → Map<id, entity>
  get user by id in O(1)
```

---

## Where Maps Appear in Real Systems

| System | How Map is used |
|--------|-----------------|
| **React reconciler** | `Map<fiber, effect>` tracks effects per component instance |
| **Vite module graph** | `Map<string, ModuleNode>` — module ID → parsed module |
| **TanStack Query** | `Map<queryKey, QueryObserver[]>` — query → active subscribers |
| **Node.js `EventEmitter`** | `Map<event, listener[]>` — event name → handler list |
| **Express / Hono routing** | Route trie backed by Maps — path segment → handler |
| **i18n libraries** | `Map<locale, Map<key, string>>` — nested lookup tables |
| **WebSocket servers** | `Map<clientId, WebSocket>` — ID → live socket reference |

---

## Iteration Order

Unlike a plain object, `Map` guarantees **insertion order** — entries come out
in the order they were added.

```ts
const m = new Map<string, number>();
m.set("c", 3);
m.set("a", 1);
m.set("b", 2);

[...m.keys()]    // ["c", "a", "b"] — insertion order preserved
[...m.values()]  // [3, 1, 2]
[...m.entries()] // [["c",3], ["a",1], ["b",2]]

for (const [key, value] of m) {
  console.log(key, value);
}
```

This makes `Map` suitable as an ordered index — something a plain object
cannot reliably provide.

---

## Object Keys in a Map

`Map` uses **SameValueZero** for key equality — same as `Set`.

```ts
const m = new Map<object, string>();
const key = { id: 1 };
m.set(key, "Alice");

m.get(key);          // "Alice"  — same reference
m.get({ id: 1 });    // undefined — different reference, same shape
```

When you need value-based object keys, serialize to a string:

```ts
const m = new Map<string, string>();
m.set(JSON.stringify({ id: 1 }), "Alice");
m.get(JSON.stringify({ id: 1 })); // "Alice"
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `get` missing key | Returns `undefined` — always check with `has` or use `?? default` |
| `set` existing key | Overwrites silently — no error, no duplicate |
| `NaN` as key | Treated as equal to itself — `set(NaN, 1)` then `get(NaN)` → `1` |
| Object as key | Identity-based — two objects with same shape are different keys |
| Iterating while mutating | Undefined behavior — complete iteration or collect keys first |

---

## When NOT to Use a Map

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Fixed, known shape at compile time | Map adds overhead; V8 can't optimize with hidden classes | Typed `interface` or `Record<K, V>` |
| JSON serialization needed | `JSON.stringify(map)` → `{}` — Map does not serialize | Plain object or custom serializer |
| Only need membership testing | Map tracks values you never use | `Set<K>` |
| Sorted key iteration required | Map preserves insertion order, not sort order | `Map` + sort on read, or a sorted structure |