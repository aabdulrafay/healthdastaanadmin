> Status: Current | Last updated: 2026-12-24

# Admin design implementation

Sign-in MFA actions use shared compact spacing and wrap on narrow screens.

[Tokens](../app/tokens.css) mirror the backend design-tokens.json light and dark colour roles, type scale, spacing, radii and shadows. [Global CSS](../app/globals.css) exposes them to Tailwind 4 through `@theme inline`, sets the focus ring and respects reduced motion. The [root layout](../app/layout.tsx) uses Plus Jakarta Sans and applies the saved theme or system preference before paint.

Use [Button](../components/ui/Button.tsx) for actions and [Input](../components/ui/Input.tsx) and [Select](../components/ui/Select.tsx) for labelled fields with associated hint and error copy. MFA uses [AuthenticatorCodeField](../components/ui/AuthenticatorCodeField.tsx) for TOTP and recovery codes. [StatusChip](../components/ui/Badge.tsx) uses domain and API state to select a catalogue label and colour role. [PageHeader, EmptyState, ErrorState and LoadingSkeleton](../components/ui/States.tsx) provide shared page structure and request feedback. [Table](../components/ui/Table.tsx) provides the administrative table layout.

Destructive actions collect a reason where supported by the backend workflow. `Modal` and `ConfirmDialog` trap keyboard focus, focus `Cancel` initially on destructive/warning confirmations, and restore focus to the opener on close (`U-26`). Interactive controls use minimum `44px` target sizing (`U-09`) and `2px` `--hd-color-focus-ring` outlines (`U-24`). Use the formats in [utilities](../lib/utils.ts) and [identifier masking](../lib/sanitizer.ts) (`maskEmail`, `maskCnic`, `PKT` dates) for display and protected identifiers. Error codes map through [English](../messages/en.json) and [Urdu](../messages/ur.json) catalogues from backend `error-codes.json`, displaying `requestId` as `"Error reference: <id>"` (`U-17`).

## U1 cross-client contrast and heuristic pass (2026-12-14)

- Bundled local fonts in `app/fonts/` (`PlusJakartaSans.ttf`, `NotoNastaliqUrdu-Regular.ttf`) loaded via `next/font/local`, aligned `12px` (`--hd-radius-field`) control radii, `120/200/300/0ms` motion tokens, and OS-default theme resolution (`U-03`).
- Fixed dark-mode contrast failures on `/feature-flags` active category buttons, `PageLoader` dark `logo-white.png` rendering, `StatCard` secondary typography, `StatusChip` unknown-status fallback (`'info'`), and eager `logo.png`/`logo-white.png` rendering on `/login` (`U-20`).
- Fixed all 7 critical `select-name` violations across `/users`, `/organizations`, `/audit-logs`, and `/identity`, added `role="tablist"`/`role="tab"` semantics on `/organizations` and `/verification`, masked emails on `/users` and `/audit-logs`, and added inline password validation + show/hide toggle on `/login`.
- Added `e2e/u1-contrast-axe.spec.ts` (`npm run test:e2e:axe`, wired into `.github/workflows/ci.yml`) scanning all 12 admin routes + `/login` across light and dark themes (`26` cases). Admin portal remains English-only (`U-21` Urdu/RTL deferred out of U1).

## Theme alignment

Focus outlines use the shared 2px width and offset in both themes.
