# SchemaGuard: How to Use

SchemaGuard compares two JSON Schema files, lets you decide change by change what to keep, and exports a finalized schema. It compares schema definitions (types, required fields, enums, constraints).

## 1. Load your schemas (Compare tab)

- **Baseline** (left) is your current schema, such as production or v1.
- **Candidate** (right) is the new, proposed schema, such as staging or v2.

For each side you can:
- Click **Browse…** to pick a `.json` file, or drag and drop a file onto the panel.
- Paste JSON Schema straight into the editor.
- Click **Clear** to empty that editor.

Each panel shows the filename, file size, and a validation status (invalid JSON, schema errors and warnings appear inline). To try it quickly, pick a preset and click **Load preset**.

Other toolbar buttons:
- **⇄ Swap** switches baseline and candidate.
- **Compare schemas** runs the comparison. It also resets any earlier decisions.

## 2. Read the results

After comparing you will see:
- **KPI cards**: total changes, breaking, warnings, additive, and unchanged nodes.
- **Compatibility mode** (dropdown), which controls how severity is judged:
  - **Backward**: data valid under the baseline must stay valid under the candidate.
  - **Forward**: data valid under the candidate must also be valid under the baseline.
  - **Full**: both of the above (no tightening or loosening).
  - **Strict**: any non-metadata change is flagged.
- **Filters**: All, Breaking, Warning, Additive, Added, Removed, Modified, plus a search box for property names and JSON Pointer paths.
- **Schema tree**: green is added, red is removed, amber is modified, gray is unchanged. Use the ▾/▸ arrows to collapse or expand.
- **Inspector**: click any tree node to see its changes, the reason for each severity, and a side-by-side or unified diff of the baseline and candidate definitions.

### Severity colors
- **Breaking (red)**: existing data or consumers may fail, for example a removed property, a newly required property, a narrower type, or a stricter constraint.
- **Warning (amber)**: needs review, for example a widened type, a relaxed constraint, a changed format, a possible rename, or a keyword that cannot be analyzed automatically.
- **Additive (green)**: safe under the selected mode, for example a new optional property or added enum values.

Severity depends on the selected mode, so the same change can be red in one mode and green in another.

## 3. Reconcile (Reconcile tab)

Each detected change is a card with **Accept** and **Reject** buttons.

| Decision | What it does |
|---|---|
| **Accept** | Applies the candidate's version of that change to the final schema. |
| **Reject** | Keeps the baseline's version. The change is not applied. |
| **No decision (pending)** | Treated as Reject. The baseline version is kept. |

Click the active button again to clear your decision.

What accepting means for each kind of change:
- **Added property**: accept includes the new property (and its required status). Reject leaves it out.
- **Removed property**: accept removes it from the schema. Reject keeps it.
- **Modified keyword** (type, enum, minimum, pattern, format, and so on): accept uses the candidate value. Reject keeps the baseline value.
- **Required change**: accept applies the candidate's required setting for that property. Reject keeps the baseline's.

Decisions are applied one at a time, so accepting a change on a parent object never overwrites decisions you made on its nested properties.

### Bulk actions
- **Accept all** / **Reject all**
- **Accept all breaking** / **Accept all warnings** / **Accept all additive**
- **Reset decisions** (clears everything back to pending)

Filters and search also apply to this tab, so you can review a subset at a time.

### Conflicts
If two accepted changes contradict each other, for example you accept a change to a node's `type` or `$ref` while also accepting changes to properties nested under it, a **Conflict** card appears. Resolve it by rejecting one of the two changes using the buttons on the card. Export stays disabled until all conflicts are resolved.

## 4. Export (Final Schema tab)

- Shows the complete reconciled JSON Schema as a collapsible, color-coded tree. Use **Expand all** or **Collapse all**.
- Shows the counts of accepted, rejected, and pending changes, and a validity status.
- Enter your preferred filename (default `schema_finalized.json`; `.json` is added if missing).
- **Download .json** saves the full schema (never just the differences).
- **Copy JSON** copies the pretty-printed schema to your clipboard.

Download is disabled while there are conflicts or the result is not a valid schema.

## 5. Saving and resetting

- Editor contents, decisions, compatibility mode, filters, and theme are autosaved in your browser's LocalStorage and restored on refresh. Nothing is uploaded anywhere.
- Your original files are never modified.
- **Reset workspace** clears the editors, decisions, and saved data.

## Limitations

- `oneOf`, `anyOf`, `allOf`, `$ref`, tuple-style `items`, and keywords like `if/then/else` or `patternProperties` are compared as whole values, flagged as warnings, and preserved. They are not analyzed in depth.
- External `$ref` targets cannot be resolved offline.
- Entries in `required` that name properties not declared under `properties` are not compared (the baseline values are kept).