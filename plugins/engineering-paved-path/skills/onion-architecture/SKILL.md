---
name: onion-architecture
description: "Onion Architecture for TypeScript backends: decides which ring code belongs to (domain, application, infrastructure, http, composition root) and what it may import. Use when adding or changing an endpoint, use case, service, repository, query, job or external client; when moving or splitting backend files; when introducing layers into a flat module; or when reviewing a backend change for layering and coupling. Not for frontend code, table design or library syntax."
---

# Onion Architecture

This skill answers two questions: **where does this code go**, and **what may it import**.

**The project's own architecture document always wins.** Before applying anything here, look for an
architecture guide, decision records, agent instructions and lint rules on imports. Use their folder names
and exceptions. Use this skill for what they leave open. If the project has deliberately chosen another
style, follow that style and do not introduce rings on your own.

Library details: `engineering-paved-path:fastify-best-practices`, `engineering-paved-path:drizzle-orm-patterns`,
`engineering-paved-path:zod`.

## The rings

```
src/
  modules/<name>/
    domain/           business rules, entities, value objects
    application/      use cases, and ports (interfaces they need)
    infrastructure/   repositories, API clients, row mappers
    http/             routes, request/response schemas, DTO mappers
    index.ts          module composition: builds and connects the above
  main.ts             app composition root
```

Create a ring only when it has content. A module without rules needs no `domain/`.

## Import direction

Dependencies point inward. Inner code never names outer code.

| Ring | May import | Must not import |
|---|---|---|
| domain | domain | frameworks, ORM, SDKs, file system, environment |
| application | domain, its own ports | ORM, web framework, infrastructure, http, the DI container |
| infrastructure | application ports, domain, ORM, SDKs | http |
| http | application, domain types, web framework, validation library | ORM, infrastructure |
| composition root | everything | nothing is off limits, but it holds no logic |

Modules use each other through the public entry of the other module, wired in the composition root, not
through internal files. Type-only imports count too: a row type in a use case couples it to the table.

## Where does it go?

Take the first match:

1. Knows about requests, replies, headers or status codes → **http**.
2. Performs I/O: SQL, network, files, queue, clock, randomness → **infrastructure**, behind a port owned by **application**.
3. A decision or calculation on values already in memory → **domain**.
4. Orders the steps: load, decide, save, publish, set the transaction boundary → a use case in **application**.
5. Builds objects or registers handlers → **composition root**.
6. Fits two answers → it does two things; split it.

Mapping lives with the outer shape: row ↔ domain in infrastructure, domain → response in http.

## Working rules

- **One use case per action.** It receives a small object of named ports, never the whole container: a
  container hides what the code needs and makes tests heavy.
- **Ports speak the domain's language.** `findOpenOrders(customerId)` returning domain types, not a query builder or rows.
- **Handlers stay thin:** validated input → one use case → mapped response.
- **Errors carry meaning, not transport.** Throw `OrderNotFound` or a code; http maps it to a status in one place.
- **Transactions** are requested by the use case through a port and implemented in infrastructure.
- **Reads may be simpler.** A list screen may use a read-model port whose implementation joins tables and
  returns a flat type. It still stays out of handlers.
- **Tenant or owner scope** is an explicit argument of the port, so it cannot be forgotten silently.
- **Do not add layers for symmetry.** A port with one trivial caller and no test value is a cost.

## Example

```ts
// application/cancel-order.ts
export interface OrderStore {
  find(id: OrderId): Promise<Order | null>;
  save(order: Order): Promise<void>;
}

export const createCancelOrder =
  ({ orders, now }: { orders: OrderStore; now: () => Date }) =>
  async (id: OrderId): Promise<Order> => {
    const order = await orders.find(id);
    if (!order) throw new OrderNotFound(id);
    const cancelled = cancel(order, now()); // rule in domain/
    await orders.save(cancelled);
    return cancelled;
  };
```

The SQL implementation of `OrderStore` is in infrastructure, the status for `OrderNotFound` in http, and
`index.ts` connects them.

## Testing

| Ring | Test |
|---|---|
| domain | plain unit tests, no doubles |
| application | in-memory fakes of the ports |
| infrastructure | integration test against the real database or a recorded API |
| http | request injection with stubbed use cases: validation, mapping, status codes |

## Introducing it gradually

1. Agree on the target and write it down in the project; do not migrate as a side effect of a feature.
2. Put **new** code in rings, and call it from the old file with one line.
3. Do not grow the legacy file: no new queries in handlers, no new services that take the container.
4. When you must change an old rule, extract it into a pure function first, with a test, then change it.
5. Move a whole module in its own change without behaviour changes.
6. Automate the import direction (dependency-cruiser, ESLint import rules). Record existing violations as
   a baseline and fail only on new ones.

## Review checklist

- [ ] Every new file has one clear ring.
- [ ] No ORM, SDK or framework import in domain or application, type imports included.
- [ ] No business rule in a handler or a repository.
- [ ] A handler calls one use case.
- [ ] Ports return domain or read-model types, not rows.
- [ ] No status codes inside use cases.
- [ ] Use cases take named dependencies.
- [ ] Modules do not reach into each other's internals.
- [ ] Tests sit at the ring that owns the behaviour.

Report a violation with file and line, the rule, and the ring the code should move to. The fix is to move
the code, not to delete it. Separate new violations from ones that were already there.
