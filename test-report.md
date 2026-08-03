# Test report — RichardHruby/superset PR #26 (`demo/user-form-checks` @ 931701d)

## Environment
- Repo: `/home/ubuntu/repos/superset`, detached HEAD at `931701ddba735bb0edc1c187a0e3c259f947265c`
- Backend: `docker compose -f docker-compose-image-tag.yml up -d superset` (superset_app healthy, :8088, Superset 6.1.0)
- Frontend: dev-server on :9000 serving PR-branch source (`DISABLE_TS_CHECKER=true npm run dev-server`)
- Login: admin / admin
- **UI path note:** the React "List Users" page is at `http://localhost:9000/users/`. `http://localhost:9000/users/list/` is the *legacy Flask-AppBuilder* page and does NOT contain the modal under test.

## Scope / assumption
The PR **description** describes roles-list "Users"/"Groups" count columns and a role-naming delete confirmation. The **actual diff** (3 files) does none of that; it adds client-side validation to the Add/Edit User modal:
- `superset-frontend/src/features/users/utils.ts` — `MIN_USERNAME_LENGTH=3`, `MIN_PASSWORD_LENGTH=8`, `usernameFormatRule`, `passwordLengthRule`
- `superset-frontend/src/features/users/UserListModal.tsx` — rules attached to the `username` FormItem and (create-mode only) `password` FormItem
- `superset-frontend/src/features/users/utils.test.ts` — jest unit tests

I tested the actual diff and separately confirmed the Roles list is unaffected.

## Results

| # | Case | Input | Expected | Actual | Result |
|---|------|-------|----------|--------|--------|
| 1 | Empty required fields | username/password typed then cleared | "Username is required", "Password is required"; Save disabled | exactly those messages; Save disabled | PASS |
| 2 | Username with space | `jane doe` | "Username cannot contain spaces"; save blocked | as expected | PASS |
| 3 | Username < 3 chars | `ab` | "Username must be at least 3 characters" (literal `3`, not `%s`) | "Username must be at least 3 characters" | PASS |
| 4 | Password < 8 chars | `short` | "Password must be at least 8 characters" (literal `8`) | "Password must be at least 8 characters" | PASS |
| 5 | Whitespace-only username | `   ` (3 spaces) | "Username cannot contain spaces" | as expected | PASS |
| 6 | Boundaries + error clearing | username `abc`, password `12345678` | both inline errors disappear | both cleared | PASS |
| 7 | Happy path create | QA / Tester / `qa.tester1` / `qa.tester1@example.com` / Gamma / `password123` ×2 | user created and listed | row appears, count `1-1 of 1` → `1-2 of 2` | PASS |
| 8 | Edit mode (Regression) | open pencil on `qa.tester1` | no Password/Confirm fields, values prefilled | confirmed | PASS |
| 9 | Edit-mode username rule | `bad name` in Edit | "Username cannot contain spaces", Save disabled | as expected (no gap) | PASS |
| 10 | Edit save after correction (Regression) | restore `qa.tester1`, Save | success toast, list unchanged | "The user has been updated successfully." | PASS |
| 11 | Roles list (Regression) | Settings → List Roles | unchanged, only `Name` + `Actions` columns | confirmed — no Users/Groups count columns | PASS |
| 12 | Jest unit tests | `npm run test -- src/features/users/utils.test.ts` | pass | 1 suite / 6 tests passed | PASS |

Notes / caveats:
- The Add User "Save" button is **disabled** until all required fields are filled (pre-existing `requiredFields` gating in `FormModal`), so "click Save with an empty form" is not reachable; I triggered the required-field messages by typing and clearing the fields instead. Save remained disabled for every invalid input, so no invalid POST was ever issued.
- The create-success toast was not captured in a screenshot (it had auto-dismissed by the time I screenshotted); creation is proven instead by the new row and the `1-2 of 2` count. The **update** success toast was captured.
- Browser console showed only pre-existing dev-server warnings (jed type re-exports, antd `maskClosable` deprecation, missing service-worker in dev). No errors caused by this diff.
- Leftover test data: user `qa.tester1` (QA Tester, Gamma role) in the local dev database. Not cleaned up.

## Evidence

### Required messages still shown for empty fields (case 1)
![required messages](https://app.devin.ai/attachments/891a6829-ab30-49a1-b104-47b98c74508d/01-required-messages-empty.png)

### Username with a space rejected (case 2)
![username space](https://app.devin.ai/attachments/ce396f16-c408-47d0-9bf2-99937cfcfe58/02-username-space-error.png)

### Username min length — renders "3", not "%s" (case 3)
![username min length](https://app.devin.ai/attachments/cffd3902-7011-41bf-bb2f-72f58271bed9/03-username-min-length-3.png)

### Password min length — renders "8", not "%s" (case 4)
![password min length](https://app.devin.ai/attachments/0a4f1d12-17f2-45b3-a55d-0a9fe83459eb/04-password-min-length-8.png)

### Whitespace-only username rejected (case 5)
![whitespace only](https://app.devin.ai/attachments/2d43834d-fa87-4928-9250-df10bb4824c4/05-username-whitespace-only.png)

### Boundary values clear both errors (case 6)
| 🔴 Before (invalid) | 🟢 After (`abc` / 8-char password) |
|---|---|
| ![before](https://app.devin.ai/attachments/0a4f1d12-17f2-45b3-a55d-0a9fe83459eb/04-password-min-length-8.png) | ![after](https://app.devin.ai/attachments/eda815d9-36c2-454b-8109-f2b5c4e597f6/06-boundary-errors-cleared.png) |

### Valid form → Save enabled, user created (case 7)
| Valid form | User in list |
|---|---|
| ![valid form](https://app.devin.ai/attachments/36ddfd56-8f01-4a1b-913c-559f3a6c409f/07-valid-form-save-enabled.png) | ![created](https://app.devin.ai/attachments/fb6f2c19-bd53-456a-a163-23b3976bfb30/08-user-created-in-list.png) |

### Regression — Edit mode: no password fields, rule still applies, save works (cases 8–10)
| No password fields | Invalid username blocked |
|---|---|
| ![edit mode](https://app.devin.ai/attachments/f3ccd750-e704-4ebc-b86e-99f6707c8ba1/09-edit-mode-no-password-fields.png) | ![edit blocked](https://app.devin.ai/attachments/bb171174-0f2c-4181-8cd8-46d6502dc43e/10-edit-username-space-blocked.png) |

![edit save success](https://app.devin.ai/attachments/912c24d9-3efd-4074-9ddf-97f4453d5e80/11-edit-save-success-toast.png)

### Regression — Roles list unchanged (case 11, documents the PR-description mismatch)
![roles list](https://app.devin.ai/attachments/68ef176e-bbe4-4b59-8a1c-f498080def7d/12-roles-list-no-count-columns.png)

### Unit tests (case 12)
```
PASS src/features/users/utils.test.ts (6.734 s)
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
```
