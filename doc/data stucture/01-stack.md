---
topic: stack
frequency: high
primary_stack: [node, bun, react]
complexity: simple
---

# Stack

## What is it?

A **Stack** is a linear data structure that follows **LIFO** — Last In, First Out.
The last element pushed is the first one popped.

Think of it as a pile of plates. You add to the top. You remove from the top. You never touch the middle.

---

## Core Operations

| Operation | Description | Time |
|-----------|-------------|------|
| `push(x)` | Add element to top | O(1) |
| `pop()` | Remove and return top element | O(1) |
| `peek()` | Read top element without removing | O(1) |
| `isEmpty()` | Check if stack has no elements | O(1) |
| `size` | Number of elements | O(1) |

Space: **O(n)** — one slot per element.

---

## Mental Model

```
push(1) → push(2) → push(3)

TOP →  [ 3 ]   ← pop() returns 3
       [ 2 ]
       [ 1 ]
BOTTOM
```

The "top" is the only accessible end.
Every operation touches only the top — that is why all operations are O(1).

---

## Implementation

```ts
export interface IStack<T> {
  push(value: T): void;
  pop(): T | undefined;
  peek(): T | undefined;
  readonly size: number;
  readonly isEmpty: boolean;
}

export class Stack<T> implements IStack<T> {
  readonly #items: T[] = [];

  push(value: T): void {
    this.#items.push(value);
  }

  pop(): T | undefined {
    return this.#items.pop();
  }

  peek(): T | undefined {
    return this.#items[this.#items.length - 1];
  }

  get size(): number {
    return this.#items.length;
  }

  get isEmpty(): boolean {
    return this.#items.length === 0;
  }
}
```

> Uses a JS array internally. `Array.push` and `Array.pop` are both O(1) amortized — no manual pointer management needed in JS.

---

## Visualization

```mermaid
flowchart TB
    subgraph Stack["Stack (LIFO)"]
        direction TB
        T["top → [ 3 ]"]
        M["        [ 2 ]"]
        B["        [ 1 ] ← bottom"]
    end

    PUSH["push(4)"] -->|adds to top| T
    POP["pop()"] -->|removes from top| T
```

---

## Where Stacks Appear in Real Systems

| System | How Stack is used |
|--------|-------------------|
| **JS call stack** | Every function call is a frame pushed; return pops it |
| **Browser history** | `history.pushState` / `history.back()` — classic stack |
| **React error boundaries** | Component tree unwinding on error walks a call stack |
| **Undo / Redo** | Each action pushed onto an undo stack; undo pops it |
| **Vite / esbuild** | Module dependency resolution uses a DFS stack to detect cycles |
| **TypeScript compiler** | Type checker uses an explicit stack for recursive type resolution |
| **Expression parsers** | Operator precedence parsing (shunting-yard) uses two stacks |

---

## Undo / Redo — Concrete Pattern

This is the most common interview + production use of a Stack.

```ts
export class UndoRedo<T> {
  readonly #undoStack: Stack<T> = new Stack();
  readonly #redoStack: Stack<T> = new Stack();

  execute(state: T): void {
    this.#undoStack.push(state);
    // Any new action clears the redo history
    this.#redoStack['#items'].length = 0; // see note below
  }

  undo(current: T): T | undefined {
    if (this.#undoStack.isEmpty) return undefined;
    this.#redoStack.push(current);
    return this.#undoStack.pop();
  }

  redo(current: T): T | undefined {
    if (this.#redoStack.isEmpty) return undefined;
    this.#undoStack.push(current);
    return this.#redoStack.pop();
  }
}
```

> In practice expose a `clear()` method on Stack instead of reaching into internals.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `pop()` on empty stack | Returns `undefined` — never throws. Caller must check. |
| `peek()` on empty stack | Returns `undefined` — same rule. |
| Single element | `push` then `pop` leaves an empty stack — `isEmpty` must be true. |
| Very deep stack | JS call stack limit (~10k frames) is separate from this data structure. This Stack is heap-allocated — no recursion depth concern. |

---

## When NOT to Use a Stack

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Need to access middle elements | Stack only exposes the top | Array or Deque |
| Need FIFO order | Stack is LIFO — wrong order | Queue |
| Need priority-based removal | Stack ignores priority | Heap / Priority Queue |
| Unbounded undo history in a large app | Stack grows without limit — memory leak risk | Cap the stack size or use a circular buffer |