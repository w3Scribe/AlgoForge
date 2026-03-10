# Data Structures

## Index

| # | Topic | File | Complexity |
|---|-------|------|------------|
| 1 | Stack | [01-stack.md](./01-stack.md) | simple |
| 2 | Queue | [02-queue.md](./02-queue.md) | simple |
| 3 | Linked List | [03-linked-list.md](./03-linked-list.md) | moderate |
| 4 | Set | [04-set.md](./04-set.md) | simple |
| 5 | Map | [05-map.md](./05-map.md) | simple |
| 6 | Heap | [06-heap.md](./06-heap.md) | moderate |
| 7 | Trees | [07-trees.md](./07-trees.md) | moderate |
| 8 | Trie | [08-trie.md](./08-trie.md) | moderate |
| 9 | Disjoint Set | [09-disjoint-set.md](./09-disjoint-set.md) | moderate |

---

## Learning Order

These topics build on each other. Learn them in sequence.

```
Stack ──────────────────────────────► Undo/Redo, call stack, DFS
  │
Queue ──────────────────────────────► BFS, job queues, event loop
  │
Linked List ────────────────────────► Pointer mechanics, O(1) insert/delete
  │
  ├── Singly ─────────────────────── Stack, Queue internals
  └── Doubly ─────────────────────── LRU Cache ← you need this first
  │
Set ────────────────────────────────► Deduplication, membership O(1)
  │
Map ────────────────────────────────► Key-value lookup O(1), frequency, memoize
  │
Heap ───────────────────────────────► Priority Queue, scheduler, Dijkstra
  │
Trees ──────────────────────────────► BST, traversals (DFS/BFS), AST
  │
Trie ───────────────────────────────► Prefix search, autocomplete
  │
Disjoint Set ───────────────────────► Connectivity, Kruskal's MST
```

---

## Key Concepts Per Topic

**Stack**
- LIFO — last in, first out
- All operations O(1)
- Foundation for: undo/redo, expression parsing, DFS

**Queue**
- FIFO — first in, first out
- `Array.shift()` is O(n) — use two-pointer approach for O(1) dequeue
- Foundation for: BFS, job processing, rate limiting

**Linked List**
- No index — navigate by pointer
- Singly: O(n) delete arbitrary node
- Doubly: O(1) delete arbitrary node (node knows its `prev`)
- Critical insight: LRU Cache requires a doubly linked list

**Set**
- Stores unique values only
- `has(x)` is O(1) — hash-based, not O(n) array scan
- Use when you write `array.includes()` in a hot loop

**Map**
- Key → value, O(1) lookup
- Use over `{}` when keys are dynamic or non-string
- Insertion order guaranteed
- Core patterns: frequency counter, groupBy, memoization

**Heap**
- Partially ordered — only root is guaranteed min/max
- Stored as a flat array — no pointer nodes
- Insert: append + sift up O(log n)
- Extract: swap root with last + sift down O(log n)
- Build from array: O(n) — cheaper than sorting

**Trees**
- BST ordering: left < node < right → O(log n) search/insert/delete
- Worst case O(n) when unbalanced → use self-balancing (AVL/Red-Black) in prod
- 4 traversals: in-order (sorted), pre-order (copy), post-order (delete), level-order (BFS)

**Trie**
- O(m) for all ops — m = key length, n (dataset size) is irrelevant
- Shared prefixes = shared nodes = memory efficient
- Only structure that avoids O(n) scan for prefix search

**Disjoint Set**
- Two operations: `find(x)` → root, `union(x,y)` → merge groups
- Two optimizations: union by rank + path compression → O(α(n)) ≈ O(1)
- Cannot split groups — merge only
- Wins decisively over BFS/DFS for many connectivity queries on a large graph

---

## Why These 9 Before LRU Cache

LRU Cache internally uses:
- **Map** — O(1) key
 lookup
- **Doubly Linked List** — O(1) node promotion and eviction

Understanding Map and Linked List (especially doubly) makes LRU Cache
obvious rather than mysterious.