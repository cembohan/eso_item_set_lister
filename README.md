# ESO Sets Tracker

See every Elder Scrolls Online set piece you own, across all your characters, bank and housing storage.

**Live site: https://eso-sets-i-own.netlify.app/**

## How to use

1. Install the Inventory Insight (IIfA) addon and log in to your characters so it can record their items.
2. Open the site, then enter your `@AccountName` and pick your megaserver.
3. Upload `Documents/ElderScrollsOnline/live/SavedVariables/IIfA.lua`.

You can filter by character or quality, hide items by keyword, and export the results as an image. Only Epic and higher quality pieces are listed.

Everything runs in your browser. Your file is never uploaded anywhere.

## Run locally

There is no build step. Serve the folder with any static server, for example:

```
python -m http.server
```

Then open http://localhost:8000.

The "Try with sample data" button loads an `IIfA.lua` placed next to `index.html`. That file is not in this repo, so add your own and update `SAMPLE` in `index.html` to match its account and server.
