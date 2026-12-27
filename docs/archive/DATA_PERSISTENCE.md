# Data persistence · حفظ البيانات

## On the device

- `localStorage` is the working copy. Every change is saved at once, including unfinished answers and application drafts.
- IndexedDB (`kad_growth_v2`, store `snapshots`) holds a recovery copy, written shortly after each change. If the working copy is missing or damaged, the recovery copy is restored at start-up. A damaged copy is kept under a `.damaged` key.
- Personal mode uses one record. Each team account has its own record on a shared device, and sign-out offers to remove it.
- Two open tabs exchange changes, so an old tab does not overwrite newer work.

Clearing all site data, private browsing, or another browser, device or address means a new, empty record. Export a backup from Settings first.

## Team mode

The server copy of reading marks, applications, scores and completion wins. Changes that could not be sent wait in the account record and are sent after reconnecting or signing in again. Notes, tools, practice cases, self-ratings and sector checks stay on the device.

## Backups

The exported file carries a checksum that detects accidental damage and simple edits. It is not a signature. Files from releases 1 and 2 still import. Import is available in Personal mode only, because the server is the source of truth for team accounts.
