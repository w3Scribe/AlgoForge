---
topic: linked-list
frequency: high
primary_stack: [node, bun]
complexity: moderate
---

# Linked List

## What is it?

A **Linked List** is a linear data structure where elements (nodes) are not stored in contiguous memory. Each node holds a **value** and a **pointer** to the next node.

Unlike an array, there is no index. You navigate by following pointers.

---

## Singly vs Doubly Linked

```
Singly:   [1] → [2] → [3] → null
                              ↑ tail

Doubly:   null ← [1] ⇄ [2] ⇄ [3] → null
```

| Feature | Singly | Doubly |
|---------|--------|--------|
| Pointer per node | 1 (`next`) | 2 (`prev` + `next`) |
| Traverse backward | ✗ | ✓ |
| Delete arbitrary node | O(n) — need predecessor | O(1) — node knows its `prev` |
| Memory per node | Less | More |

**Rule of thumb:** Use singly when you only traverse forward. Use doubly when you need O(1) removal of arbitrary nodes (e.g. LRU Cache).

---

## Core Operations

| Operation | Time |
|-----------|------|
| Prepend (insert at head) | O(1) |
| Append (insert at tail) | O(1) with tail pointer |
| Search by value | O(n) |
| Delete by reference (doubly) | O(1) |
| Delete by value | O(n) — must search first |
| Access by index | O(n) — no random access |

Space: **O(n)**

---

## Mental Model

```
head                          tail
 ↓                             ↓
[A | next] → [B | next] → [C | next] → null
```

- `head` — entry point. Always known.
- `tail` — last node. Track it to make append O(1).
- Each node only knows its **immediate neighbor**, nothing else.

---

## Implementation

```ts
// ── Node ──────────────────────────────────────────────────────────────────────

interface ListNode<T> {
  value: T;
  next: ListNode<T> | null;
}

const makeNode = <T>(value: T): ListNode<T> => ({ value, next: null });

// ── Singly Linked List ────────────────────────────────────────────────────────

export class LinkedList<T> {
  #head: ListNode<T> | null = null;
  #tail: ListNode<T> | null = null;
  #size = 0;

  get size(): number { return this.#size; }
  get isEmpty(): boolean { return this.#size === 0; }

  // O(1) — new node becomes head
  prepend(value: T): void {
    const node = makeNode(value);
    node.next = this.#head;
    this.#head = node;
    if (this.#tail === null) this.#tail = node;
    this.#size++;
  }

  // O(1) — new node becomes tail
  append(value: T): void {
    const node = makeNode(value);
    if (this.#tail !== null) this.#tail.next = node;
    this.#tail = node;
    if (this.#head === null) this.#head = node;
    this.#size++;
  }

  // O(n) — must traverse to find the node before target
  delete(value: T): boolean {
    if (this.#head === null) return false;

    // Target is head
    if (this.#head.value === value) {
      this.#head = this.#head.next;
      if (this.#head === null) this.#tail = null;
      this.#size--;
      return true;
    }

    let cur = this.#head;
    while (cur.next !== null) {
      if (cur.next.value === value) {
        if (cur.next === this.#tail) this.#tail = cur;
        cur.next = cur.next.next;
        this.#size--;
        return true;
      }
      cur = cur.next;
    }

    return false;
  }

  // O(n)
  find(value: T): ListNode<T> | null {
    let cur = this.#head;
    while (cur !== null) {
      if (cur.value === value) return cur;
      cur = cur.next;
    }
    return null;
  }

  // O(n) — yields values head → tail
  *[Symbol.iterator](): Iterator<T> {
    let cur = this.#head;
    while (cur !== null) {
      yield cur.value;
      cur = cur.next;
    }
  }
}
```

---

## Visualization

### Structure

```mermaid
graph LR
    H(["head"]) --> A
    A["node A\nvalue: 1"] -->|next| B
    B["node B\nvalue: 2"] -->|next| C
    C["node C\nvalue: 3"] -->|next| N(["null"])
    T(["tail"]) --> C

    style H fill:#1f2937,color:#f9fafb
    style T fill:#1f2937,color:#f9fafb
    style N fill:#374151,color:#9ca3af
```

### Prepend — O(1)

```
Before:   head → [B] → [C] → null
After:    head → [A] → [B] → [C] → null
          ↑ new node wired in at front, no traversal
```

### Delete middle node — O(n) singly, O(1) doubly

```
Singly — must find predecessor first:
  [A] → [B] → [C]
         ↑ to delete this, you need to reach [A] first

Doubly — node knows its own prev:
  [A] ⇄ [B] ⇄ [C]
  B.prev.next = B.next   ← one step, O(1)
  B.next.prev = B.prev
```

This is exactly why LRU Cache uses a **doubly** linked list — it needs O(1) deletion of arbitrary nodes on every cache hit.

---

## Where Linked Lists Appear in Real Systems

| System | How it is used |
|--------|----------------|
| **LRU Cache** | Doubly linked list maintains access order; O(1) node promotion and eviction |
| **Node.js `stream`** | Internal buffer is a linked list of `Buffer` chunks |
| **React Fiber** | Each fiber node has `child`, `sibling`, and `return` (parent) pointers — a linked tree |
| **OS process scheduler** | Ready queue and wait queue implemented as doubly linked lists |
| **`Promise` microtask queue** | V8 uses an intrusive linked list for microtask scheduling |

---

## Array vs Linked List — When to Choose

| Criteria | Array | Linked List |
|----------|-------|-------------|
| Random access by index | O(1) ✓ | O(n) ✗ |
| Insert / delete at head | O(n) — shifts | O(1) ✓ |
| Insert / delete at tail | O(1) amortized | O(1) with tail ptr ✓ |
| Insert / delete in middle | O(n) | O(1) if you have the node reference |
| Memory layout | Contiguous — cache friendly | Scattered — pointer chasing |
| Memory per element | Value only | Value + pointer(s) |

**Key insight:** If you have a direct node reference, a doubly linked list beats an array for deletion. If you need to *find* the node first, both are O(n) — and the array is faster in practice due to cache locality.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Delete on single-element list | Both `head` and `tail` become `null` |
| Append to empty list | Node becomes both `head` and `tail` |
| Delete value not in list | Returns `false`, list unchanged |
| Traverse after delete | Deleted node's `next` pointer may still reference old neighbors — do not hold external references to deleted nodes |

---

## When NOT to Use a Linked List

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need index access | O(n) per lookup — slow | Array |
| Memory is tight | Each node adds pointer overhead | Array |
| Frequent iteration over all elements | Pointer chasing is cache-unfriendly | Array |
| You only need stack or queue behavior | Linked list is more complexity than needed | Array-backed Stack / Queue |