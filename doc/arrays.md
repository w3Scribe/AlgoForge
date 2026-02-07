## Find a Duplicate Element in an Array
**Difficulty:** Easy

### Problem Statement
Given an array of **n** integers, return any duplicate element if present; otherwise return **-1**.

### Input / Output Examples
Input: [1, 2, 3, 2, 4]  
Output: 2  
Explanation: Element 2 appears more than once.

Input: [5, 5, 5]  
Output: 5  
Explanation: Element 5 is the duplicate; any duplicate occurrence is acceptable.

Input: [7, 8, 9]  
Output: -1  
Explanation: No element repeats.

### Table of Content
- [Naive Approach] Nested Loop – O(N²) Time, O(1) Space
- [Expected Approach] Hash Set – O(N) Time, O(N) Space
- [Optimized Approach] Floyd’s Cycle (Values in [1, n]) – O(N) Time, O(1) Space

### Naive Approach Nested Loop
**Time Complexity:** O(N²)  
**Auxiliary Space:** O(1)

**Explanation**  
Iterate through each element and compare it with every subsequent element to identify the first repeated value, returning it immediately when found.

**Algorithm**
1. Iterate index **i** from 0 to **n − 1**.
2. For each **i**, iterate index **j** from **i + 1** to **n − 1**.
3. If **arr[i] == arr[j]**, return **arr[i]** as the duplicate.
4. If no match is found, return **-1**.

**Code**
```java
class Solution {
    // Returns any duplicate element or -1 if none exists
    int findDuplicate(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                // Check current pair for equality
                if (arr[i] == arr[j]) {
                    return arr[i];
                }
            }
        }
        return -1;
    }
}
```

```ts
// Returns any duplicate element or -1 if none exists
const findDuplicate = (arr: readonly number[]): number => {
    const n = arr.length;
    for (let i = 0; i < n; i += 1) {
        for (let j = i + 1; j < n; j += 1) {
            // Check current pair for equality
            if (arr[i] === arr[j]) {
                return arr[i];
            }
        }
    }
    return -1;
};
```

**Complexity Summary**
Time Complexity: O(N²)  
Auxiliary Space: O(1)

---

### Expected Approach Hash Set
**Time Complexity:** O(N)  
**Auxiliary Space:** O(N)

**Explanation**  
Traverse the array while storing seen elements in a hash set; when an element already exists in the set, return it immediately as the duplicate.

**Algorithm**
1. Initialize an empty hash set.
2. Iterate each element **x** in the array.
3. If **x** is already in the set, return **x**.
4. Otherwise insert **x** into the set.
5. If traversal ends without duplicates, return **-1**.

**Code**
```java
import java.util.HashSet;
import java.util.Set;

class Solution {
    // Returns any duplicate element or -1 if none exists
    int findDuplicate(int[] arr) {
        Set<Integer> seen = new HashSet<>();
        for (int value : arr) {
            // Detect repeat via membership test
            if (seen.contains(value)) {
                return value;
            }
            seen.add(value);
        }
        return -1;
    }
}
```

```ts
// Returns any duplicate element or -1 if none exists
const findDuplicateWithSet = (arr: readonly number[]): number => {
    const seen = new Set<number>();
    for (const value of arr) {
        // Detect repeat via membership test
        if (seen.has(value)) {
            return value;
        }
        seen.add(value);
    }
    return -1;
};
```

**Complexity Summary**
Time Complexity: O(N)  
Auxiliary Space: O(N)

---

### Optimized Approach Floyd’s Cycle (Values in [1, n])
**Time Complexity:** O(N)  
**Auxiliary Space:** O(1)

**Explanation**  
Treat values as next indices in a linked structure where each element points to **arr[value]**; with values constrained to **[1, n]**, duplicates create a cycle detectable via tortoise–hare to locate the repeated value.

**Algorithm**
1. Initialize tortoise and hare at **arr[0]**.
2. Move tortoise one step and hare two steps until they meet inside the cycle.
3. Reset tortoise to **arr[0]**.
4. Move tortoise and hare one step at a time until they meet; the meeting value is the duplicate.
5. Return the meeting value.

**Code**
```java
class Solution {
    // Returns the duplicate in arrays with values in [1, n]; undefined if constraints are violated
    int findDuplicateFloyd(int[] arr) {
        int tortoise = arr[0];
        int hare = arr[0];
        // Find intersection inside the cycle
        do {
            tortoise = arr[tortoise];
            hare = arr[arr[hare]];
        } while (tortoise != hare);
        // Find entrance to the cycle
        tortoise = arr[0];
        while (tortoise != hare) {
            tortoise = arr[tortoise];
            hare = arr[hare];
        }
        return hare;
    }
}
```

```ts
// Returns the duplicate in arrays with values in [1, n]; throws if constraints are violated
const findDuplicateFloyd = (arr: readonly number[]): number => {
    if (arr.length === 0) {
        throw new Error("Array must be non-empty");
    }
    let tortoise = arr[0];
    let hare = arr[0];

    // Find intersection inside the cycle
    do {
        tortoise = arr[tortoise];
        hare = arr[arr[hare]];
    } while (tortoise !== hare);

    // Find entrance to the cycle
    tortoise = arr[0];
    while (tortoise !== hare) {
        tortoise = arr[tortoise];
        hare = arr[hare];
    }
    return hare;
};
```

**Complexity Summary**
Time Complexity: O(N)  
Auxiliary Space: O(1)

### Comparison of Approaches
| Approach | Time Complexity | Auxiliary Space | Constraint |
| --- | --- | --- | --- |
| Naive Nested Loop | O(N²) | O(1) | None |
| Hash Set | O(N) | O(N) | None |
| Floyd’s Cycle | O(N) | O(1) | Values in [1, n] |