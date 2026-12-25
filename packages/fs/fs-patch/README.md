# @aethroxis/fs-patch

Pure Codex-style patch parser and LF text updater with structured match failures, imported from DeepSeek Harness `0.4.0-alpha.1` (`packages/fs/fs-patch`).

## Exports

- `parsePatch(patch)` — parses `*** Begin Patch` / `*** End Patch` multi-file operations (`add`, `delete`, `update` with optional `moveTo`).
- `applyHunks(before, hunks)` — applies ordered update hunks atomically against LF-normalized text with multi-pass whitespace/punctuation matching and structured `HunkApplyFailure` diagnostics.
- `PatchParseError` — syntax error carrying the 1-based input line number.
