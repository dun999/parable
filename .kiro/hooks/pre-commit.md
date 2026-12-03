# Hook: pre-commit

**Trigger**: before git commit

**Instructions**:
Before committing, verify:
1. No `.env.local` or other secret files are staged (`git diff --cached --name-only`)
2. No hardcoded API keys, tokens, or passwords in staged TypeScript/JavaScript files
3. Test files exist for any new server action or API route being committed
4. The commit message follows the conventional commits format (`feat:`, `fix:`, `refactor:`, `style:`, `chore:`, `docs:`, `test:`)

If checks fail, explain what needs to be fixed before committing.
