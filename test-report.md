# E2E Test Report — RichardHruby/superset PR #28 (`demo/user-status-indicator`)

- **SHA tested:** `a663bd79fd95cc2464dbd4d9b41d37e994471d90`
- **Environment:** local Superset backend (`superset_app` docker container, `:8088`) + PR-branch frontend served by webpack dev server at `http://localhost:9000`, logged in as `admin`.
- **Method:** manual computer-use UI interaction, full screen recording with annotations.
- **Recording:** `/home/ubuntu/screencasts/rec-7a12de1f-54da-4e44-b832-72bea9becda4/rec-7a12de1f-54da-4e44-b832-72bea9becda4-edited.mp4`

## Verdict

| # | PR claim | Result |
|---|---|---|
| 1 | "Status" column with green `Active` / grey `Inactive` tags | **PASS** |
| 2 | Add User modal: "Is active?" checked by default + helper text | **PASS** |
| 3 | Editing an existing user preserves that user's current active state | **FAIL** |

The headline claim of the PR (#3) is broken: opening **Edit** on an inactive user shows "Is active?" **checked**, and saving the form (without touching that field) **silently reactivates a deactivated account**. This is a security-relevant regression: an admin fixing a typo on a disabled account re-enables that account's login.

---

## T1 — Status column renders tags (PASS)

**Steps:** Settings → List Users (`/users/`).
**Expected:** column header `Status` (not the old `Is active?`); active user shown as green `Active` tag (not plain text `Yes`).
**Actual:** exactly that.

![T1 Status column with green Active tag](https://app.devin.ai/attachments/cf36f159-3f4f-421b-9f57-bd7a71958059/ss_zoom_a66d3712.png)

## T2 — Add User modal default + helper text (PASS)

**Steps:** click **+ User**, observe "Is active?" before touching anything.
**Expected:** checkbox checked; helper text `Inactive users keep their data but cannot log in.`
**Actual:** both present.

![T2 Add User modal default checked with helper text](https://app.devin.ai/attachments/4e366762-6654-4e05-9e08-58a6dc022cd7/ss_zoom_ea40d664.png)

## T3 — Creating an inactive user (PASS)

**Inputs:** First name `Ina`, Last name `Ctive`, Username `inactive_tester`, Email `inactive_tester@example.com`, Roles `Gamma`, password/confirm `Password123`, **"Is active?" unchecked** → Save.
**Expected:** row `inactive_tester` with grey `Inactive` tag.
**Actual:** grey `Inactive` tag, visually distinct from admin's green `Active`.

![T3 New user listed as Inactive](https://app.devin.ai/attachments/4a5ffb81-ac7d-4f40-84f1-394020555fd1/ss_zoom_da1b5aed.png)

## T4 — Edit modal on an inactive user (FAIL) 🔴 most damning

**Steps:** hover the `inactive_tester` row → click the pencil (Edit user) action.
**Expected (per PR):** "Is active?" **unchecked**.
**Actual:** "Is active?" **checked**, while the list behind the modal still shows the user as `Inactive`.

![T4 Edit modal shows Is active? checked for an Inactive user](https://app.devin.ai/attachments/1690b1eb-d1f5-4d84-bfcb-54e4e8742be3/ss_1b313a15.png)

![T4 zoom — checkbox is checked](https://app.devin.ai/attachments/e39f8183-766c-41d4-8d0a-056474c8dbc5/ss_zoom_addf4920.png)

**Root cause:** `superset-frontend/src/features/users/utils.ts:50`

```ts
active: user?.active || true,   // `false || true` === true → always true
```

`getUserFormInitialValues` is used by both Add and Edit (`superset-frontend/src/features/users/UserListModal.tsx:117`), so the Add-modal default appears to work "by accident" while Edit is wrong for every inactive user. Correct form would be `active: user?.active ?? true`.

Note: an exactly-zero-change save is not possible in the UI — the Save button stays disabled until the form is dirtied — so T5 was performed with a realistic unrelated edit (see below).

## T5 — Saving an unrelated edit reactivates the user (FAIL)

**Steps:** in the same Edit modal, change **Last name** `Ctive` → `Ctivex` (a typo fix), do **not** touch "Is active?", click **Save**.
**Expected (per PR):** row stays `Inactive`.
**Actual:** row flips to green `Active` — the account was silently re-enabled.

![T5 User silently reactivated after unrelated edit](https://app.devin.ai/attachments/d8fd1c47-2d5e-431e-9c7d-dc7348328e14/ss_34eb0be5.png)

![T5 zoom — Inactive became Active](https://app.devin.ai/attachments/ba7d4b1f-d913-4559-b833-2b681eb4830d/ss_zoom_d8011c1a.png)

## T6 — Regression pass (PASS)

- **Explicit deactivation still works:** re-opening Edit, unchecking "Is active?" and saving returns the row to grey `Inactive`.
- **Status filter:** filter `Is active? = No` → `1-1 of 1`, only `inactive_tester` with the grey tag. (The filter control label is still `Is active?`, unchanged by this PR.)

![Regression — status filter returns only the inactive user](https://app.devin.ai/attachments/3e0cf344-e129-490d-835b-3706c684341c/ss_b64069f3.png)

- **Sorting:** clicking the `First name` header sorts (`sortColumn=first_name&sortOrder=asc`), tags keep rendering.
- **Edit of an active user:** admin's Edit modal shows "Is active?" checked (correct for an active user); Cancel leaves state unchanged.
- **Delete:** trash action + typing `DELETE` removed `inactive_tester`; list returned to `1-1 of 1`.

![Regression — delete cleanup](https://app.devin.ai/attachments/d8768918-d2c0-4036-ba83-ec9fdfefbd6e/ss_48284e0c.png)

- **Console:** no new errors attributable to this PR. Pre-existing noise only: antd deprecation warnings (`maskClosable`, `destroyPopupOnHide`), an rc-select "Cannot update a component while rendering" React warning, and a 404 on `static/service-worker.js` (dev-server artifact). No failed API calls observed during the flow.

## Repro steps for the bug

1. Settings → **List Users** → **+ User**.
2. Fill required fields, pick any role, **uncheck "Is active?"**, Save → user appears with grey `Inactive` tag.
3. Hover that row, click the pencil **Edit user** icon → "Is active?" is **checked** (bug 1).
4. Change any other field (e.g. Last name) and click **Save** → the row now shows green `Active` (bug 2).

**Fix:** `superset-frontend/src/features/users/utils.ts:50` — use `active: user?.active ?? true` instead of `user?.active || true`.
