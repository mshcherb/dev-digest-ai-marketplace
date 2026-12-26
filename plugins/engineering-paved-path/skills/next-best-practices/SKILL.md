---
name: next-best-practices
description: "Next.js App Router conventions and pitfalls. Use when writing, reviewing or debugging code in an `app/` directory: special files and routing, Server vs Client Components, async params/cookies/headers, data fetching, caching and revalidation, route handlers, error and not-found UI, metadata, images, fonts, and hydration errors. Not for general React patterns (engineering-paved-path:react-best-practices) or folder structure (engineering-paved-path:frontend-architecture)."
---

# Next.js App Router best practices

Check the `next` version in `package.json` and `cacheComponents` in the Next config first: async APIs and
caching differ between versions. Notes below describe Next.js 16 and name older behaviour where it matters.
When this file and the docs for the installed version disagree, the docs win.

## File conventions

| File | Role |
|---|---|
| `page.tsx` | Makes the segment a public URL |
| `layout.tsx` | Shared shell; keeps its state across navigation. The root layout renders `<html>` and `<body>` |
| `template.tsx` | Like a layout, but remounts on navigation |
| `loading.tsx` | Suspense fallback around the page |
| `error.tsx` | Error boundary for the segment; a Client Component |
| `not-found.tsx` | UI for `notFound()` |
| `route.ts` | HTTP endpoint; cannot share a segment with `page.tsx` |
| `default.tsx` | Fallback for a parallel route slot; required for every slot since 16 |
| `proxy.ts` | Runs before a request; named `middleware.ts` before 16 |

- `[id]` is a dynamic segment, `[...path]` catches the rest, `(group)` adds no URL part, `_folder` is never routed.
- Keep `page.tsx` thin: read params, load data, compose components.
- Use proxy for redirects, rewrites and headers. It can do a quick session check, but real authorization
  belongs next to the data. On 16 it runs on Node.js only; edge code has to stay in `middleware.ts`.

## Server and Client Components

- Everything is a Server Component until a file says `'use client'`. That line marks a boundary: whatever
  the file imports joins the client bundle too, so put it on the small interactive leaf, not on the page.
- Go client only for state, effects, event handlers, browser APIs or hooks that need them.
- Props crossing the boundary must be serializable by React. Plain data, dates, maps and promises pass;
  ordinary functions and class instances do not. Server Functions are the exception.
- A Client Component cannot import a Server Component and keep it on the server. Pass it as `children` or a prop.
- Client Components cannot be `async`. Load on the server and pass data down, or pass a promise and read it with `use()`.
- Add `import 'server-only'` to modules with secrets or database access. Only `NEXT_PUBLIC_*` variables
  reach the browser, and they are fixed at build time.

## Async request APIs

`params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` are asynchronous. Version 15 still
tolerated synchronous access; 16 removed it.

```tsx
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Order id={id} />;
}
```

- In a Client Component page, unwrap the promise with `use(params)`.
- Treat `params` and `searchParams` as untrusted input: validate before use.
- Reading request data makes that part of the tree render per request. Read it as deep as you can, inside Suspense.

## Data fetching

- Fetch in the Server Component that needs the data. Do not call your own route handler from a Server
  Component; call the shared function directly.
- Start independent requests together with `Promise.all`; sequential `await`s create a waterfall.
- Wrap slow parts in `<Suspense>` so the rest of the page streams first.
- Identical `fetch` GET calls in one render are deduplicated. For ORM calls, use React `cache()`.
- Use Server Functions (`'use server'`) for mutations from your own UI. Each is a public endpoint: check
  the session, the permission and the input inside it.
- If the project talks to a separate backend through a client query library, follow that and do not mix in a second approach.

## Caching and revalidation

- `fetch` is not cached by default since version 15.
- With `cacheComponents: true`: mark a function or component with `'use cache'`, set its lifetime with
  `cacheLife()` and label it with `cacheTag()`. Uncached or request-time work goes inside Suspense.
- Without it: opt in per request with `cache: 'force-cache'` or `next: { revalidate, tags }`.
- Arguments of a cached function are part of its key. Read cookies outside and pass in the value; never
  cache per-user data under a shared key.
- After a mutation: `updateTag(tag)` in a Server Action when the user must see the change at once;
  `revalidateTag(tag, 'max')` when briefly stale data is fine. Prefer tags to `revalidatePath`.

## Route handlers

- Export functions named after HTTP methods; they take a web `Request` and return a `Response`.
- Use them for webhooks, public APIs, feeds and file responses, not as a layer between your own server code and pages.
- Validate the body, check authorization, return explicit status codes. `params` is a promise here too.
- `GET` is not cached by default.

## Errors

- Return expected failures (validation, conflict) as values and render them. Throw only for real faults.
- `error.tsx` does not catch errors from the layout of its own segment; the parent boundary does. For the
  root layout use `global-error.tsx`, which renders its own `<html>` and `<body>`.
- In production, messages of server errors are hidden from the browser; match `error.digest` with server logs.
- Boundaries do not see errors from event handlers. Catch those and set state.
- `redirect()` and `notFound()` work by throwing. Call them outside `try`, or the `catch` swallows them.

## Metadata

- Export `metadata`, or `generateMetadata` when it depends on data; one of them per segment, in Server Components only.
- Set `metadataBase` in the root layout so social image URLs become absolute, and a `title.template` for page titles.
- Share the loader between `generateMetadata` and the page through `cache()`.
- Icons, `opengraph-image`, `robots` and `sitemap` are files in `app/`.

## Images and fonts

- Use `next/image`. Give remote images `width` and `height`, or `fill` in a positioned parent, and list
  exact hosts in `images.remotePatterns`.
- Set `sizes` when the image is responsive. Load only the main above-the-fold image eagerly.
- Load fonts with `next/font` once, in the root layout or a shared module, and expose them as CSS variables.

## Hydration

The first client render must produce the same HTML as the server. Usual causes of a mismatch:

- `Date.now()`, `Math.random()` or locale and time zone formatting during render → compute on the server and pass down, or fill in after mount.
- Branching on `typeof window` or reading `localStorage` during render → read in an effect.
- Invalid nesting such as `<div>` inside `<p>` → fix the markup.
- `suppressHydrationWarning` only for one element whose difference is intended.

Wrap components that call `useSearchParams` in `<Suspense>`, so the rest of the route can be prerendered.

## Review checklist

- [ ] `'use client'` sits on leaves; no secrets or server modules reach the client.
- [ ] Request APIs are awaited and typed as promises.
- [ ] No waterfall; slow parts are behind Suspense.
- [ ] Cached data has a lifetime and a tag; mutations invalidate it; no user data in a shared entry.
- [ ] Server Functions and route handlers check permission and input.
- [ ] Error, not-found and loading states exist where the route needs them.

Docs: https://nextjs.org/docs/app
