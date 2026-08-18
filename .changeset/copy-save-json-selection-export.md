---
"@prisma/studio-core": minor
---

Add "copy json" and "save json" to the row/cell selection `copy as` menu. JSON export serializes the selection as a pretty-printed array of objects keyed by column name, preserving native value types (numbers, booleans, nested objects/arrays) instead of flattening everything to strings like CSV and Markdown. The `include column header` toggle has no effect on JSON output since JSON is already self-describing.
