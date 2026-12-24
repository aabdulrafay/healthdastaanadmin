# Admin UX results

Last updated 2026-12-24

## Slice 1

Focus outlines use the shared 2px width and offset in both themes.

The shared palette has minimum text contrast of 6.43:1 in light mode and 6.25:1 in dark mode across primary, secondary, accent, status and body text pairs. Borders and focus rings against the three base surfaces reach at least 4.05:1 and 5.02:1 respectively.

## Slice 2

Kept the compact switch track inside a larger keyboard and pointer target. Buttons, tabs, switches, checkboxes and selects have a 44 CSS pixel minimum target.

## Slice 5

| ID    | Before                                                                   | After                                                                                                                                                       |
| ----- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UX-07 | Small switch, pagination and selection targets                           | 44px minimum with the existing compact visual track                                                                                                         |
| UX-08 | English-only navigation                                                  | English and Urdu entries for the new copy. Full locale switching and RTL layout remain for FYP-II because the rest of the portal still uses English strings |
| UX-12 | Pointer-only document preview, disconnected password label and red hints | Native document buttons support Enter and Space, label focuses its input and only errors use red                                                            |
| UX-16 | Different portal sidebars                                                | Shared focus treatment and named Identity and Security headers. Broader sidebar redesign deferred to FYP-II                                                 |

Document preview takes one activation as before and can now be reached by keyboard. Identity and security each remain one sidebar selection away. Dialogs scroll within the viewport and wrap footer actions.

## Verification

83 unit and 29 browser tests passed, including keyboard preview and light and dark accessibility scans. Lint, type checks and the production build passed. [After screenshots](screenshots/after/) use isolated fixtures because a safe live account environment was unavailable.
