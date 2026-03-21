# Closure Practice Tasks

> Each task builds on the previous one — solve them in order.

---

## Task 1 — `makeMultiplier`

Create a function `makeMultiplier(factor)` that returns a new function.
The returned function should take any number and multiply it by `factor`.

**Closure stores:** `factor`

```ts
const double = makeMultiplier(2);
const triple = makeMultiplier(3);

console.log(double(5)); // 10
console.log(triple(5)); // 15
console.log(double(9)); // 18
```

---

## Task 2 — `makeCounter` upgrade

Create a function `makeCounter(start)` that returns an object with 3 methods.

**Closure stores:** `count`, `resetValue`

| Method | Behaviour |
|--------|-----------|
| `increment()` | adds 1, returns new count |
| `decrement()` | subtracts 1, returns new count |
| `reset()` | returns to start value |

```ts
const counter = makeCounter(10);

counter.increment(); // 11
counter.increment(); // 12
counter.decrement(); // 11
counter.reset();     // 10
counter.increment(); // 11
```

---

## Task 3 — `memoize`

Create a generic function `memoize` that takes any function and returns a cached version.
If the same argument was passed before — return stored result, skip recalculation.

**Closure stores:** `cache` (Map)

```ts
const fastSquare = memoize(slowSquare);

fastSquare(5); // "Calculating 5²..." → 25
fastSquare(5); // from cache          → 25  ← no log!
fastSquare(9); // "Calculating 9²..." → 81
fastSquare(9); // from cache          → 81  ← no log!
```

---

## Task 4 — `once`

Create a generic function `once` that takes any function and returns a new function
that only executes on the **first call**. All subsequent calls return the same first result.

**Closure stores:** `called` (flag), `result`

```ts
const initialize = once((name: string) => {
  console.log(`Initializing ${name}...`);
  return `${name} ready!`;
});

initialize("Database"); // "Initializing Database..." → "Database ready!"
initialize("Database"); // no log → "Database ready!"
initialize("Server");   // no log → "Database ready!"
```

---

## Task 5 — `makeLogger`

Create a function `makeLogger(prefix)` that returns a log function.
Every message should be prefixed with the given label.

**Closure stores:** `prefix`

```ts
const infoLog  = makeLogger("[INFO]");
const errorLog = makeLogger("[ERROR]");

infoLog("Server started");  // [INFO] Server started
infoLog("Port 3000");       // [INFO] Port 3000
errorLog("DB failed");      // [ERROR] DB failed
```

---

## Task 6 — `makeTimer`

Create a function `makeTimer()` that returns an object with 2 methods.

**Closure stores:** `startTime` (timestamp)

| Method | Behaviour |
|--------|-----------|
| `start()` | stores current timestamp |
| `getElapsed()` | logs time passed since start |

Output format:

| Elapsed | Output |
|---------|--------|
| < 1 sec | `200ms` |
| < 1 min | `2sec` |
| ≥ 1 min | `1min 30sec` |

```ts
const timer = makeTimer();
timer.start();

setTimeout(() => timer.getElapsed(), 200);  // 200ms
setTimeout(() => timer.getElapsed(), 2000); // 2sec
```

---

## Task 7 — `makeRateLimiter`

Create a function `makeRateLimiter(limit, interval)` that returns a function.
It should only allow `limit` calls within `interval` ms — extra calls are ignored.
After the interval expires, the limit resets.

**Closure stores:** `limitCount`, `durationGap` (timestamp)

```ts
const limiter = makeRateLimiter(3, 1000); // max 3 calls per second

limiter(() => console.log("call 1")); // ✅ runs
limiter(() => console.log("call 2")); // ✅ runs
limiter(() => console.log("call 3")); // ✅ runs
limiter(() => console.log("call 4")); // ❌ ignored
limiter(() => console.log("call 5")); // ❌ ignored

setTimeout(() => {
  limiter(() => console.log("call 6")); // ✅ runs — interval reset
}, 1100);
```

---

## Task 8 — `makeStack`

Create a generic function `makeStack<T>()` that returns an object with 4 methods.

**Closure stores:** `store` (array)

| Method | Behaviour |
|--------|-----------|
| `push(item)` | add item to top |
| `pop()` | remove and return top item |
| `peek()` | return top item without removing |
| `print()` | log entire stack |

```ts
const stack = makeStack<number | string>();

stack.push(10);
stack.push(20);
stack.push(30);

stack.peek();          // 30 — still there
stack.pop();           // 30 — removed
stack.pop();           // 20 — removed
stack.peek();          // 10
stack.push("hello");
stack.print();         // [10, "hello"]
```

---

## Task 9 — `makePipeline`

Create a generic function `makePipeline<T>()` that returns an object with 2 methods.

**Closure stores:** `steps` (array of functions)

| Method | Behaviour |
|--------|-----------|
| `pipe(fn)` | adds function to pipeline, returns same object for chaining |
| `execute(input)` | runs input through all functions one by one |

```ts
const pipeline = makePipeline<number>();

pipeline
  .pipe(x => x * 2)
  .pipe(x => x + 10)
  .pipe(x => x / 2);

pipeline.execute(10); // ((10 * 2) + 10) / 2 = 15
pipeline.execute(20); // ((20 * 2) + 10) / 2 = 25
```

Real world example:

```ts
const processUser = makePipeline<string>();

processUser
  .pipe(name => name.trim())
  .pipe(name => name.toLowerCase())
  .pipe(name => `@${name}`);

processUser.execute("  Suraj  "); // "@suraj"
```