> Status: Current | Last updated: 2026-12-05

# Admin design implementation

[Global CSS](../app/globals.css) defines the Clinical Vitality palette. Light surfaces include `#f7f9ff`, `#ffffff` and `#e4effd`, with text `#121d27`, primary navy `#002654` / `#0b3c78`, secondary teal `#006b5f` / `#00a896`, tertiary emerald `#00875a`, error `#ba1a1a`, and amber warning `#b45309` on `#fef3c7`. Fixed palette values and the Deep Oceanic Slate overrides live alongside those variables. Dark surface begins at `#0b131e`.

[Root layout](../app/layout.tsx) loads Plus Jakarta Sans and runs a pre-paint theme script. It reads `hd_admin_theme`, uses the system dark preference when no preference exists, and sets the root class and `data-theme`. Tailwind utilities define responsive spacing per component, including `gap-4` dashboard grids and padded cards. Shared components provide buttons, cards, role/status badges, tables and dialogs. Icons use Lucide React. Role badge colors are in [role configuration](../lib/constants.ts).

The sidebar uses the shared confirmation dialog for sign-out. The shared page and data loaders cover initialization and in-page loading. Reuse these components to keep navigation and loading behavior consistent.
