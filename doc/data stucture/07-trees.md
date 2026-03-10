---
topic: trees
frequency: high
primary_stack: [node, bun, react]
complexity: moderate
---

# Trees

## What is it?

A **Tree** is a hierarchical data structure made of **nodes** connected by **edges**.
Every tree has one **root** node. Each node has zero or more **children**. Nodes with no children are **leaves**.

Unlike a linked list (linear), a tree **branches** — one node can point to multiple children.

---

## Vocabulary

```
          [A]          ← root
         /   \
       [B]   [C]       ← internal nodes
       / \      \
     [D] [E]   [F]     ← leaves
```

| Term | Meaning |
|------|---------|
| **Root** | Top node — no parent |
| **Leaf** | Node with no children |
| **Height** | Longest path from root to any leaf |
| **Depth** | Distance of a node from the root |
| **Subtree** | A node and all its descendants |
| **Degree** | Number of children a node has |

---

## Binary Tree vs Binary Search Tree

**Binary Tree** — each node has at most 2 children (left, right). No ordering rule.

**Binary Search Tree (BST)** — a binary tree with the ordering rule:

```
For every node N:
  all values in left subtree  < N.value
  all values in right subtree > N.value
```

```
        8
       / \
      3   10
     / \    \
    1   6   14
       / \
      4   7
```

This rule makes search, insert, and delete O(log n) on a balanced tree — because each comparison eliminates half the remaining nodes.

---

## Core Operations (BST)

| Operation | Average | Worst (unbalanced) |
|-----------|---------|-------------------|
| `search(x)` | O(log n) | O(n) |
| `insert(x)` | O(log n) | O(n) |
| `delete(x)` | O(log n) | O(n) |
| `min()` | O(log n) | O(n) |
| `max()` | O(log n) | O(n) |

Space: **O(n)**

> Worst case O(n) happens when the tree is completely unbalanced — effectively a linked list. This is why **self-balancing trees** (AVL, Red-Black) exist.

---

## The Four Traversals

Traversal = visiting every node in a defined order.
This is one of the most important concepts to internalize.

```
Tree used for all examples:
        4
       / \
      2   6
     / \ / \
    1  3 5  7
```

### In-Order (Left → Root → Right)
Visits nodes in **sorted ascending order** for a BST.

```
1 → 2 → 3 → 4 → 5 → 6 → 7
```

### Pre-Order (Root → Left → Right)
Visits root **before** its subtrees. Used to **copy or serialize** a tree.

```
4 → 2 → 1 → 3 → 6 → 5 → 7
```

### Post-Order (Left → Right → Root)
Visits root **after** its subtrees. Used to **delete** a tree or evaluate expressions (children before parent).

```
1 → 3 → 2 → 5 → 7 → 6 → 4
```

### Level-Order (BFS — breadth first)
Visits nodes level by level, left to right. Uses a **Queue** internally.

```
4 → 2 → 6 → 1 → 3 → 5 → 7
```

---

## Implementation

```ts
// ── Node ──────────────────────────────────────────────────────────────────────

interface TreeNode<T> {
  value: T;
  left: TreeNode<T> | null;
  right: TreeNode<T> | null;
}

const makeNode = <T>(value: T): TreeNode<T> => ({
  value, left: null, right: null,
});

// ── Binary Search Tree ────────────────────────────────────────────────────────

export class BST<T> {
  #root: TreeNode<T> | null = null;
  readonly #compare: (a: T, b: T) => number;

  constructor(compareFn: (a: T, b: T) => number) {
    this.#compare = compareFn;
  }

  // O(log n) average
  insert(value: T): void {
    this.#root = this.#insertNode(this.#root, value);
  }

  // O(log n) average
  search(value: T): boolean {
    let cur = this.#root;
    while (cur !== null) {
      const cmp = this.#compare(value, cur.value);
      if (cmp === 0) return true;
      cur = cmp < 0 ? cur.left : cur.right;
    }
    return false;
  }

  // O(log n) — leftmost node
  min(): T | undefined {
    if (this.#root === null) return undefined;
    let cur = this.#root;
    while (cur.left !== null) cur = cur.left;
    return cur.value;
  }

  // O(log n) — rightmost node
  max(): T | undefined {
    if (this.#root === null) return undefined;
    let cur = this.#root;
    while (cur.right !== null) cur = cur.right;
    return cur.value;
  }

  // ── Traversals ───────────────────────────────────────────────────────────────

  // In-order: yields values in sorted ascending order
  *inOrder(): IterableIterator<T> {
    yield* this.#inOrder(this.#root);
  }

  // Pre-order: root before subtrees — for serialization / copying
  *preOrder(): IterableIterator<T> {
    yield* this.#preOrder(this.#root);
  }

  // Post-order: subtrees before root — for deletion / expression eval
  *postOrder(): IterableIterator<T> {
    yield* this.#postOrder(this.#root);
  }

  // Level-order (BFS): level by level using a queue
  *levelOrder(): IterableIterator<T> {
    if (this.#root === null) return;
    const queue: TreeNode<T>[] = [this.#root];
    while (queue.length > 0) {
      const node = queue.shift()!;
      yield node.value;
      if (node.left  !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  #insertNode(node: TreeNode<T> | null, value: T): TreeNode<T> {
    if (node === null) return makeNode(value);
    const cmp = this.#compare(value, node.value);
    if (cmp < 0) node.left  = this.#insertNode(node.left,  value);
    if (cmp > 0) node.right = this.#insertNode(node.right, value);
    // cmp === 0: duplicate — ignore (BST holds unique values)
    return node;
  }

  *#inOrder(node: TreeNode<T> | null): IterableIterator<T> {
    if (node === null) return;
    yield* this.#inOrder(node.left);
    yield node.value;
    yield* this.#inOrder(node.right);
  }

  *#preOrder(node: TreeNode<T> | null): IterableIterator<T> {
    if (node === null) return;
    yield node.value;
    yield* this.#preOrder(node.left);
    yield* this.#preOrder(node.right);
  }

  *#postOrder(node: TreeNode<T> | null): IterableIterator<T> {
    if (node === null) return;
    yield* this.#postOrder(node.left);
    yield* this.#postOrder(node.right);
    yield node.value;
  }
}
```

---

## Visualization

### BST structure

```mermaid
graph TD
    A["8"]
    B["3"]
    C["10"]
    D["1"]
    E["6"]
    F["14"]
    G["4"]
    H["7"]

    A --> B
    A --> C
    B --> D
    B --> E
    C --> F
    E --> G
    E --> H

    style A fill:#1e3a5f,color:#eff6ff
    style D fill:#14532d,color:#f0fdf4
    style G fill:#14532d,color:#f0fdf4
    style H fill:#14532d,color:#f0fdf4
    style F fill:#14532d,color:#f0fdf4
```

### BST search path

```mermaid
flowchart TD
    S([search value]) --> R["start at root"]
    R --> CMP{compare value\nwith node}
    CMP -->|equal| FOUND([found ✓])
    CMP -->|less| L["go left"]
    CMP -->|greater| RR["go right"]
    L --> CMP
    RR --> CMP
    CMP -->|node is null| NF([not found ✗])
```

### Traversal order summary

```
Tree:       4
           / \
          2   6
         / \ / \
        1  3 5  7

In-Order:    1 2 3 4 5 6 7   ← sorted
Pre-Order:   4 2 1 3 6 5 7   ← root first
Post-Order:  1 3 2 5 7 6 4   ← root last
Level-Order: 4 2 6 1 3 5 7   ← by level
```

---

## Where Trees Appear in Real Systems

| System | How Trees are used |
|--------|-------------------|
| **React Fiber** | Component tree is a tree of fiber nodes — traversed with DFS (post-order for effects, pre-order for render) |
| **DOM** | The HTML document is a tree — `querySelector` does DFS, `querySelectorAll` does BFS |
| **Vite / esbuild module graph** | Dependency graph is a tree (or DAG) — traversed post-order to bundle leaves before dependents |
| **TypeScript compiler** | AST (Abstract Syntax Tree) — every expression, statement, and declaration is a tree node |
| **File system** | Directories are trees — `find` does DFS, `ls -R` does level-order |
| **JSON** | Every JSON object is a tree — recursive structure of objects and arrays |
| **Database indexes (B-Tree)** | Most SQL databases use B-Trees for indexes — O(log n) lookup, range queries |

---

## DFS vs BFS — When to Use Which

```
DFS (stack-based / recursion):
  → goes deep before wide
  → in-order, pre-order, post-order
  → use when: path finding, cycle detection, topological sort,
              processing children before parents (post-order)

BFS (queue-based / level-order):
  → goes wide before deep
  → level-order traversal
  → use when: shortest path in unweighted graph,
              finding nodes closest to root,
              React's work loop (processes one fiber per frame)
```

---

## Edge Cases

| Case | Behavior |
|------|----------|
| Empty tree (`root === null`) | All operations return `undefined` or yield nothing — never throw |
| Single node | Root is also a leaf — height is 0, in-order yields one value |
| Duplicate values | BST ignores duplicates (implementation choice) — or use a count field per node |
| Completely unbalanced tree | Degenerates to a linked list — O(n) for all operations. Use self-balancing tree (AVL / Red-Black) in production |
| Very deep recursion | Recursive traversal can stack overflow on trees with depth > ~10k. Use an iterative approach with an explicit stack for production code |

---

## When NOT to Use a (Plain) BST

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Frequent inserts on sorted data | Tree becomes a linked list — O(n) operations | AVL Tree or Red-Black Tree (self-balancing) |
| Need O(1) lookup by key | BST search is O(log n) | Hash Map |
| Need to store sorted key-value pairs with O(log n) ops | Plain BST doesn't self-balance | `Map` sorted by key or a B-Tree (database) |
| Graph with cycles | BST is a strict tree — no cycles allowed | Graph (adjacency list / matrix) |
| Large datasets on disk | In-memory BST wastes I/O — each node is a separate pointer chase | B-Tree or B+ Tree (1 disk page = 1 node, hundreds of children) |