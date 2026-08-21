# LendFlow Underwriting Workspace

A local demo underwriting workspace for private-credit deal teams.

## Requirements

Install these tools on Windows before starting:

- [Node.js 24](https://nodejs.org/)
- [pnpm](https://pnpm.io/installation)

Check that they are available in PowerShell:

```powershell
node --version
pnpm --version
```

## First-time setup

Open PowerShell in this folder:

```powershell
cd "C:\Users\andre\Documents\Progetti\interview-soallabs\tasks\LendFlow-Underwriting-Workspace"
pnpm install
```

Run `pnpm install` again whenever the dependencies or `pnpm-lock.yaml` change.

## Start the app on Windows

The app has a web frontend and an API server. Keep both PowerShell windows open.

### 1. Start the API

In the first PowerShell window:

```powershell
$env:NODE_ENV = "development"
$env:PORT = "5000"
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/api-server run start
```

The API is now available at `http://localhost:5000`.

### 2. Start the web app

In a second PowerShell window, from the workspace folder:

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

In another PowerShell window:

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

```powershell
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

Install pnpm and restart PowerShell:

```powershell
npm install --global pnpm
```

### `ERR_PNPM_ADDING_TO_ROOT` or dependency installation errors

Make sure the command is run from the workspace root, the folder containing `pnpm-workspace.yaml`, and use `pnpm install` rather than `npm install`.

### Port already in use

Change the API `PORT` and the frontend `PORT`. If the API port changes, set the same value in the frontend's `API_ORIGIN`, for example:

```powershell
$env:PORT = "5001"
$env:API_ORIGIN = "http://localhost:5001"
```

### The page loads but API requests fail

Confirm that the API terminal is still running and that this URL returns `status: ok`:

```powershell
Invoke-RestMethod http://localhost:5000/api/healthz
```
