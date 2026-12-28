# Flight Map Reel

Turn your travel history into a vertical video. A little jet hops between cities on a 3D globe. Each flight leaves a blue arc, repeat visits get a counter, and the camera pulls back to show your year in one shot.

**[Download for Codex and Claude](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/flight-map-reel.zip)**  ·  [Watch the 16-second demo](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/Flight-Map-Demo.mp4)  ·  [See the example trip](assets/example.json)

<p align="center"><img src=".github/demo.gif" width="288" alt="A white jet flies from Lisbon across Europe, a car reaches the Alps, and a gold trail marks a hike before the jet crosses the Atlantic."></p>

## Make your own with Codex or Claude

Download the [skill ZIP](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/flight-map-reel.zip) and connect your email or calendar in the app you use. Once **Flight Map Reel** is selected, say **“Let’s go.”**

| App | Setup | Start |
| --- | --- | --- |
| Codex | Give Codex the ZIP and ask it to install the skill, or unzip it into `~/.codex/skills/`. | `$flight-map-reel Let’s go!` |
| [Claude Code](https://code.claude.com/docs/en/skills) | Unzip into `~/.claude/skills/` so the file is at `~/.claude/skills/flight-map-reel/SKILL.md`. | `/flight-map-reel Let’s go!` |
| [Claude chat or Cowork](https://support.claude.com/en/articles/12512180-use-skills-in-claude) | Upload the skill ZIP under Plugins or Customize → Skills and enable it. | `Use Flight Map Reel. Let’s go!` |

**Which flights?** By default the agent looks for every flight from January 1 through today. Say “last year” or name a past year for the full January–December period. It searches available connected email and calendars, including advance bookings, layovers, return flights and changes. Coverage depends on which records it can access. A pasted itinerary or flight log works too.

**What if a leg is missing?** The agent checks the records again and asks about all unresolved gaps together before rendering. For example, “You arrived in Paris on May 2 and departed from Brussels on May 6. Did you drive, take a train, fly, or travel another way?” Confirmed ground travel adds no flight miles.

**What runs where?** The agent needs access to your travel sources. The renderer itself has no inbox access. Full MP4 export requires Node.js 22+, npm, Chrome or Chromium with WebGL 2, FFmpeg with ffprobe and libx264, and access to install the npm dependencies. A hosted chat can prepare your itinerary even if it lacks those tools. Use local Claude Code or Codex to finish the video in that case. For music, attach your own audio file and specify the start time. The demo is silent.

## Run the example from a terminal

From the unzipped folder, run these commands.

```sh
npm ci --prefix scripts --no-audit --no-fund
node scripts/render.mjs assets/example.json output/demo --terrain assets/alps.json --share
```

The `output` folder will contain the 1080 × 1920 MP4 at 60 fps, a smaller 720p MP4, a self-contained HTML replay, and a CSV of arrival times. Use `--draft` for a faster test, or `--preview` for just the HTML and CSV. The renderer protects existing outputs, so choose a new name for each run.

To customize the route, copy [example.json](assets/example.json) to `trip.json`, edit it using the [itinerary guide](references/itinerary.md), then run the following.

```sh
node scripts/render.mjs trip.json --check
node scripts/render.mjs trip.json output/my-year --share
```

Add `--audio "music.mp3" --offset 12.5` to start your local audio at 12.5 seconds. For a different Chromium installation, add `--chrome "/path/to/browser"`.

**Privacy** — Keep personal trip files outside public repositories. The HTML includes your route and any selected audio. The optional terrain helper requests public map tiles for a broad region. The demo uses fictional trip data.

[Map and design credits](references/credits.md)
