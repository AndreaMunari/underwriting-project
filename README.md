# LendFlow Underwriting Workspace

A local demo underwriting workspace for private-credit deal teams.

## Requirements

Install these tools before starting:

- [Node.js 24](https://nodejs.org/)
- [pnpm](https://pnpm.io/installation)

Verify they are available in your terminal:

```bash
node --version
pnpm --version
```

On Windows PowerShell, the same commands work the same way.

## First-time setup

Open a terminal in the workspace root (the folder containing `pnpm-workspace.yaml`) and run:

```bash
pnpm install
```

Run `pnpm install` again whenever the dependencies or `pnpm-lock.yaml` change.

## Quick start with Docker

From the workspace root, run:

```bash
docker compose up --build
```

This starts both services together:

- Frontend: <http://localhost:5173/>
- API: <http://localhost:5000/>

To stop everything:

```bash
docker compose down
```

> Docker Desktop or Docker Engine must be available on your machine for this to work.

## Start the app

The app has a web frontend and an API server. Keep both terminals open.

### 1. Start the API

#### Linux / macOS / Git Bash

```bash
export NODE_ENV=development
export PORT=5000
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/api-server run start
```

#### Windows PowerShell

```powershell
$env:NODE_ENV = "development"
$env:PORT = "5000"
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/api-server run start
```

The API is now available at `http://localhost:5000`.

### 2. Start the web app

#### Linux / macOS

```bash
export PORT=5173
export BASE_PATH="/"
export API_ORIGIN="http://localhost:5000"
pnpm --filter @workspace/lendflow-underwriting run dev
```

#### Windows PowerShell

```powershell
$env:PORT = "5173"
$env:BASE_PATH = "/"
$env:API_ORIGIN = "http://localhost:5000"
pnpm --filter @workspace/lendflow-underwriting run dev
```

Open the app at:

<http://localhost:5173/>

The frontend forwards requests under `/api` to the local API server.

## Check that the API is running

#### Linux / macOS

```bash
curl http://localhost:5000/api/healthz
```

#### Windows PowerShell

```powershell
Invoke-RestMethod http://localhost:5000/api/healthz
```

The expected response is:

```text
status
------
ok
```

## Useful commands

Run these from the workspace root:

```bash
# Typecheck the workspace
pnpm run typecheck

# Build all packages
pnpm run build

# Regenerate API clients after changing the OpenAPI file
pnpm --filter @workspace/api-spec run codegen
```

## Stop the app

Press `Ctrl+C` in each terminal running the API or frontend.

## Troubleshooting

### `pnpm` is not recognized

Install pnpm and restart your terminal:

```bash
npm install --global pnpm
```

### `ERR_PNPM_ADDING_TO_ROOT` or dependency installation errors

Make sure the command is run from the workspace root, the folder containing `pnpm-workspace.yaml`, and use `pnpm install` rather than `npm install`.

### Port already in use

Change the API `PORT` and the frontend `PORT`. If the API port changes, set the same value in the frontend's `API_ORIGIN`, for example:

#### Linux / macOS

```bash
export PORT=5001
export API_ORIGIN="http://localhost:5001"
```

#### Windows PowerShell

```powershell
$env:PORT = "5001"
$env:API_ORIGIN = "http://localhost:5001"
```

### The page loads but API requests fail

Confirm that the API terminal is still running and that this URL returns `status: ok`:

#### Linux / macOS

```bash
curl http://localhost:5000/api/healthz
```

#### Windows PowerShell

```powershell
Invoke-RestMethod http://localhost:5000/api/healthz
```
