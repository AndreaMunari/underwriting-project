---
name: OpenAPI Zod compatibility
description: Orval integer schemas can emit Zod 4-only helpers in this workspace
---

When adding API schemas, prefer numeric fields without OpenAPI `integer` types unless the generated validation package is upgraded to Zod 4.

**Why:** The current generated validation package resolves Zod 3, while Orval emits `zod.int()` for OpenAPI integer fields; codegen succeeds but the workspace typecheck fails.

**How to apply:** Use `type: number` for identifiers and bounded numeric inputs in the OpenAPI contract, then rerun codegen and the root library typecheck.