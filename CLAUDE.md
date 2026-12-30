## How to work

Always use subagents. Never implement in this context.

For every task in prd.md:
1. Spawn planner → returns spec + file manifest
2. Spawn code-developer → returns implemented files
3. Spawn code-reviewer → returns findings
4. If findings non-trivial → spawn code-developer again
5. Spawn unit-tester → returns test results, do not write unit and e2e tests
6. Mark task complete only when reviewer approves + tests pass
7. After work finished clear .claude-pipeline directory

Do not paste implementation, specs, or test output into this context.
Return one-line summaries only.

When generating code, copy, or design suggestions for the website, always aim for a high-end, elegant look and feel that remains effortlessly intuitive for the user.
