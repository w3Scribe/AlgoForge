---
topic: lru-cache
frequency: high
primary_stack: [node, bun, react]
complexity: moderate
---

# LRU Cache

## 1. Problem Description

**Engineering Question:** How do you keep a bounded in-memory cache where the least-recently-used entry is automatically evicted when capacity is full?

**Why it exists in production:**
Unbounded caches OOM the process. LRU works because of **temporal locality** — data touched recently is likely to be touched again. It is the default eviction policy across Redis, CDNs, browser HTTP caches, and build tools.

---

## 2. Real-World Usage

| System | Where LRU appears |
|---|---|
| `lru-cache` (npm) | Vite, Prettier, ESLint, TypeScript compiler — module resolution, AST caching |
| TanStack Query | Evicts inactive query entries after `gcTime` using reference-counted LRU |
| Next.js Full Route Cache | Bounded RSC payload cache per route segment |
| Redis `allkeys-lru` | Most common `maxmemory-policy` in production Redis deployments |
| Vite HMR module graph | Resolved module URLs cached with LRU to prevent unbounded growth |

---

## 3. Concept Explanation

### Data Structures

Two structures kept in sync at all times:

- **`Map<K, Node>`** — O(1) key lookup, insertion, deletion.
- **Doubly-linked list** — O(1) access-order maintenance.

```
HEAD (sentinel) <-> [MRU] <-> ... <-> [LRU] <-> TAIL (sentinel)
```

- `head.next` = most-recently used
- `tail.prev` = least-recently used (eviction candidate)
- **Sentinel nodes** eliminate null-checks — every real node always has a non-null `prev` and `next`.

### Why doubly-linked and not singly-linked?

Removing an arbitrary node requires updating its predecessor. A singly-linked list needs O(n) traversal to find `prev`. A doubly-linked list makes it O(1) — the node already knows its `prev`.

### Operations

```
GET(key)
  map miss  → return null
  map hit   → removeNode(node), insertAtHead(node), return node.value

SET(key, value)
  key exists → update value, moveToHead(node)
  key new    → create node, insertAtHead, map.set
               if map.size > capacity → removeTail(), map.delete(tail.key)
```

### Complexity

| Operation | Time | Space |
|-----------|------|-------|
| `get` | O(1) | — |
| `set` | O(1) | — |
| `delete` | O(1) | — |
| Total | — | O(capacity) |

---

## 4. TypeScript Implementation

```ts
// ── Node ─────────────────────────────────────────────────────────────────────

interface LRUNode<K, V> {
  key: K;
  value: V;
  prev: LRUNode<K, V> | null;
  next: LRUNode<K, V> | null;
}

const makeNode = <K, V>(key: K, value: V): LRUNode<K, V> => ({
  key, value, prev: null, next: null,
});

// ── Public Interface ──────────────────────────────────────────────────────────

export interface ILRUCache<K, V> {
  get(key: K): V | null;
  set(key: K, value: V): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  readonly size: number;
  readonly capacity: number;
}

// ── LRUCache ──────────────────────────────────────────────────────────────────
// Class is justified: Map + linked list must stay in sync.
// Private fields (#) make it impossible for external code to break the invariant.

export class LRUCache<K, V> implements ILRUCache<K, V> {
  readonly capacity: number;
  readonly #map: Map<K, LRUNode<K, V>>;
  readonly #head: LRUNode<K, V>; // sentinel MRU end
  readonly #tail: LRUNode<K, V>; // sentinel LRU end

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError(`LRUCache: capacity must be a positive integer, got ${capacity}`);
    }
    this.capacity = capacity;
    this.#map = new Map();
    this.#head = makeNode<K, V>(null as unknown as K, null as unknown as V);
    this.#tail = makeNode<K, V>(null as unknown as K, null as unknown as V);
    this.#head.next = this.#tail;
    this.#tail.prev = this.#head;
  }

  get size(): number { return this.#map.size; }

  // O(1) — hit promotes node to MRU.
  get(key: K): V | null {
    const node = this.#map.get(key);
    if (node === undefined) return null;
    this.#moveToHead(node);
    return node.value;
  }

  // O(1) — insert or update; evicts LRU when over capacity.
  set(key: K, value: V): void {
    const existing = this.#map.get(key);
    if (existing !== undefined) {
      existing.value = value;
      this.#moveToHead(existing);
      return;
    }
    const node = makeNode(key, value);
    this.#map.set(key, node);
    this.#insertAtHead(node);
    if (this.#map.size > this.capacity) {
      const evicted = this.#removeTail();
      if (evicted !== null) this.#map.delete(evicted.key);
    }
  }

  // O(1) — does NOT affect access order.
  has(key: K): boolean { return this.#map.has(key); }

  // O(1) — explicit removal.
  delete(key: K): boolean {
    const node = this.#map.get(key);
    if (node === undefined) return false;
    this.#removeNode(node);
    this.#map.delete(key);
    return true;
  }

  clear(): void {
    this.#map.clear();
    this.#head.next = this.#tail;
    this.#tail.prev = this.#head;
  }

  // ── Private helpers — all O(1) ────────────────────────────────────────────

  #insertAtHead(node: LRUNode<K, V>): void {
    node.prev = this.#head;
    node.next = this.#head.next;
    if (this.#head.next !== null) this.#head.next.prev = node;
    this.#head.next = node;
  }

  #removeNode(node: LRUNode<K, V>): void {
    if (node.prev !== null) node.prev.next = node.next;
    if (node.next !== null) node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
  }

  #moveToHead(node: LRUNode<K, V>): void {
    this.#removeNode(node);
    this.#insertAtHead(node);
  }

  #removeTail(): LRUNode<K, V> | null {
    const lru = this.#tail.prev;
    if (lru === null || lru === this.#head) return null;
    this.#removeNode(lru);
    return lru;
  }
}
```

---

## 5. Visualization

### State walkthrough (capacity = 3)

```
set("a", 1)   HEAD <-> [a] <-> TAIL
set("b", 2)   HEAD <-> [b] <-> [a] <-> TAIL
set("c", 3)   HEAD <-> [c] <-> [b] <-> [a] <-> TAIL   ← "a" is LRU

get("a")      HEAD <-> [a] <-> [c] <-> [b] <-> TAIL   ← "a" promoted
                                               ↑ LRU = "b"

set("d", 4)   evict "b"
              HEAD <-> [d] <-> [a] <-> [c] <-> TAIL
```

### Linked list after the above

```mermaid
graph LR
    HEAD["HEAD\nsentinel"]
    D["d | MRU"]
    A["a"]
    C["c | LRU"]
    TAIL["TAIL\nsentinel"]

    HEAD -->|next| D --> A --> C -->|next| TAIL
    TAIL -->|prev| C --> A --> D -->|prev| HEAD

    style HEAD fill:#1f2937,color:#f9fafb
    style TAIL fill:#1f2937,color:#f9fafb
    style D    fill:#14532d,color:#f0fdf4
    style C    fill:#7f1d1d,color:#fef2f2
```

### `set` flowchart

```mermaid
flowchart TD
    S([set key, value]) --> E{key in map?}
    E -->|yes| U[update value\nmoveToHead]
    E -->|no|  N[makeNode\ninsertAtHead\nmap.set]
    N --> O{size > capacity?}
    O -->|yes| EV[removeTail\nmap.delete]
    O -->|no|  Z([done])
    U --> Z
    EV --> Z
```

### `get` flowchart

```mermaid
flowchart TD
    G([get key]) --> L{in map?}
    L -->|no|  Miss([return null])
    L -->|yes| MH[moveToHead]
    MH --> Hit([return value])
```

---

## 6. Real Integration

### Bun — cached DB query

```ts
import { LRUCache } from "./lru-cache.ts";

interface QueryResult {
  rows: Record<string, unknown>[];
  fetchedAt: number;
}

const queryCache = new LRUCache<string, QueryResult>(500);

export const cachedQuery = async (
  sql: string,
  params: readonly unknown[],
  fetchFn: (sql: string, params: readonly unknown[]) => Promise<Record<string, unknown>[]>
): Promise<Record<string, unknown>[]> => {
  const key = `${sql}::${JSON.stringify(params)}`;
  const hit = queryCache.get(key);
  if (hit !== null) return hit.rows;

  const rows = await fetchFn(sql, params);
  queryCache.set(key, { rows, fetchedAt: Date.now() });
  return rows;
};
```

- Cache miss → DB hit → stored.
- Cache hit → zero DB traffic.
- Entry 501 silently evicts the least-recently-used query.

### React — module-level shared cache

```ts
import { useEffect, useState } from "react";
import { LRUCache } from "./lru-cache.ts";

interface FetchState<T> { data: T | null; loading: boolean; error: Error | null; }

// One cache instance across all component instances — bounded to 100 entries.
const cache = new LRUCache<string, unknown>(100);

export const useApiCache = <T>(url: string): FetchState<T> => {
  const [state, setState] = useState<FetchState<T>>({
    data: cache.get(url) as T | null,
    loading: !cache.has(url),
    error: null,
  });

  useEffect(() => {
    if (cache.has(url)) return;
    let cancelled = false;

    fetch(url)
      .then(r => r.json() as Promise<T>)
      .then(data => {
        if (cancelled) return;
        cache.set(url, data);
        setState({ data, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({ data: null, loading: false, error: err instanceof Error ? err : new Error(String(err)) });
      });

    return () => { cancelled = true; };
  }, [url]);

  return state;
};
```

---

## 7. Practice Problems

### P1 — TTL Layer `medium`

Wrap `LRUCache` so `set(key, value, ttlMs?)` supports optional expiry. `get` returns `null` and evicts the node lazily if TTL has elapsed. No background timer.

**Acceptance criteria:**
- `set("x", 1, 50)` → immediate `get` returns `1` → after 60 ms returns `null` and removes node.
- No TTL = entry lives until evicted by capacity.
- `has()` returns `false` for expired entries.

**Solution:**

```ts
interface TTLEntry<V> {
  readonly value: V;
  readonly expiresAt: number | null;
}

export class TTLLRUCache<K, V> {
  readonly #inner: LRUCache<K, TTLEntry<V>>;
  constructor(capacity: number) { this.#inner = new LRUCache(capacity); }

  set(key: K, value: V, ttlMs?: number): void {
    this.#inner.set(key, {
      value,
      expiresAt: ttlMs !== undefined ? Date.now() + ttlMs : null,
    });
  }

  get(key: K): V | null {
    const entry = this.#inner.get(key);
    if (entry === null) return null;
    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.#inner.delete(key);
      return null;
    }
    return entry.value;
  }

  has(key: K): boolean    { return this.get(key) !== null; }
  delete(key: K): boolean { return this.#inner.delete(key); }
  clear(): void           { this.#inner.clear(); }
}
```

> Composition over inheritance. Zero duplication of list logic. Lazy eviction keeps `get` O(1) with no timer allocation.

---

### P2 — Hit-Rate Instrumentation `medium`

Wrap `LRUCache` — track `hits`, `misses`, `evictions`. Expose `metrics(): CacheMetrics`. Must not touch `LRUCache` internals.

**Key test cases:**
- Empty cache `get` → `misses: 1`, `hitRate: 0`.
- Capacity overflow on `set` → `evictions: 1`.
- 3 hits, 2 misses → `hitRate: 0.6`.

---

### P3 — Vite HMR Module Resolution Cache `realistic`

Build a `ModuleResolutionCache` (capacity 2000) wrapping `LRUCache`. Cache key: `` `${specifier}::${importer}` ``. Add `invalidateByImporter(prefix: string)` — purges all entries whose importer starts with `prefix`. Called when a directory changes during HMR.

**Key test cases:**
- Double `resolve("react", "/src/App.tsx")` → second call is cache hit, zero disk stat.
- `invalidateByImporter("/src/components")` → all matching keys removed.
- 2001 inserts → `cache.size <= 2000`.

---

## 8. Critical Edge Cases

| Case | What goes wrong | Fix |
|---|---|---|
| **Cache stampede** | N concurrent misses on same key all hit the DB simultaneously | In-flight deduplication: `Map<K, Promise<V>>` — share one promise per key |
| **Object key serialization** | `JSON.stringify({a:1,b:2}) !== JSON.stringify({b:2,a:1})` | Use a canonical key serializer or always construct keys from primitives |
| **Memory budget** | LRU-by-count: one 50 MB value in a 10-entry cache can OOM | Use `lru-cache` npm with `maxSize` (bytes) + `sizeCalculation` |
| **`has()` then `get()` race** | Entry can be evicted between the two calls | Never branch on `has()`; always use the return value of `get()` directly |
| **Cross-worker isolation** | Each Node.js cluster worker has its own LRU — no sharing | Use Redis `allkeys-lru` for cross-process caching |
| **Stale data without TTL** | A deleted DB row stays cached forever | Always layer TTL on top for mutable data |

---

## 9. When NOT to Use

| Scenario | Why LRU fails | Use instead |
|---|---|---|
| Sequential scan / batch ETL | Every new entry evicts one that's needed next — 0% hit rate | No cache, or FIFO for single-pass |
| Flat access distribution | No hotspot means no LRU advantage; pointer overhead is pure cost | Random eviction or bounded FIFO |
| Cross-process / multi-node | In-process — invisible to other workers or services | Redis `allkeys-lru` |
| Variable-size large values | Count-based capacity ignores byte size | `lru-cache` npm with byte-based `maxSize` |
| One-time scan pollution | Large scan evicts all hot entries | SLRU or ARC (used in ZFS, some databases) |