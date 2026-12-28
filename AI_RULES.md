# AI Rules

## Tech Stack

- **React** with **TypeScript** — all source code is `.tsx`/`.ts`
- **React Router** — routing is defined in `src/App.tsx`
- **shadcn/ui** — all UI components (buttons, dialogs, inputs, etc.) come from this library
- **Tailwind CSS** — styling is done exclusively with Tailwind utility classes
- **lucide-react** — the icon library; use it for all icons
- **Radix UI** — underlying primitives for shadcn/ui components (do not import Radix directly unless extending a shadcn component)

## Library Usage Rules

- **UI components**: Use shadcn/ui components from `src/components/ui/`. Do not rebuild common UI elements from scratch.
- **Icons**: Import from `lucide-react` only. Do not use other icon libraries or inline SVGs.
- **Styling**: Use Tailwind CSS classes for all styling. Do not write custom CSS files or inline `style` objects unless absolutely necessary.
- **Routing**: Keep all routes in `src/App.tsx` using React Router. Do not scatter route definitions across multiple files.
- **Pages**: Place page components in `src/pages/`. The default/main page is `src/pages/Index.tsx`.
- **Components**: Place reusable components in `src/components/`. Keep components small and focused.
- **State management**: Use React built-in hooks (`useState`, `useReducer`, `useContext`) for local and global state. Do not add Redux, Zustand, or other external state libraries unless explicitly requested.
- **Data fetching**: Use `fetch` or the browser's native APIs. Do not add Axios or other HTTP clients unless explicitly requested.
- **Type safety**: Prefer TypeScript interfaces and types over `any`. Avoid `any` and `// @ts-ignore` unless there is no alternative.
- **Imports**: Import shadcn/ui components from `@/components/ui/...` path alias. Import pages from `@/pages/...` and components from `@/components/...`.
