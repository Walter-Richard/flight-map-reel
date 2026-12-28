# Flight Map Reel

Turn your travel history into a vertical video. A little jet hops between cities on a 3D globe. Each flight leaves a blue arc, repeat visits get a counter, and the camera pulls back to show your year in one shot.

**[Download the Codex skill](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/flight-map-reel.zip)**  ·  [Watch the 16-second demo](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/Flight-Map-Demo.mp4)  ·  [See the example trip](assets/example.json)

<p align="center"><img src=".github/demo.gif" width="288" alt="A white jet flies from Lisbon across Europe, a car reaches the Alps, and a gold trail marks a hike before the jet crosses the Atlantic."></p>

## Make your own with Codex

Install the [skill ZIP](https://github.com/Walter-Richard/flight-map-reel/releases/latest/download/flight-map-reel.zip) in Codex and connect your email or calendar. Select **Flight Map Reel** and say **“Let’s go.”** Or paste this in a new chat.

> $flight-map-reel Let’s go!

Your agent searches connected email and calendars for the past 12 months of travel, checks for changes and cancellations, removes duplicates, and makes both videos. If access is missing or a connection can’t be resolved, it asks for what it needs. You can also supply a flight log or specify a different year. The command-line renderer works from your local JSON and has no inbox access.

For music, attach your own audio file and specify the start time. The example is silent. Rendering happens on the computer running Codex. You need Node.js 22+, npm, a WebGL 2 browser based on Chromium, and FFmpeg with ffprobe and libx264.

## Run the example without Codex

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
