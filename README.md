# Smart Todo

Smart Todo is a calm, personal productivity app for organizing everyday tasks.
It is a frontend-only portfolio project built with React and TypeScript. Tasks
and your theme preference are stored in the browser; no account or server is
required.

## Features

- Personal dashboard with live task counts, completion progress, overdue tasks,
  and upcoming deadlines
- Create, edit, complete, update, and delete tasks
- Categories, priorities, statuses, optional descriptions, and due dates
- Search, combined status/category/priority filters, and task sorting
- Monthly calendar with selectable due dates and editable tasks
- Light and dark themes saved in LocalStorage
- Responsive layout and helpful empty states
- Clear locally stored tasks from Settings, with confirmation

## Tech stack

- React 18, TypeScript, Vite, and React Router
- Custom responsive CSS
- Lucide icons
- Browser LocalStorage for task and theme persistence

## Installation

Use Node.js 22.x and npm. From the repository root:

```powershell
npm install
```

No backend, database, authentication, API keys, or environment variables are
needed.

## Development

```powershell
npm run dev
```

Vite starts at http://localhost:5173.

## Typecheck and production build

```powershell
npm run typecheck
npm run build
```

The static production site is written to `frontend/dist`. To preview the
production build locally:

```powershell
npm run preview --workspace @smart-todo/frontend
```

## Vercel deployment

Import the repository into Vercel with the repository root as the project root.
The included `vercel.json` builds the frontend, publishes `frontend/dist`, and
rewrites application routes to the Vite entry point so nested routes can be
refreshed. No environment variables or backend services are required.

Tasks remain in the current browser and are not synced between devices. The
app does not include or require an API server or database.
