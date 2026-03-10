---
topic: trie
frequency: medium
primary_stack: [node, bun]
complexity: moderate
---

# Trie (Prefix Tree)

## What is it?

A **Trie** is a tree where each **edge** represents a character, and each **path from root to a marked node** represents a complete word or key.

It is purpose-built for **prefix-based operations** — insert, search, and prefix-match all in **O(m)** time where `m` is the length of the key. The size of the dataset (`n`) is irrelevant to the time cost.

---

## Mental Model

```
Insert: "cat", "car", "card", "care", "bat"

          root
         /    \
        c      b
        |      |
        a      a
       / \     |
      t   r    t ✓
      ✓   |
         / \
        d   e
        ✓   ✓
```

- Each node = one character.
- `✓` = a complete word ends here (`isEnd = true`).
- Shared prefixes share nodes — "car", "card", "care" all share `c → a → r`.

---

## Core Operations

| Operation | Time | Description |
|-----------|------|-------------|
| `insert(word)` | O(m) | Add word, create nodes for each char |
| `search(word)` | O(m) | Returns true only if full word exists |
| `startsWith(prefix)` | O(m) | Returns true if any word has this prefix |
| `delete(word)` | O(m) | Remove word, clean up unused nodes |

`m` = length of the word/prefix. `n` (dataset size) has zero effect on these operations.

Space: **O(n × m)** — total characters across all inserted words, but shared prefixes reduce this significantly.

---

## How Insert and Search Work

### Insert "care"

```
Start at root.
'c' → node exists? no  → create node
'a' → node exists? no  → create node
'r' → node exists? no  → create node
'e' → node exists? no  → create node, mark isEnd = true
```

### Insert "car" (after "care" is already inserted)

```
Start at root.
'c' → node exists? yes → follow it
'a' → node exists? yes → follow it
'r' → node exists? yes → follow it, mark isEnd = true
```

No new nodes created — "car" reuses the prefix already built by "care".

### Search "card"

```
Follow: root → c → a → r → d
'd' node exists? yes, and isEnd = true → found ✓
```

### startsWith("ca")

```
Follow: root → c → a
Reached 'a' node without null → prefix exists ✓
Does NOT require isEnd — any continuation counts.
```

---

## Implementation

```ts
// ── Trie Node ─────────────────────────────────────────────────────────────────

interface TrieNode {
  children: Map<string, TrieNode>;
  isEnd: boolean;
}

const makeTrieNode = (): TrieNode => ({
  children: new Map(),
  isEnd: false,
});

// ── Trie ──────────────────────────────────────────────────────────────────────
// Uses Map<string, TrieNode> per node instead of a fixed 26-char array.
// Reason: supports unicode, non-ASCII chars, and arbitrary key alphabets
// without wasting memory on unused slots.

export class Trie {
  readonly #root: TrieNode = makeTrieNode();

  // O(m) — m = word.length
  insert(word: string): void {
    let node = this.#root;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, makeTrieNode());
      }
      node = node.children.get(char)!;
    }
    node.isEnd = true;
  }

  // O(m) — returns true only if the exact word was inserted
  search(word: string): boolean {
    const node = this.#traverse(word);
    return node !== null && node.isEnd;
  }

  // O(m) — returns true if any inserted word starts with prefix
  startsWith(prefix: string): boolean {
    return this.#traverse(prefix) !== null;
  }

  // O(m) — returns all words that start with prefix
  wordsWithPrefix(prefix: string): string[] {
    const node = this.#traverse(prefix);
    if (node === null) return [];
    const results: string[] = [];
    this.#collect(node, prefix, results);
    return results;
  }

  // O(m) — removes word if it exists; cleans up unused nodes
  delete(word: string): boolean {
    return this.#delete(this.#root, word, 0);
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  // Walk the trie following each char — returns the final node or null
  #traverse(key: string): TrieNode | null {
    let node = this.#root;
    for (const char of key) {
      const next = node.children.get(char);
      if (next === undefined) return null;
      node = next;
    }
    return node;
  }

  // DFS collect all words reachable from node, prepending the current prefix
  #collect(node: TrieNode, prefix: string, results: string[]): void {
    if (node.isEnd) results.push(prefix);
    for (const [char, child] of node.children) {
      this.#collect(child, prefix + char, results);
    }
  }

  // Recursive delete — returns true if the node can be safely removed
  #delete(node: TrieNode, word: string, depth: number): boolean {
    if (depth === word.length) {
      if (!node.isEnd) return false; // word never inserted
      node.isEnd = false;
      return node.children.size === 0; // safe to delete if no children
    }

    const char = word[depth]!;
    const child = node.children.get(char);
    if (child === undefined) return false; // word not in trie

    const shouldDelete = this.#delete(child, word, depth + 1);
    if (shouldDelete) {
      node.children.delete(char);
      return !node.isEnd && node.children.size === 0;
    }
    return false;
  }
}
```

### Usage

```ts
const trie = new Trie();

trie.insert("cat");
trie.insert("car");
trie.insert("card");
trie.insert("care");
trie.insert("bat");

trie.search("car");          // true
trie.search("ca");           // false — "ca" was never inserted as a word
trie.startsWith("ca");       // true  — "cat", "car", etc. start with "ca"
trie.wordsWithPrefix("car"); // ["car", "card", "care"]

trie.delete("car");
trie.search("car");          // false
trie.search("card");         // true  — "card" still exists
```

---

## Visualization

### Trie structure for "cat", "car", "card", "care"

```mermaid
graph TD
    ROOT(["root"])
    C(["c"])
    A(["a"])
    T(["t ✓"])
    R(["r ✓"])
    D(["d ✓"])
    E(["e ✓"])

    ROOT --> C
    C --> A
    A --> T
    A --> R
    R --> D
    R --> E

    style ROOT fill:#1f2937,color:#f9fafb
    style T fill:#14532d,color:#f0fdf4
    style R fill:#14532d,color:#f0fdf4
    style D fill:#14532d,color:#f0fdf4
    style E fill:#14532d,color:#f0fdf4
```

### `wordsWithPrefix("car")` — DFS collect

```mermaid
flowchart TD
    P([wordsWithPrefix prefix]) --> TR["traverse to prefix node"]
    TR --> N{node found?}
    N -->|no| EMPTY([return empty array])
    N -->|yes| DFS["DFS from that node\ncollect all paths where isEnd = true"]
    DFS --> RES([return word list])
```

---

## Where Tries Appear in Real Systems

| System | How Trie is used |
|--------|-----------------|
| **Autocomplete / typeahead** | User types "re" → trie returns ["react", "redux", "render", ...] instantly |
| **Browser URL bar** | History and bookmarks stored in a trie — prefix match as you type |
| **TypeScript / VS Code IntelliSense** | Symbol lookup uses prefix trees internally for fast completion |
| **IP routing tables** | Network routers use a bitwise trie (Patricia trie) to match longest IP prefix |
| **Spell checkers** | Dictionary stored in trie — `startsWith` for suggestions, `search` for validity |
| **`grep` / `ripgrep`** | Multi-pattern search builds an Aho-Corasick automaton — a trie with failure links |
| **DNS resolution** | Domain labels stored in reverse trie — `com → google → mail` |

---

## Trie vs Hash Map for Prefix Search

```
Problem: given 100,000 words, find all that start with "pre"

Hash Map approach:
  for each word in map:
    if word.startsWith("pre") → collect
  → O(n) scan — 100,000 operations

Trie approach:
  traverse: root → p → r → e   ← O(3) = O(m)
  DFS collect from that node    ← O(results only)
  → O(m + k) where k = number of matching words
```

For prefix search, a Trie is the only structure that avoids scanning the entire dataset.

---

## Array[26] vs Map for Children

Two ways to store children per node:

```
Array approach:   children: (TrieNode | null)[]  // size 26 for a-z
Map approach:     children: Map<string, TrieNode>
```

| | Array[26] | Map |
|--|-----------|-----|
| Access speed | O(1) index | O(1) average hash |
| Memory per node | Always 26 slots | Only used chars |
| Alphabet support | Lowercase a-z only | Unicode, any chars |
| Cache performance | Better — contiguous | Slightly worse |

Use `Array[26]` only when the alphabet is strictly lowercase ASCII and memory/speed is critical (competitive-style). Use `Map` in production — flexibility outweighs the marginal overhead.

---

## Edge Cases

| Case | Behavior |
|------|----------|
| `search("")` | Returns `root.isEnd` — false unless empty string was explicitly inserted |
| `startsWith("")` | Always returns true — every string starts with the empty prefix |
| Insert same word twice | Second insert is a no-op — `isEnd` was already true |
| Delete word that is prefix of another | Only unmarks `isEnd` — does not remove nodes used by longer words |
| Delete word whose prefix is another word | Nodes shared with the prefix word are preserved |
| Very long keys | Each character is a node — deep trie. For long keys (URLs, file paths), consider a compressed trie (Radix Tree) |

---

## When NOT to Use a Trie

| Situation | Problem | Use instead |
|-----------|---------|-------------|
| Exact key lookup only | Trie overhead not justified — pointer chasing per char | Hash Map |
| Small dataset (< ~100 words) | Trie complexity not worth it | Array filter + `startsWith` |
| Long, non-repeating keys | No shared prefixes = no memory savings, lots of nodes | Hash Map |
| Need sorted iteration | Trie gives lexicographic DFS order but is complex to iterate | Sorted array or BST |
| Fuzzy / approximate matching | Trie is exact — prefix only, no typo tolerance | BK-Tree or Levenshtein automaton |