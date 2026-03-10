# OOP in TypeScript

> 15 topics · 4 phases · builds toward Design Patterns
> Work through them in order — each topic assumes the one before it.

---

## Mental Map

```
                    ┌─────────────────────────────────────┐
                    │             TypeScript OOP           │
                    └─────────────────────────────────────┘
                                      │
              ┌───────────────────────┼───────────────────────┐
              ▼                       ▼                       ▼
        CLASS                  INTERFACE               ABSTRACT CLASS
     (blueprint)               (contract)           (partial blueprint)
        │                          │                       │
        │ new                      │ implements            │ extends
        ▼                          ▼                       ▼
     INSTANCE ──────────── satisfies contract ──── must implement abstract
        │
        ├── fields        (data)
        ├── methods        (behavior)
        ├── #private       (encapsulation — runtime enforced)
        ├── readonly       (immutability after construction)
        └── static         (class-level, not instance-level)
```

---

## Learning Flow

```
Type System Foundations ──────────────► primitives, union, intersection, type vs interface
  │
Object Typing ────────────────────────► object shapes, optional ?, readonly, index signatures
  │
Classes Basics ───────────────────────► blueprint → instance, constructor, fields, methods, this
  │
Access Modifiers ─────────────────────► public, protected, private, #private — when to use each
  │
Getters & Setters ────────────────────► computed properties, validation on write
  │
Static Members ───────────────────────► class-level state, factory pattern, singleton
  │
Interfaces ───────────────────────────► implements, declaration merging, interface vs type
  │
Structural Typing ────────────────────► duck typing, assignability, excess property checks
  │
Inheritance ──────────────────────────► extends, super, override keyword, shallow chains
  │
Abstract Classes ─────────────────────► partial blueprints, abstract methods, vs interface
  │
Generics with Classes ────────────────► class Box<T>, constraints <T extends X>
  │
Mixins ───────────────────────────────► horizontal composition without inheritance
  │
Utility Types ────────────────────────► Partial, Readonly, Pick, Omit, Record, ReturnType
  │
SOLID Principles ─────────────────────► SRP, OCP, LSP, ISP, DIP
  │
OOP Design Patterns ──────────────────► Strategy, Observer, Factory, Decorator
```

---

## Core Concepts at a Glance

**Type System**
- Every value in TypeScript has a type — known at compile time
- `union |` — value can be one of several types
- `intersection &` — value must satisfy multiple types simultaneously
- `type` vs `interface` — both describe shapes; `interface` is extendable, `type` is more flexible

**Class**
- Blueprint for creating objects
- `new ClassName()` creates an independent instance
- Each instance gets its own copy of fields

**Encapsulation**
- Hide internal state — expose only what is necessary
- `#field` — true private, runtime-enforced (ES2022), cannot be bypassed with `as any`
- `private` — TypeScript-only, erased at compile time
- `readonly` — set once in constructor, never mutated after

**Interface**
- A pure contract — no implementation, zero runtime presence
- A class `implements` an interface — must satisfy every declared member
- Prefer interfaces for all public APIs

**Inheritance**
- `extends` — child class inherits parent's fields and methods
- `super()` — must be called before `this` in child constructor
- `override` keyword — explicitly marks a method as overriding a parent method
- Keep chains shallow — ≤ 2 levels in production code

**Abstract Class**
- Cannot be instantiated directly — `new AbstractClass()` is a compile error
- Can have both concrete implemented methods and `abstract` methods (no body)
- Subclasses must implement every `abstract` member
- Use when you need shared logic AND forced overrides in one place

**Polymorphism**
- One interface, many implementations
- Code written against an interface works for any class that satisfies it
- Subtype polymorphism — via `extends` / `implements`
- Parametric polymorphism — via generics `<T>`

**Generics**
- Write one class or function that works for many types safely
- `class Box<T>` — `T` is substituted at the call site
- Constraints: `<T extends SomeInterface>` — T must satisfy a contract
- Eliminates duplication without sacrificing type safety

**SOLID**
- S — Single Responsibility: one class, one reason to change
- O — Open / Closed: open for extension, closed for modification
- L — Liskov Substitution: subclass must be safely usable wherever the parent is expected
- I — Interface Segregation: many small focused interfaces over one large one
- D — Dependency Inversion: depend on abstractions, not concretions

**Composition vs Inheritance**
- Inheritance — "is-a": `Dog extends Animal`
- Composition — "has-a": `Dog` holds a `Behavior` instance
- Composition is more flexible — behavior can be swapped at runtime
- Inheritance is rigid — locked at class definition time
- Default to composition; use inheritance only when the "is-a" is genuine and stable

---

## Topics

### Phase 1 — Type System `2 topics`
> Understand how TypeScript reasons about values before touching classes.

| Status | # | Topic | Difficulty | What you learn |
|--------|---|-------|------------|----------------|
| ✅ | 01 | [Type System Foundations](./01-type-system-foundations.md) | 🟢 easy | `string` `number` `boolean`, `union \|`, `intersection &`, `type` vs `interface`, literal types |
| ✅ | 02 | [Object Typing](./02-object-typing.md) | 🟢 easy | object shapes, optional `?`, `readonly`, index signatures `[key: string]: T` |

---

### Phase 2 — Classes `4 topics`
> The core OOP building block. One concept per note, in dependency order.

| Status | # | Topic | Difficulty | What you learn |
|--------|---|-------|------------|----------------|
| ✅ | 03 | [Classes Basics](./03-classes-basics.md) | 🟢 easy | blueprint → instance, `constructor`, fields, methods, `this`, `new` |
| ✅ | 04 | [Access Modifiers](./04-access-modifiers.md) | 🟡 medium | `public` `protected` `private` `#private`, compile-time vs runtime enforcement |
| ✅ | 05 | [Getters & Setters](./05-getters-setters.md) | 🟢 easy | `get`/`set` syntax, computed props, validation on write |
| ✅ | 06 | [Static Members](./06-static-members.md) | 🟢 easy | `static` fields and methods, class-level state, factory pattern |

---

### Phase 3 — Contracts & Relationships `6 topics`
> How classes connect to each other and how TypeScript enforces shape.

| Status | # | Topic | Difficulty | What you learn |
|--------|---|-------|------------|----------------|
| ✅ | 07 | [Interfaces](./07-interfaces.md) | 🟡 medium | `interface`, `implements`, optional members, declaration merging |
| ✅ | 08 | [Structural Typing](./08-structural-typing.md) | 🟡 medium | duck typing, assignability, excess property checks, `satisfies` |
| ✅ | 09 | [Inheritance](./09-inheritance.md) | 🟡 medium | `extends`, `super()`, `override`, shallow chains, when it breaks |
| ✅ | 10 | [Abstract Classes](./10-abstract-classes.md) | 🟡 medium | `abstract`, partial blueprints, forced overrides, abstract vs interface |
| ✅ | 11 | [Generics with Classes](./11-generics-with-classes.md) | 🔴 hard | `class Box<T>`, constraints `<T extends X>`, generic methods and interfaces |
| ✅ | 12 | [Mixins](./12-mixins.md) | 🔴 hard | horizontal composition, applying multiple behaviors without inheritance |

---

### Phase 4 — Design & Architecture `3 topics`
> Apply everything above to write systems that survive real growth.

| Status | # | Topic | Difficulty | What you learn |
|--------|---|-------|------------|----------------|
| ✅ | 13 | [Utility Types](./13-utility-types.md) | 🟡 medium | `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record`, `ReturnType`, `Parameters` |
| ✅ | 14 | [SOLID Principles](./14-solid-principles.md) | 🔴 hard | SRP, OCP, LSP, ISP, DIP — each with a bad → good TypeScript example |
| ✅ | 15 | [OOP Design Patterns](./15-oop-design-patterns.md) | 🔴 hard | Strategy, Observer, Factory, Decorator — real usage in Node / React / Vite |

---

## Why OOP Before Data Structures

Every data structure in this repo is built with these exact tools:

| Pattern | Where you already see it |
|---------|--------------------------|
| `class` + `constructor` | `Stack`, `Queue`, `Heap`, `BST`, `Trie`, `LRUCache` |
| `#private` fields | `LRUCache` — `#map`, `#head`, `#tail` are runtime-unreachable |
| `interface` | `ILRUCache<K,V>`, `IStack<T>`, `IQueue<T>` |
| Generics `<T>` | Every structure — `Stack<T>`, `MinHeap<T>`, `LRUCache<K,V>` |
| `static` | `MinHeap.from(items, compareFn)` factory method |
| `get` / `set` | `get size()`, `get isEmpty()`, `get capacity()` |
| Structural typing | Any object satisfying `get`/`set`/`has`/`delete` satisfies `ILRUCache` |
| Composition | `TTLLRUCache` wraps `LRUCache` — never extends it |
| SOLID — SRP | Node, cache logic, metrics are separate classes |
| SOLID — OCP | `LRUCache` never modified — extended via wrapper |

Understanding OOP makes you able to read, write, and critique those implementations — not just copy them.

---

## Status Key

| Symbol | Meaning |
|--------|---------|
| ⬜ | not started |
| 🟦 | in progress |
| ✅ | done |

## Difficulty Key

| Symbol | Meaning |
|--------|---------|
| 🟢 easy | new syntax, straightforward concept |
| 🟡 medium | requires prior topics, needs practice |
| 🔴 hard | abstract thinking, multiple concepts combined |