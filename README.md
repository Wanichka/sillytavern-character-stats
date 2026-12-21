# Character Stats

A theme-aware SillyTavern extension for viewing the user's and NPCs' current stats beside a large portrait. Works as a standalone window or as a block inside [Roleplay Tools](https://github.com/Wanichka/sillytavern-roleplay-tools).

<details>
<summary>Previous layout (v1.3 screenshots)</summary>
<p align="center">
  <a href="docs/screenshots/player-profile.png"><img src="docs/screenshots/player-profile.png" width="48%" alt="Player profile for Alice, showing appearance, outfit, inventory, and scene details"></a>
  <a href="docs/screenshots/npc-profile.png"><img src="docs/screenshots/npc-profile.png" width="48%" alt="NPC profile for Trafalgar Law, showing appearance, outfit, current state, and status meters"></a>
</p>
</details>

## Features

- A compact header picker with **In scene** and **All characters** filters and a persistent per-chat roster.
- Time and date appear together below the portrait and identity. The scene stays visible when switching profile tabs.
- A fixed **2:3 user portrait**. Images fill the frame with proportional cropping from the top; square images no longer change the frame's shape.
- **Square NPC portraits**. New non-square NPC uploads are rejected without replacing the previous portrait. Existing inherited portraits continue to use the square frame.
- Editable birth date under the name. Player appearance sits next to the portrait or below it on narrow panels.
- **Player** — location and weather above two tabs. **Status** shows the cycle and meters. **Items** shows the outfit and inventory. If only one tab has enabled content, its sections appear directly.
- **NPCs** — presence and mood beside the portrait. Current state, weather, meters, outfit and appearance follow in one column, with no tabs.
- **Arousal, fatigue and pain** share one row. **Details** toggles the comments for that character. Unrecognized values remain visible as text.
- Optional **Notes** below the profile, saved separately for each character in each chat.
- **Collapsible outfits** for both the user and NPCs. Click the outfit header or use the keyboard; the expanded/collapsed choice is remembered separately for each person in each chat. Existing chats start expanded.
- Scene date, time, and weather are shown as supplied, including long weather descriptions. The Weather heading uses a local icon selected from Russian or English descriptions and emoji. Explicit sky cues take priority over the scene clock. For clear or partly cloudy skies without a day/night cue, 20:00–05:59 is treated as night. A thermometer indicates an unrecognized description. This is a visual heuristic, with no model requests or new tags.
- Reuse Character Thoughts avatars, aliases, and display names, with optional per-chat overrides.
- Choose visible sections and individual meters in settings.
- SillyTavern theme colors and body font, with Georgia for character names, headings and scene time. SVG icons are bundled locally.
- Standalone and Roleplay Tools docking modes, Russian and English interfaces, and per-chat JSON backups.
- Disk-backed profiles and separate avatar files in SillyTavern, with verified migration from older browser storage.

## Installation

In SillyTavern, open **Extensions → Install extension** and paste:

```text
https://github.com/Wanichka/sillytavern-character-stats
```

Reload SillyTavern. Use the portrait-card launcher to open Character Stats. With Roleplay Tools installed and docking enabled, it appears as a registered block; place it on your preferred page using Roleplay Tools settings.

For manual installation, place this repository in a third-party extension folder named `sillytavern-character-stats`. Keep `manifest.json`, `index.js`, and `style.css` at the repository root.

No build step, API key, or additional model call is required. Character Thoughts and Roleplay Tools are optional.

## Data sources

The extension reads existing assistant-message info blocks. It does not create stats, infer facts from narrative prose, edit messages, or add anything to the model prompt.

| View | Source | Display |
| --- | --- | --- |
| User | `user_stats/basic_info` | Appearance; name when prefixed with `Name's appearance:`; age remains part of the appearance text |
| User | `user_stats/outfit` | Outfit description |
| User | `user_stats/inventory` | Inventory description |
| User | `user_stats/cycle` | Cycle or pregnancy status |
| User | `user_stats/arousal`, `fatigue`, `pain` | Scores and comments in a shared meter card |
| User | `general_stats/location` | Current scene location |
| NPC | `char_stats/char_info` | Appearance, character discovery, and name boundaries |
| NPC | `char_stats/char_outfit` | Outfit description |
| NPC | `char_stats/char_notes` | Current state, including location when supplied |
| NPC | `char_stats/char_mood` | Mood subtitle |
| NPC | `char_stats/char_arousal`, `char_fatigue`, `char_pain` | Named scores and comments in a shared meter card |
| Scene | `general_stats/date`, `time`, `weather` | Shared scene information |
| Presence | `general_stats/char_around` | Present/absent status |

NPC inventory and cycle sections are not displayed because the supplied NPC format has no corresponding fields. `char_notes` is displayed as written; it is not assumed to contain a location. The user's `user_notes` is not displayed.

### Supported structure

This example documents the expected data shape; it is not a new required prompt. Existing compatible info blocks can remain unchanged.

```xml
<user_stats>
<basic_info>User Name's appearance: established appearance</basic_info>
<outfit>Current outfit, including any accessories.</outfit>
<inventory>User Name's inventory: current possessions.</inventory>
<cycle>Day: 8/28, current phase (effects); Pregnancy: No; Risk: None</cycle>
<arousal>0/100 (current comment)</arousal>
<fatigue>18/100 (current comment)</fatigue>
<pain>0/100 (current comment)</pain>
</user_stats>

<char_stats>
<char_info>Character One: established appearance ; Character Two: established appearance</char_info>
<char_outfit>Outfit = Character One: current outfit ; Character Two: current outfit</char_outfit>
<char_notes>State = Character One: current state or location ; Character Two: current state or location</char_notes>
<char_mood>Mood = Character One: current mood ; Character Two: current mood</char_mood>
<char_arousal>Arousal = Character One: 42%/100% (current comment) ; Character Two: 0%/100% (current comment)</char_arousal>
<char_fatigue>Fatigue = Character One: 18%/100% (current comment) ; Character Two: 12%/100% (current comment)</char_fatigue>
<char_pain>Pain = Character One: 0%/100% (current comment) ; Character Two: 0%/100% (current comment)</char_pain>
</char_stats>

<general_stats>
<location>Current location and sublocation</location>
<date>Thursday, 05.11.26</date>
<time>15:05</time>
<weather>Clear autumn afternoon ☀</weather>
<char_around>Characters around: Character One, Character Two</char_around>
</general_stats>
```

Cycles support `Day: X/Y, phase (effects); Pregnancy: X; Risk: X`. Pregnancies support `Week: X+Y/40, phase (effects); Pregnancy: Yes; Risk: None`. Unrecognized formats are shown as text rather than discarded or recalculated. The extension never advances the cycle or story clock itself.

`Day: N/A`, `Day: Not applicable`, and `Day: Не применимо` keep the cycle card and its supplied details without a progress bar.

Meters accept `X/100 (comment)` and `X%/100% (comment)`, with optional comments and decimal scores between 0 and 100. Hangul filler spaces are supported. A real zero remains visible with an empty track. Missing or explicitly cleared values do not produce fabricated zeroes; when no visible meter has data, the whole meter card is omitted. Unrecognized values are preserved as text without a numeric track. Each meter can be hidden independently in settings. No new prompt or model call is required.

## History and presence

- Stats are rebuilt from the currently selected assistant messages in this chat. Message edits, swipe changes, deletions, and chat switches trigger a refresh.
- A missing field retains its last known value from the remaining history. An explicitly empty field clears that value. Literal values such as `None` are preserved.
- Hover a field to see its source message number. Numbers refer to positions in the current chat, including user messages.
- Deleted or unselected swipe content is not used. User messages, system messages, and closed `think`/`thinking`/`analysis` blocks are excluded.
- Presence comes from `char_around`, not from appearance in `char_stats`. Parenthetical comments are excluded from the presence list, so remote characters mentioned there are not counted as present.
- If a presence list has never been supplied, presence is unknown. Unknown characters remain available in the **In scene** filter. Use **All characters** to see saved characters outside the scene.
- Leaving the scene does not remove a character from the roster. If all source messages for a character are removed, their roster entry and portrait remain, but removed stats do not.

## Portraits, aliases, and Character Thoughts

Open **Settings** to select a character, enter a display name, add comma-separated alternate names, or assign a portrait. The image overlay on the portrait accepts PNG, JPEG, WebP, or GIF. Uploads are stored as still WebP images with a maximum edge of 1,200 pixels. The user frame stays 2:3 and proportionally crops the displayed image from the top; the stored image is not cropped. NPC uploads must be square. There is no layout change when image proportions change.

**Use Character Thoughts avatars and names** is enabled by default. The extension reads the existing `ct_profiles_v1` and `ct_cardmap_v2` browser records:

- By default, use the avatar set already bound to the current card or group in Character Thoughts.
- Alternatively, select a specific existing set for this chat.
- Inherit that set's uploaded avatars, folder-file assignments, aliases, and display names.
- Local portrait and display-name overrides take precedence. Removing a local portrait restores the inherited one.
- Chat aliases take precedence over inherited aliases. Bare observed duplicate names may be merged; an alias cannot take over a different character's configured name or avatar assignment.
- Changes made here never modify Character Thoughts settings. Shared-set changes made in Character Thoughts are picked up when this panel is visible; closing settings refreshes inherited data without interrupting form edits.

For folder-based avatars, install Character Thoughts as the sibling extension `sillytavern-character-thoughts`. Both `<folder>/<file>` and its legacy `avatars/<folder>/<file>` layout are supported. Renamed installation directories require restoring that folder name or using uploaded/local portraits. If no usable image exists, the portrait shows the character's initial.

## Birth date and notes

Click the birth date below the name to edit it, or use the character's settings. Enter a date such as `June 20` or `20.06.2000`; a year is optional, and fictional calendars are supported as text. Each character has their own manually entered birth date in the current chat. It is not inferred from age or the story date. Age stays in the appearance description supplied by `basic_info` or `char_info`.

Write personal information directly in **Notes** and press **Save**. Each character, including the user, has their own notes in the current chat (up to 2,000 characters). Line breaks are preserved and text is never treated as HTML. Manual notes are independent of the automatically parsed NPC current state, so a new reply does not overwrite them.

Birth dates and notes are included in backups. Neither is injected into the model prompt. You can hide either section in the visibility settings.

## Storage and backups

Since **1.2.0**, Character Stats saves profiles to files on the machine running SillyTavern, through its built-in authenticated file API. No server plugin is required. In a standard installation, the files are under `data/<user-handle>/user/files/` (`default-user` for the default account):

- `wani-character-stats-chat-<id>.json`: the saved roster, selected character, filters, visible sections/meters, language, aliases, display names, birth dates, personal notes, outfit collapse choices, shared-set selection, and portrait file references. Each card/group and chat ID has its own file; matching chat names on different cards remain separate.
- `wani-character-stats-avatar-<id>.<extension>`: uploaded raster portraits. Image data is no longer embedded in browser settings. Identical uploads reuse the same verified file. Replaced images are retained on disk; the extension does not delete files automatically.

Updating the extension or clearing browser data does not remove these files. A different browser connected to the same SillyTavern account and instance can load them. For a remote installation, the files are on that server, not on the device running the browser. Raw chat exports do not include these separate profile files; use the extension's **Export** button or back up the SillyTavern user directory.

**Migration:** opening a chat automatically moves its older Character Stats data from `localStorage` or IndexedDB to the new files. In settings, **Move other chats out of browser storage** migrates remaining saved profiles without opening each chat. The extension reads back and verifies the saved JSON and newly uploaded images before removing the unchanged old copies. Failed uploads preserve browser data and can be retried. Other extensions' storage, including Character Thoughts profiles, is never cleared or migrated.

Current stats are reconstructed from chat messages, so no extra copy is injected into model context. The original info blocks in messages still occupy their normal context space. The extension does not change your context or regex settings.

**Export** creates a JSON backup of this chat's settings and portraits, including inherited portraits that can be read. Export is cancelled with a visible message if a referenced portrait cannot be read. **Import** replaces settings for the currently open chat after confirmation; it does not edit messages or import another chat's story facts. Shared aliases and display names are materialized into the backup for portability. Character Thoughts profiles themselves are not overwritten.

Character Thoughts avatars and names are still read from that extension's existing profiles. Their storage remains under Character Thoughts' control. The Character Stats backup materializes inherited or file-backed images into portable image data, so importing does not depend on the original installation's file paths. Saving failures remain visible, and the current in-memory data remains available for export.

## Parsing limits

- NPC fields use `Name: value ; Other Name: value`. Semicolons inside descriptions are preserved when the current `char_info` block identifies the character boundaries.
- Without `char_info`, a semicolon followed by a short `Label:` can be ambiguous and may be interpreted as a character boundary. Keep the existing `char_info` block for best results.
- Normal spaces, non-breaking spaces, and Hangul filler spaces (`ㅤ`) are supported. Name matching ignores case and repeated spaces.
- `char_around` should list names separated by commas, semicolons, or line breaks. Narrative descriptions of presence are not interpreted.
- This is a viewer of supplied story data. It cannot correct missing or contradictory model output.

## Development

Requires Node.js 18+ for the unit tests; the extension itself has no runtime package dependencies.

```sh
npm test
npm run check
```

The optional dependency-free browser check requires Node.js 22+ and an installed Chromium browser:

```sh
node tests/browser-smoke.mjs
```

On Windows it uses the standard Google Chrome path. Set `CHROME_PATH` for another installation. It starts a separate headless profile and local test server, uses a mocked SillyTavern context, and saves screenshots under `.test-artifacts/`. Real Roleplay Tools integration is additionally checked if its current `index.js` and `style.css` are provided as `.test-artifacts/host.js` and `.test-artifacts/host.css`. These fixtures and test output are not shipped.

## License

MIT. See [LICENSE](LICENSE).

The locally bundled interface icons are from [Lucide](https://github.com/lucide-icons/lucide), used under the [ISC license](assets/icons/LICENSE). The preview and extension use the same SVG files; no icon font or icon-library network request is required.
