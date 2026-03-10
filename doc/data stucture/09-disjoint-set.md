---
topic: disjoint-set
frequency: medium
primary_stack: [node, bun]
complexity: moderate
---

# Disjoint Set (Union-Find)

## What is it?

A **Disjoint Set** (also called **Union-Find**) is a data structure that tracks a collection of elements partitioned into **non-overlapping groups** (sets).

It answers one question extremely efficiently:

> **"Do these two elements belong to the same group?"**

And performs one action:

> **"Merge these two groups into one."**

---

## Mental Model

```
Start: 5 separate elements — each is its own group
  {0}  {1}  {2}  {3}  {4}

union(0, 1):   {0, 1}  {2}  {3}  {4}
union(1, 2):   {0, 1, 2}  {3}  {4}
union(3, 4):   {0, 1, 2}  {3, 4}

find(0) === find(2)  → true  (same group)
find(0) === find(3)  → false (different groups)
```

Each group has one **representative** node (the root). Two elements are in the same group if and only if they share the same root.

---

## Core Operations

| Operation | Naive | With optimizations |
|-----------|-------|-------------------|
| `find(x)` | O(n) | O(α(n)) ≈ O(1) |
| `union(x, y)` | O(n) | O(α(n)) ≈ O(1) |
| `connected(x, y)` | O(n) | O(α(n)) ≈ O(1) |

`α(n)` is the **inverse Ackermann function** — it grows so slowly it is effectively constant for any realistic input (α(n) ≤ 4 for n < 10^600).

Space: **O(n)**

---

## The Two Optimizations That Make It Fast

Without optimizations, `find` walks up a potentially O(n)-deep chain of parent pointers. Two techniques fix this:

### 1. Union by Rank

When merging two trees, always attach the **shorter tree under the taller one**.
This keeps the tree height at O(log n).

```
Without rank:                With rank:
union(0,1), union(1,2)...    Always attach smaller under larger

0                             0
 \                           / \
  1          →              1   2
   \
    2        ← chain, height n
```

### 2. Path Compression

During `find(x)`, after reaching the root, make **every node on the path point directly to the root**.
Future `find` calls on those nodes skip all intermediate hops.

```
Before find(4):              After find(4):
    0                            0
    |                          / | \
    1          →              1  2  4
    |
    2
    |
    4         ← depth 3       ← depth 1 (all compressed)
```

Together, union by rank + path compression give the near-O(1) amortized cost.

---

## Implementation

```ts
export class DisjointSet {
  readonly #parent: number[];
  readonly #rank: number[];
  #components: number;

  constructor(size: number) {
    if (!Number.isInteger(size) || size < 1) {
      throw new RangeError(`DisjointSet: size must be a positive integer, got ${size}`);
    }
    // Initially every element is its own parent (its own root)
    this.#parent = Array.from({ length: size }, (_, i) => i);
    this.#rank   = new Array<number>(size).fill(0);
    this.#components = size;
  }

  get componentCount(): number {
    return this.#components;
  }

  // O(α(n)) — find root with path compression
  find(x: number): number {
    this.#assertValid(x);
    if (this.#parent[x] !== x) {
      // Path compression: point directly to root
      this.#parent[x] = this.find(this.#parent[x] as number);
    }
    return this.#parent[x] as number;
  }

  // O(α(n)) — merge the groups containing x and y
  // Returns true if they were in different groups (a merge happened)
  union(x: number, y: number): boolean {
    const rootX = this.find(x);
    const rootY = this.find(y);

    if (rootX === rootY) return false; // already connected

    // Union by rank: attach smaller tree under taller tree
    const rankX = this.#rank[rootX] as number;
    const rankY = this.#rank[rootY] as number;

    if (rankX < rankY) {
      this.#parent[rootX] = rootY;
    } else if (rankX > rankY) {
      this.#parent[rootY] = rootX;
    } else {
      // Equal rank — pick rootX as new root, increment its rank
      this.#parent[rootY] = rootX;
      this.#rank[rootX]++;
    }

    this.#components--;
    return true;
  }

  // O(α(n)) — are x and y in the same group?
  connected(x: number, y: number): boolean {
    return this.find(x) === this.find(y);
  }

  #assertValid(x: number): void {
    if (x < 0 || x >= this.#parent.length) {
      throw new RangeError(`DisjointSet: index ${x} out of bounds`);
    }
  }
}
```

### Usage

```ts
const ds = new DisjointSet(6);

ds.union(0, 1); // merge {0} and {1} → {0,1}
ds.union(1, 2); // merge {0,1} and {2} → {0,1,2}
ds.union(3, 4); // merge {3} and {4} → {3,4}

ds.connected(0, 2); // true  — same group
ds.connected(0, 3); // false — different groups
ds.connected(3, 5); // false — 5 is still alone

ds.componentCount;  // 3: {0,1,2}, {3,4}, {5}

ds.union(2, 3);     // merges {0,1,2} and {3,4} → {0,1,2,3,4}
ds.componentCount;  // 2: {0,1,2,3,4}, {5}
```

---

## Visualization

### Internal state after `union(0,1)`, `union(1,2)`, `union(3,4)`

```mermaid
graph TD
    subgraph Group1["Group: {0, 1, 2}"]
        A0["0 (root)"]
        A1["1"]
        A2["2"]
        A1 -->|parent| A0
        A2 -->|parent| A0
    end

    subgraph Group2["Group: {3, 4}"]
        B3["3 (root)"]
        B4["4"]
        B4 -->|parent| B3
    end

    subgraph Group3["Group: {5}"]
        C5["5 (root)"]
    end

    style A0 fill:#14532d,color:#f0fdf4
    style B3 fill:#14532d,color:#f0fdf4
    style C5 fill:#14532d,color:#f0fdf4
```

### Path compression — `find(4)` before and after

```mermaid
flowchart LR
    subgraph Before["Before find(4)"]
        direction TB
        R1["0 (root)"] --> N1["1"] --> N2["2"] --> N3["3"] --> N4["4"]
    end

    subgraph After["After find(4) — path compressed"]
        direction TB
        R2["0 (root)"]
        R2 --> M1["1"]
        R2 --> M2["2"]
        R2 --> M3["3"]
        R2 --> M4["4"]
    end

    style R1 fill:#1f2937,color:#f9fafb
    style R2 fill:#14532d,color:#f0fdf4
```

### `union(x, y)` flowchart

```mermaid
flowchart TD
    U([union x, y]) --> FX["rootX = find(x)"]
    FX --> FY["rootY = find(y)"]
    FY --> SC{rootX === rootY?}
    SC -->|yes| NOP([already connected\nreturn false])
    SC -->|no| RNK{compare rank}
    RNK -->|rank X < rank Y| AX["parent[rootX] = rootY"]
    RNK -->|rank X > rank Y| AY["parent[rootY] = rootX"]
    RNK -->|equal| EQ["parent[rootY] = rootX\nrank[rootX]++"]
    AX --> DEC["components--\nreturn true"]
    AY --> DEC
    EQ --> DEC
```

---

## Where Disjoint Set Appears in Real Systems

| System | How it is used |
|--------|----------------|
| **Kruskal's MST algorithm** | Each edge considered — `union` merges components; `connected` detects cycles — O(E α(V)) total |
| **Network connectivity** | "Are servers A and B in the same network segment?" — live union as links come up |
| **Git merge conflict detection** | Tracks which file regions belong to the same change block |
| **Image processing (flood fill / connected components)** | Pixels with the same color unioned — `componentCount` gives number of distinct regions |
| **Percolation simulation** | Grid cells unioned as they open — does top row connect to bottom row? |
| **Webpack / Rollup module chunking** | Determines which modules are transitively connected to decide chunk boundaries |
| **Social graph "friend groups"** | Are two users in the same connected cluster of friends? |

---

## Disjoint Set vs BFS/DFS for Connectivity

```
Problem: given 1,000,000 nodes and 2,000,000 edges,
         answer 500,000 "are A and B connected?" queries.

BFS/DFS per query:
  each query → O(V + E) traversal = O(3,000,000)
  500,000 queries → O(1,500,000,000,000) — too slow

Disjoint Set:
  build phase: 2,000,000 unions → O(2M × α(n)) ≈ O(2M)
  query phase: 500,000 finds   → O(500K × α(n)) ≈ O(500K)
  Total: O(~2.5M) — three orders of magnitude faster
```

Disjoint Set wins decisively when you have **many connectivity queries** on a **static or grow-only** graph.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `union(x, x)` | `find(x) === find(x)` — already connected, returns `false`, no change |
| `connected` after zero unions | Each element is its own component — only `connected(x, x)` is true |
| All elements unioned | `componentCount === 1` |
| `find` on out-of-bounds index | Throws `RangeError` |
| Calling `union` after `find` | Path compression may have changed `#parent` — this is correct and expected |

---

## When NOT to Use Disjoint Set

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need to **split** a group | Disjoint Set only merges — it cannot separate a group once merged | Rebuild from scratch, or use a link-cut tree |
| Need to list members of a group | `find` gives the root only — no member list | Maintain a separate `Map<root, Set<member>>` alongside |
| Directed connectivity ("can A reach B?") | Disjoint Set is undirected — union is symmetric | DFS/BFS on a directed graph |
| Weights on edges matter (shortest path) | Disjoint Set ignores edge weights | Dijkstra or Bellman-Ford |
| Dynamic graph with edge deletions | Standard Union-Find is append-only | Offline LCT (Link-Cut Tree) or re-computation |