# Itinerary format

Start with [example.json](../assets/example.json). All route data lives in JSON. No renderer edits are needed.

| Field | Meaning |
| --- | --- |
| `places` | Object keyed by a short unique ID using letters, digits, underscores or hyphens. Each value needs `name`, numeric `lat` and `lon` in degrees, `country` for display, and uppercase two-letter `code` for the flag. Negative means south or west. Set `city` to false for a viewpoint or trailhead that should not count as a city. |
| `legs` | Nonempty chronological array. Each leg needs `from` and `to` matching the ID keys. Each new leg must begin where the prior one ends. |
| `title` | Optional short opening title. Defaults to “My year in flights”. |
| `airMiles` | Optional numeric total covering all flights. Otherwise the estimate uses great-circle miles. Ground legs never add to flight mileage. |
| `highlight` | Optional array of up to two destination IDs. Tallies flight arrivals only. Defaults to the two most frequent repeat destinations. An empty array disables the counters. |
| `speed` | Optional multiplier from 0.55 to 1.6. Defaults to 1. Higher is faster. The song plays at its original speed. |

## Legs

The default `mode` is `flight`. Other modes are `bmw` for a quick white sedan, `car` for an orange SUV, and `hike` for a gold trail. For confirmed trains, buses, ferries or other transfers use `"mode":"transfer"` and add `"transport":"By train"` or another accurate short caption. This draws a line with no car or jet. Ask about unknown modes first. Optional `date` and `airline` strings appear in the CSV. `label` overrides the destination label for this arrival. `seconds` sets a fixed leg duration independent of speed. Keep short flights around 0.8–1 seconds, ground hops around 0.6–0.9 seconds and hikes around 1.2 seconds. Let long flights use automatic timing.

On ground legs, `via` takes intermediate [latitude, longitude] pairs. These are schematic lines, not turn-by-turn routing. Do not repeat the endpoints in `via`. For an out-and-back hike use two legs with a distinct destination, such as a summit marked `"city": false`. A short local hike may need a label or simplified waypoints to read at globe scale.

## Optional terrain

The supplied `assets/alps.json` covers the sample's Swiss Alps. To add relief to a different region, run the following with the region's approximate center. This optional operation fetches four public Mapzen elevation tiles using curl. It discloses the broad tile region to the provider. Keep precise locations and itineraries local. Skip this operation when offline or when the region should stay private.

```sh
node scripts/terrain.mjs 46.5 8.0 crop.json
node scripts/render.mjs trip.json output/terrain --terrain crop.json --share
```

One regional elevation crop is supported per video. The world map and all travel modes work without a crop. The relief exaggerates height for visibility.

## Sound and output

Audio input needs enough material after the offset to cover the duration printed by `--check`. The renderer takes a single excerpt with short fades. Add the local file and offset to the check to verify the available length. The MP4 uses AAC, and audio in the HTML replay uses the libmp3lame encoder. Use a new output prefix for each pass. Click the HTML globe to play or pause.
