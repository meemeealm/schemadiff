## How Comparison, Compatibility, and the Final Schema Work

### Comparing two schemas

SchemaGuard takes two versions of the same JSON Schema, a baseline (v1) and a candidate (v2), and lists every structural difference between them. Each difference becomes its own change that you can accept or reject.

Example:

| Field | Baseline | Candidate | Detected change |
|---|---|---|---|
| `customer_id` | integer | string | Type modified |
| `email` | required string | absent | Property removed |
| `country` | absent | optional string | Property added |
| `age` | integer | number | Type widened |

### Compatibility

Compatibility tells you what could break if you move from the baseline to the candidate. Pick a mode in the Compare tab:

| Mode | Meaning | Typical use |
|---|---|---|
| **Backward** | Data valid under the baseline must stay valid under the candidate. | APIs and data contracts with existing records. |
| **Forward** | Data valid under the candidate must also be valid under the baseline. | Older consumers still read newly produced data. |
| **Full** | Both directions must hold. | Strictest safe-change policy. |
| **Strict** | Any non-metadata change is flagged. | Audits and tightly controlled contracts. |

Applying **Backward** mode to the example above:

- `customer_id` integer → string is **Breaking** (red). Existing integer values are no longer valid.
- `email` removed is **Breaking** (red). Existing data and consumers rely on it.
- `age` integer → number is a **Warning** (amber). Old values still pass, but the type is wider and needs review.
- `country` added as optional is **Additive** (green). Existing data remains valid.

Severity depends on the mode. For example, adding an enum value is safe in Backward mode but breaking in Forward mode, because new data may contain a value that older consumers reject.

Changes that cannot be analyzed automatically (such as `oneOf`, `anyOf`, or a changed `pattern`) are shown as warnings and need manual review.

### The final schema

The final schema is the baseline with your accepted changes applied:

1. SchemaGuard copies the baseline.
2. It applies only the changes you accepted.
3. Rejected and undecided changes are skipped, so the baseline version is kept.

If you accept `country` and `age`, and reject the `customer_id` type change and the `email` removal, the result is:

- `customer_id`: integer (kept from the baseline)
- `email`: still present and required (kept from the baseline)
- `country`: optional string (taken from the candidate)
- `age`: number (taken from the candidate)

Accepting everything produces the candidate, and rejecting everything produces the baseline.  

Local $refs are resolved and definition changes are shown at every usage site. External and anchor-style $refs are compared as plain strings.

The exported file is always a complete, valid JSON Schema, never only a list of differences. Metadata, `$ref`, definitions, and keywords SchemaGuard does not analyze are preserved from the baseline unless you accepted a change to them. Your original files are never modified.