# SchemaDiff

Visual JSON Schema diff & reconciliation web tool. Compare two JSON Schemas, accept or reject each change, and export a finalized schema. Vanilla JS, no dependencies, works offline; all data stays in your browser.

## Run

Click **Load preset** then **Compare schemas** to try it, or upload/paste your own two schemas.

Workflow: **Compare** (inspect changes) → **Reconcile** (accept/reject) → **Final Schema** (preview, copy, download `.json`).

## Structure

```
index.html                     page markup + script tags
css/style.css                  styles and light/dark theme variables
js/utils.js                    JSON-pointer and compare helpers
js/schema-normalizer.js        SchemaNormalizer
js/diff-engine.js              DiffEngine
js/compatibility-engine.js     CompatibilityEngine (severity by mode)
js/schema-validator.js         SchemaValidator
js/reconciliation-engine.js    ReconciliationEngine (merge + conflicts)
js/presets.js                  three demo schema pairs
js/storage-manager.js          LocalStorage autosave
js/export-manager.js           download / copy
js/ui-controller.js            rendering and events
js/main.js                     entry point
```

Scripts are plain `<script>` files loaded in order so the app runs from `file://`, where browsers block module imports. Keep the order in `index.html` if you edit it.

## Notes

- Unsupported keywords (`if/then/else`, `patternProperties`, `oneOf`/`anyOf`/`allOf`, etc.) are compared as whole values, flagged for manual review, and preserved.
- Undecided changes are exported as the baseline version.
- Reset workspace clears the autosaved data.
