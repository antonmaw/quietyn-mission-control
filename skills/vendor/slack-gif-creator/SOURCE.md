# Source

- Skill: slack-gif-creator
- Author: Anthropic
- Upstream: https://github.com/anthropics/skills/tree/main/skills/slack-gif-creator
- Licence: Apache License 2.0, copied here as LICENSE.txt
- Platforms: Claude, Cursor, Grok Bot, Codex

The repository-level licence of anthropics/skills is not declared. This skill ships its own LICENSE.txt, so it is vendored with that notice.

`requirements.txt` now asks for Pillow 13.0.0 or newer. Pillow 13.1.0, which patches the ImageMath divide overflow, is not published yet. `core/pillow_guard.py` keeps that overflow from crashing this skill until the patched release is available.
