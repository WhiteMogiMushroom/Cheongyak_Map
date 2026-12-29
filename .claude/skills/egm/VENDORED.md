# 가져온 방법

- 출처: https://github.com/google/elephant-goldfish-model (b3f67f3, Apache-2.0)
- 플러그인 대신 `.claude/skills/` 에 바로 넣어서, 플러그인 루트에 있던 `resources/`·`agents/`·`docs/`(일부)를 이 폴더로 옮겼어요.
- 바꾼 것: SKILL.md 등에서 `../../` 와 `${CLAUDE_PLUGIN_ROOT}` 경로를 이 폴더로 고쳤어요. 내용은 그대로예요.
- 이름에 `egm:` 을 붙이지 않고 `/egm`, `/egm-review` 처럼 써요. 전용 검토 에이전트는 등록하지 않아서 일반 에이전트가 `agents/` 의 역할 문서를 읽고 검토해요.
