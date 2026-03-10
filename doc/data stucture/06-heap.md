---
topic: heap
frequency: high
primary_stack: [node, bun]
complexity: moderate
---

# Heap

## What is it?

A **Heap** is a complete binary tree that satisfies the **heap property**:

- **Min-Heap** — every parent is ≤ its children. Root = smallest element.
- **Max-Heap** — every parent is ≥ its children. Root = largest element.

The heap only guarantees the root is the min/max. The rest of the tree is **partially ordered** — siblings have no defined relationship to each other.

---

## Core Operations

| Operation | Description | Time |
|-----------|-------------|------|
| `insert(x)` | Add element, restore heap property | O(log n) |
| `extractMin/Max()` | Remove and return root | O(log n) |
| `peek()` | Read root without removing | O(1) |
| `heapify(array)` | Build heap from unsorted array | O(n) |
| `size` | Number of elements | O(1) |

Space: **O(n)**

> `heapify` is O(n), not O(n log n). This is a non-obvious but important fact — building a heap is cheaper than sorting.

---

## Mental Model

```
Min-Heap:
            1          ← root is always the minimum
          /   \
         3     2
        / \   / \
       7   4 5   6

Parent is always smaller than its children.
To find the minimum: look at the root. O(1).
To remove the minimum: takes O(log n) to restore order.
```

A heap is **not** a sorted array. It is a **partially ordered** structure optimized for one thing: getting the min (or max) quickly and repeatedly.

---

## Array Representation

A heap is stored as a flat array — no pointer nodes needed.

```
Tree:           1
              /   \
             3     2
            / \
           7   4

Array:  [1, 3, 2, 7, 4]
index:   0  1  2  3  4
```

For any node at index `i`:
- Left child  → `2i + 1`
- Right child → `2i + 2`
- Parent      → `Math.floor((i - 1) / 2)`

This is why heaps are cache-friendly — the entire tree is one contiguous array.

---

## How Insert and Extract Work

### Insert — "bubble up" (sift up)

```
Insert 0 into [ 1, 3, 2, 7, 4 ]:

Step 1: append to end
  [1, 3, 2, 7, 4, 0]
              ↑ index 5, parent = index 2 (value 2)

Step 2: 0 < 2 → swap
  [1, 3, 0, 7, 4, 2]
        ↑ index 2, parent = index 0 (value 1)

Step 3: 0 < 1 → swap
  [0, 3, 1, 7, 4, 2]
   ↑ reached root — done
```

### Extract Min — "bubble down" (sift down)

```
Extract min from [0, 3, 1, 7, 4, 2]:

Step 1: remove root (0), move last element to root
  [2, 3, 1, 7, 4]

Step 2: 2 > min(3, 1)=1 → swap with right child
  [1, 3, 2, 7, 4]

Step 3: 2 has no children → done
```

---

## Implementation

```ts
// ── Min-Heap / Priority Queue ─────────────────────────────────────────────────

export class MinHeap<T> {
  readonly #data: T[] = [];
  readonly #compare: (a: T, b: T) => number;

  // compareFn follows same contract as Array.sort:
  //   negative → a has higher priority (comes first)
  //   positive → b has higher priority
  constructor(compareFn: (a: T, b: T) => number) {
    this.#compare = compareFn;
  }

  get size(): number { return this.#data.length; }
  get isEmpty(): boolean { return this.#data.length === 0; }

  peek(): T | undefined { return this.#data[0]; }

  insert(value: T): void {
    this.#data.push(value);
    this.#siftUp(this.#data.length - 1);
  }

  extract(): T | undefined {
    if (this.#data.length === 0) return undefined;
    const top = this.#data[0] as T;
    const last = this.#data.pop() as T;
    if (this.#data.length > 0) {
      this.#data[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  // Build heap from an existing array in O(n)
  static from<T>(items: readonly T[], compareFn: (a: T, b: T) => number): MinHeap<T> {
    const heap = new MinHeap<T>(compareFn);
    heap.#data.push(...items);
    // Start from last non-leaf and sift down each node
    for (let i = Math.floor(heap.#data.length / 2) - 1; i >= 0; i--) {
      heap.#siftDown(i);
    }
    return heap;
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  #parent(i: number): number { return Math.floor((i - 1) / 2); }
  #left(i: number): number   { return 2 * i + 1; }
  #right(i: number): number  { return 2 * i + 2; }

  #swap(i: number, j: number): void {
    const tmp = this.#data[i] as T;
    this.#data[i] = this.#data[j] as T;
    this.#data[j] = tmp;
  }

  #siftUp(i: number): void {
    while (i > 0) {
      const p = this.#parent(i);
      if (this.#compare(this.#data[i] as T, this.#data[p] as T) < 0) {
        this.#swap(i, p);
        i = p;
      } else {
        break;
      }
    }
  }

  #siftDown(i: number): void {
    const n = this.#data.length;
    while (true) {
      let smallest = i;
      const l = this.#left(i);
      const r = this.#right(i);
      if (l < n && this.#compare(this.#data[l] as T, this.#data[smallest] as T) < 0) smallest = l;
      if (r < n && this.#compare(this.#data[r] as T, this.#data[smallest] as T) < 0) smallest = r;
      if (smallest === i) break;
      this.#swap(i, smallest);
      i = smallest;
    }
  }
}
```

### Usage — numeric priority queue

```ts
// Min-heap of numbers
const pq = new MinHeap<number>((a, b) => a - b);
pq.insert(5);
pq.insert(1);
pq.insert(3);

pq.peek();     // 1  — minimum, O(1)
pq.extract();  // 1  — removes min, O(log n)
pq.extract();  // 3
pq.extract();  // 5

// Max-heap: flip the comparator
const maxPQ = new MinHeap<number>((a, b) => b - a);
```

### Usage — task scheduler by priority

```ts
interface Task {
  id: string;
  priority: number; // lower number = higher priority
  run: () => void;
}

const scheduler = new MinHeap<Task>((a, b) => a.priority - b.priority);

scheduler.insert({ id: "low",    priority: 10, run: () => {} });
scheduler.insert({ id: "high",   priority: 1,  run: () => {} });
scheduler.insert({ id: "medium", priority: 5,  run: () => {} });

while (!scheduler.isEmpty) {
  const task = scheduler.extract()!;
  task.run(); // executed in priority order: high → medium → low
}
```

---

## Visualization

### Min-Heap tree and its array

```mermaid
graph TD
    A["1\n(index 0)"]
    B["3\n(index 1)"]
    C["2\n(index 2)"]
    D["7\n(index 3)"]
    E["4\n(index 4)"]

    A --> B
    A --> C
    B --> D
    B --> E

    style A fill:#14532d,color:#f0fdf4
    style C fill:#1e3a5f,color:#eff6ff
```

### Sift-up after insert

```mermaid
flowchart TD
    I([insert value]) --> AP["append to end of array"]
    AP --> CMP{value < parent?}
    CMP -->|yes| SW["swap with parent\ni = parent index"]
    SW --> CMP
    CMP -->|no or at root| DONE([heap property restored])
```

### Sift-down after extract

```mermaid
flowchart TD
    E([extract root]) --> ML["move last element to root\npop last slot"]
    ML --> SM{smallest child < current?}
    SM -->|yes| SWD["swap with smallest child\ni = child index"]
    SWD --> SM
    SM -->|no or leaf| DONE([heap property restored])
```

---

## Where Heaps Appear in Real Systems

| System | How Heap is used |
|--------|-----------------|
| **Node.js timer queue** | `setTimeout`/`setInterval` expiry times stored in a min-heap; nearest expiry is always at root |
| **OS process scheduler** | Ready queue ordered by priority — min/max heap per priority band |
| **Dijkstra's algorithm** | Min-heap extracts the unvisited node with shortest current distance |
| **Bun task runner** | Pending microtasks ordered by scheduling priority |
| **`k` largest/smallest elements** | Maintain a size-k heap while streaming data — O(n log k) vs O(n log n) sort |
| **Median maintenance** | Two heaps (max-heap of lower half + min-heap of upper half) gives O(log n) median updates |
| **Event-driven simulators** | Events stored in a min-heap by timestamp; next event always at root |

---

## Heap vs Sorted Array vs BST

| Criteria | Heap | Sorted Array | BST |
|----------|------|--------------|-----|
| Get min/max | O(1) | O(1) | O(log n) |
| Insert | O(log n) | O(n) — must shift | O(log n) |
| Extract min/max | O(log n) | O(n) — must shift | O(log n) |
| Search arbitrary | O(n) | O(log n) binary search | O(log n) |
| Build from n items | O(n) | O(n log n) | O(n log n) |

**Use a heap when:** you only need to repeatedly get and remove the min or max — not search or iterate in sorted order.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `extract()` on empty heap | Returns `undefined` — never throws |
| `peek()` on empty heap | Returns `undefined` |
| All equal elements | Heap property holds trivially — no infinite swap loops |
| Single element | `extract()` pops directly — no sift needed |
| `heapify` on sorted array | O(n) — same algorithm, no special case needed |

---

## When NOT to Use a Heap

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need to search by arbitrary key | Heap only gives you the min/max | Map or BST |
| Need sorted iteration over all elements | Extracting all n elements is O(n log n) — same as sorting | Sort the array |
| Need to update a specific element's priority | Standard heap has no O(1) `decreaseKey` — requires a position index map | Indexed priority queue |
| Small fixed-size collections (< ~20 items) | Heap overhead not worth it | Simple array + `Math.min` |