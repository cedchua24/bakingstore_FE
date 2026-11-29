# Frontend API and branch configuration

All Operations services use `OPERATIONS_API_URL`. Central Accounting uses the
separate Accounting values. Do not edit individual service files when moving
between local, hosted, Commonwealth, or Caloocan environments.

## Runtime configuration (recommended for hosting)

The application loads `/config.js` before React starts. A hosted server or
container can replace that single file without rebuilding the application.
Use `public/config.example.js` as the template. Commonwealth and Caloocan
examples are also included.

```js
window.__APP_CONFIG__ = {
  OPERATIONS_API_URL: "https://mdrbakingsupplies.com",
  ACCOUNTING_API_URL: "https://accounting.example.com/api",
  ACCOUNTING_SOURCE: "bakingstore-branch-1",
  ACCOUNTING_EXTERNAL_BRANCH_ID: "5",
  BRANCH_DISPLAY_NAME: "MDR Commonwealth"
};
```

For Docker or Kubernetes, mount the branch-specific ConfigMap at the web
server path that serves `/config.js`.

## Build-time environment fallback

If `/config.js` does not define a value, the application falls back to:

- `REACT_APP_OPERATIONS_API_URL`
- `REACT_APP_ACCOUNTING_API_URL`
- `REACT_APP_ACCOUNTING_SOURCE`
- `REACT_APP_ACCOUNTING_EXTERNAL_BRANCH_ID`
- `REACT_APP_BRANCH_DISPLAY_NAME`

Create React App embeds `REACT_APP_*` values during the build. Runtime
`config.js` is therefore preferred when the same build serves multiple
branches.

## Activate the local setup

The committed local template points to the local Operations API at
`http://127.0.0.1:8000`, the local Accounting API at
`http://127.0.0.1:8081/api`, and MDR Commonwealth branch ID `5`.

```powershell
Copy-Item public/config.local.example.js public/config.js -Force
```

Refresh the browser after copying. `public/config.js` remains ignored by Git
because each machine or hosted deployment can have different runtime values.
