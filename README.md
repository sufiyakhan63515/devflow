# DevFlow

DevFlow is a full-stack project management dashboard for managing development projects, clients, deadlines, statuses and progress.

## Features

- View all projects in a responsive dashboard
- Create new projects
- Edit existing projects
- Delete projects with confirmation
- Track project status and progress
- Persistent SQLite database storage
- Live frontend-to-backend API connection indicator
- Server-side input validation
- Responsive design for desktop and mobile

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- CSS
- Fetch API

### Backend

- Node.js
- Express
- TypeScript
- SQLite
- REST API
- CORS

## Project Architecture

```text
React frontend
      ↓ HTTP requests
Express REST API
      ↓ SQL queries
SQLite database
      ↓ JSON responses
React dashboard
```