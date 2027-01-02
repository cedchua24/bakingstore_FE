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
  ACCOUNTING_MASTER_SOURCE: "bakingstore",
  SHOP_COLOR: "#800080",
  BRANCH_DISPLAY_NAME: "MDR Commonwealth"
};
```

`ACCOUNTING_SOURCE` and `ACCOUNTING_EXTERNAL_BRANCH_ID` are security identity
values, not labels. They must match one active row in Accounting's
`shop_branch_integrations` table. The frontend sends both values on every
Accounting API request and verifies them through `GET /integrations/shop-branch`.

| Deployment | ACCOUNTING_SOURCE | ACCOUNTING_EXTERNAL_BRANCH_ID |
| --- | --- | --- |
| MDR Commonwealth | `bakingstore-branch-1` | `5` |
| MDR Caloocan | `bakingstore-branch-2` | `8` |

`SHOP_COLOR` controls the theme and `BRANCH_DISPLAY_NAME` sets the navigation
label. Both are read at startup without a database request or browser storage.
If the color is omitted, Commonwealth defaults to `#800080` and Caloocan to
`#005A9C`. Serve `config.js` with `Cache-Control: no-cache` so browsers
revalidate it on reload. Accounting returns
the accepted display name and Accounting branch from its database mapping.

For Docker or Kubernetes, mount the branch-specific ConfigMap at the web
server path that serves `/config.js`.

## Build-time environment fallback

If `/config.js` does not define a value, the application falls back to:

- `REACT_APP_OPERATIONS_API_URL`
- `REACT_APP_ACCOUNTING_API_URL`
- `REACT_APP_ACCOUNTING_SOURCE`
- `REACT_APP_ACCOUNTING_EXTERNAL_BRANCH_ID`
- `REACT_APP_ACCOUNTING_MASTER_SOURCE`
- `REACT_APP_BRANCH_DISPLAY_NAME`
- `REACT_APP_SHOP_COLOR`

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

Refresh the browser after copying. Git tracks `public/config.js`, so check the
active branch and API URLs before deploying.

For a local Caloocan frontend, copy `public/config.caloocan.local.example.js`
instead. Never change individual service files when switching branches.
