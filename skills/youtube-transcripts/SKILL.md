---
name: youtube-transcripts
description: Use this when you need the text of YouTube videos (one URL or the latest uploads of a channel), free and local, without spending agent usage or paid API credits on the transcription itself.
---

# YouTube transcripts

Get the text of YouTube videos for free and locally. No paid services, API keys, browser cookies or accounts.

## Configure me first

| Placeholder | What it is |
|---|---|
| `{{TOOL_DIR}}` | Folder where you keep your transcription script, if you use one |
| `{{OUTPUT_DIR}}` | Folder where transcripts are saved |
| `{{CAPTION_LANGS}}` | Caption languages to prefer, in order, separated by commas, for example `en,en-orig` |
| `{{TIMEZONE}}` | Time zone for dates in the output |

## Setup (once)

1. Python 3 and ffmpeg.
2. `python3 -m venv .venv && .venv/bin/pip install -U yt-dlp faster-whisper requests`. Activate that environment (`source .venv/bin/activate` on macOS/Linux, `.venv\Scripts\activate` on Windows) before running the commands below, or run its yt-dlp by its full path. `requests` is only needed if your script fetches a public transcript website.
3. Optional: the faster-whisper `small` model downloads on first use (about 460 MB).

## Steps

1. **One video.** Download its captions with yt-dlp, without the video:
   `yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "{{CAPTION_LANGS}}" --sub-format vtt -o "{{OUTPUT_DIR}}/%(id)s" "URL"`
   Prefer manual captions over automatic ones.
2. **Latest uploads of a channel.** List them first, then transcribe each one:
   `yt-dlp --flat-playlist --playlist-end N --print "%(id)s %(title)s" "https://www.youtube.com/@CHANNEL/videos"`
   You can also use the channel's public RSS feed (`https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID`), which lists the most recent uploads with date and title.
3. **Clean the captions.** Remove timestamps, tags, sound notes such as [music], and the repeated lines of automatic captions. Keep the text in paragraphs.
4. **If there are no captions,** try a public transcript website as described under "Methods, in order". If that fails, download only the audio (`yt-dlp -x --audio-format wav -o "{{OUTPUT_DIR}}/%(id)s.%(ext)s" "URL"`) and transcribe it locally with faster-whisper on CPU. `float32` is safer than `int8`, which truncated the text in tests.
5. **Save** one Markdown file per video in `{{OUTPUT_DIR}}`, with a header: title, channel, publish date, URL, duration, method used and word count. Use `{{TIMEZONE}}` for dates and times. Name it with the date and the video id, for example `YYYY-MM-DD_<id>_<short-title>.md`.
6. **Don't repeat work.** If a file with that video id already exists, skip it.

If you write your own script for this, keep it in `{{TOOL_DIR}}`, follow the same order of methods and the same rules, and make it skip videos already transcribed.

## Methods, in order

1. YouTube captions via yt-dlp (manual first, then automatic). About 5 seconds per video.
2. A public transcript website over plain HTTP, as a fallback. Works only sometimes, because bot protection may block it.
3. Local faster-whisper on CPU. About 3 minutes per 10-minute video.

## Exit codes (if you script it)

0 ok, 1 usage error, 2 YouTube bot check, 3 no transcript, 4 video unavailable, 5 mixed failures on a channel, 6 missing tool.

## Rules

- Never use browser cookies or accounts. If YouTube asks to confirm you're not a bot, report it and stop; don't try to get around the block.
- Automatic captions and speech-to-text get some words wrong, especially proper names.
- What someone says in a video is their opinion: attribute it, and check any fact against another reliable source before using it.
