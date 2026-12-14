> Status: Current | Last updated: 2026-12-14

# Admin design implementation

Sign-in MFA actions use shared compact spacing and wrap on narrow screens.

[Tokens](../app/tokens.css) mirror the backend design-tokens.json light and dark colour roles, type scale, spacing, radii and shadows. [Global CSS](../app/globals.css) exposes them to Tailwind 4 through `@theme inline`, sets the focus ring and respects reduced motion. The [root layout](../app/layout.tsx) uses Plus Jakarta Sans and applies the saved theme or system preference before paint.

Use [Button](../components/ui/Button.tsx) for actions and [Input](../components/ui/Input.tsx) and [Select](../components/ui/Select.tsx) for labelled fields with associated hint and error copy. MFA uses [AuthenticatorCodeField](../components/ui/AuthenticatorCodeField.tsx) for TOTP and recovery codes. [StatusChip](../components/ui/Badge.tsx) uses domain and API state to select a catalogue label and colour role. [PageHeader, EmptyState, ErrorState and LoadingSkeleton](../components/ui/States.tsx) provide shared page structure and request feedback. [Table](../components/ui/Table.tsx) provides the administrative table layout.

Destructive actions collect a reason where supported by the backend workflow. `Modal` and `ConfirmDialog` trap keyboard focus, focus `Cancel` initially on destructive/warning confirmations, and restore focus to the opener on close (`U-26`). Interactive controls use minimum `44px` target sizing (`U-09`) and `2px` `--hd-color-focus-ring` outlines (`U-24`). Use the formats in [utilities](../lib/utils.ts) and [identifier masking](../lib/sanitizer.ts) for date display and protected identifiers. Error codes map through [English](../messages/en.json) and [Urdu](../messages/ur.json) catalogues from backend `error-codes.json`, displaying `requestId` as `"Error reference: <id>"` (`U-17`).
