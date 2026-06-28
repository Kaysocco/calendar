# Tools

Python scripts for deterministic execution. Each script should:
- Accept inputs via CLI args or stdin
- Output results to stdout or a file in `.tmp/`
- Be idempotent where possible
- Handle errors with clear exit codes and messages

## Adding a New Tool

1. Create `tools/<tool_name>.py`
2. Add a docstring describing inputs, outputs, and dependencies
3. Reference it in the relevant workflow in `workflows/`
