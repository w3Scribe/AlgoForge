---
topic: queue
frequency: high
primary_stack: [node, bun, react]
complexity: simple
---

# Queue

## What is it?

A **Queue** is a linear data structure that follows **FIFO** — First In, First Out.
The first element enqueued is the first one dequeued.

Think of a line at a coffee shop. First person in line is first to be served. No cutting.

---

## Core Operations

| Operation | Description | Time |
|-----------|-------------|------|
| `enqueue(x)` | Add element to the back | O(1) |
| `dequeue()` | Remove and return element from the front | O(1) |
| `peek()` | Read front element without removing | O(1) |
| `isEmpty` | Check if queue has no elements | O(1) |
| `size` | Number of elements | O(1) |

Space: **O(n)**

---

## Mental Model

```
enqueue(1) → enqueue(2) → enqueue(3)

FRONT → [ 1 ][ 2 ][ 3 ] ← BACK

dequeue() returns 1
FRONT → [ 2 ][ 3 ] ← BACK
```

New elements join at the **back**. Elements leave from the **front**.

---

## The Naive Array Problem

Using a plain array where `dequeue` calls `Array.shift()` looks simple but is **O(n)** — every element shifts left by one index after removal.

```
[ 1, 2, 3, 4 ]
shift() removes 1 → [ 2, 3, 4 ]   ← all 3 elements moved in memory
```

For a real Queue, `dequeue` must be **O(1)**. Two approaches:

1. **Linked list** — `head` pointer advances in O(1).
2. **Two-pointer array (amortized O(1))** — track `head` index, never shift elements.

---

## Implementation

```ts
export interface IQueue<T> {
  enqueue(value: T): void;
  dequeue(): T | undefined;
  peek(): T | undefined;
  readonly size: number;
  readonly isEmpty: boolean;
}

// Two-pointer approach — O(1) enqueue and dequeue, no Array.shift().
// Trade-off: uses slightly more memory (dead slots before head pointer).
// In practice, periodically compact with slice() if memory is a concern.
export class Queue<T> implements IQueue<T> {
  readonly #items: T[] = [];
  #head = 0;

  enqueue(value: T): void {
    this.#items.push(value);
  }

  dequeue(): T | undefined {
    if (this.#head >= this.#items.length) return undefined;
    const value = this.#items[this.#head];
    this.#head++;

    // Compact when dead slots exceed half the array — keeps memory bounded.
    if (this.#head > this.#items.length / 2) {
      this.#items.splice(0, this.#head);
      this.#head = 0;
    }

    return value;
  }

  peek(): T | undefined {
    return this.#items[this.#head];
  }

  get size(): number {
    return this.#items.length - this.#head;
  }

  get isEmpty(): boolean {
    return this.size === 0;
  }
}
```

---

## Visualization

```mermaid
flowchart LR
    subgraph Queue["Queue (FIFO)"]
        direction LR
        F["FRONT\n[head]"] --> A["item 1"] --> B["item 2"] --> C["item 3"] --> BK["BACK"]
    end

    ENQ["enqueue(x)"] -->|adds here| BK
    DEQ["dequeue()"]  -->|removes here| F
```

### Two-pointer internal state

```
Initial:        #items = [1, 2, 3, 4],  #head = 0
dequeue() x2:  #items = [1, 2, 3, 4],  #head = 2   ← slots 0,1 are "dead"
enqueue(5):    #items = [1, 2, 3, 4, 5], #head = 2
compact:       #items = [3, 4, 5],       #head = 0   ← dead slots freed
```

---

## Where Queues Appear in Real Systems

| System | How Queue is used |
|--------|-------------------|
| **Node.js event loop** | I/O callbacks, microtasks, and macrotasks are all queued |
| **Bun task runner** | Pending async jobs held in an internal queue |
| **React `useTransition`** | Low-priority state updates are enqueued, not immediately rendered |
| **BullMQ / Redis queues** | Job queues for background workers — classic producer/consumer |
| **WebSocket message buffer** | Incoming messages buffered in a queue before processing |
| **CPU task scheduling** | OS round-robin scheduler uses a ready queue per priority level |
| **Rate limiter (leaky bucket)** | Incoming requests enqueued; drained at fixed rate |

---

## Queue vs Stack — The Key Difference

```
Stack (LIFO)          Queue (FIFO)
push → [ 3 ]          enqueue →  [ 1, 2, 3 ]  → dequeue
        [ 2 ]
        [ 1 ]
pop  ← [ 3 ]          returns 1 first           returns 3 first
```

- Stack: the **newest** item comes out first.
- Queue: the **oldest** item comes out first.

This difference determines which to use:
- **Undo history** → Stack (last action undone first)
- **Job processing** → Queue (oldest job processed first, fair ordering)

---

## Variants Worth Knowing

| Variant | Description | Use case |
|---------|-------------|----------|
| **Deque** (double-ended) | enqueue/dequeue from both ends | Sliding window, browser history |
| **Priority Queue** | dequeue returns highest-priority item | Task scheduling, Dijkstra |
| **Circular Buffer** | Fixed-size array, head/tail wrap around | Audio buffers, ring logs |

These are all built on the same FIFO concept with constraints added.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `dequeue()` on empty queue | Returns `undefined` — never throws |
| `peek()` on empty queue | Returns `undefined` |
| Enqueue then immediately dequeue | Queue returns to empty state, `size === 0` |
| High-frequency enqueue/dequeue | Two-pointer compaction keeps memory from growing unbounded |

---

## When NOT to Use a Queue

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need to access by index | Queue only exposes front | Array |
| Need LIFO order | Queue is FIFO — wrong order | Stack |
| Need priority ordering | Queue ignores priority | Priority Queue (Heap) |
| Bounded buffer (fixed capacity) | Plain queue grows unbounded | Circular buffer with capacity check |