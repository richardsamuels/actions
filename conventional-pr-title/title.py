import os
import re

pattern = (
    r"(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)"
    r"(\([^()\s]+\))?!?: [^\s][^\r\n]*"
)

if not re.fullmatch(pattern, os.environ["TITLE"]):
    raise SystemExit("Use a Conventional Commit title such as 'chore(deps): update node'.")
