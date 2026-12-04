# FriendsConnect Workspace Rules

## Design System & UX Standards
- Follow [`design-system/friendsconnect/MASTER.md`](./design-system/friendsconnect/MASTER.md) and [`design-system/friendsconnect/tokens.css`](./design-system/friendsconnect/tokens.css) for design tokens, spacing, elevation, and pre-delivery checks.
- **Brand Palette**: Preserve the **Black (`#000000` / `#09090B`), White (`#FFFFFF`), and Crimson Red (`#E11D48`)** visual identity across `apps/web` and `apps/admin`.
- **Browser & Accessibility Baseline**:
  - Use the shared `<ModalDialog>` (native `<dialog>` with `showModal()`, `closedby` + backdrop fallback, `overscroll-behavior: contain`) for all modal overlays.
  - Every icon-only button requires `aria-label`; decorative icons require `aria-hidden="true"`; interactive elements must be semantic `<button>` or `<a>` with `:focus-visible` rings and `touch-action: manipulation`.
  - Honor `prefers-reduced-motion`, `prefers-reduced-transparency`, and `env(safe-area-inset-bottom)` for fixed mobile bars.
  - Never use `window.alert()` in user-facing UI flows; use inline feedback or `aria-live="polite"` status toasts.
  - Auth & form inputs must include `id`/`htmlFor`, `autocomplete`, `inputMode`, `enterKeyHint`, and `spellCheck={false}` on identifiers; chat/message Enter handlers must guard `!e.nativeEvent.isComposing && e.keyCode !== 229`.
