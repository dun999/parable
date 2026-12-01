# Hook: on-save

**Trigger**: file save (any .ts or .tsx file under `src/`)

**Instructions**:
When a TypeScript source file is saved, check whether:
1. Any imports reference modules that don't exist in the project
2. The file introduces `any` types without an explanatory comment
3. New functions that accept external data don't validate with Zod
4. API route files follow the `{ data, error, meta? }` response convention

If any of these issues are found, report them as a list. Do not auto-fix — let the developer decide.
