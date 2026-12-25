# Contributing

You do not need to write code to help. If you study or work at FCRIT, five minutes on campus is worth more than a new feature.

## Help from campus

- **Take a photo.** The gate, the canteen, the church front, and the sides and back of the main building are guesses. Open a [photo or correction issue](../../issues/new?template=campus.yml) and attach yours. Please avoid faces and number plates.
- **Check a stopping point.** Walk to a place with the app and tell us where it stopped and where the door really is.
- **Report how your phone did.** Model, browser or Expo Go, and whether the path lined up.

## Help with code

You need Git and Node 22 or newer. Press **Fork** at the top of the GitHub page, then use your copy's address here:

```
git clone <your fork's address>
cd fcrit-campus
git switch -c my-change
npm install
npm run web
```

`npm install` also sets up the app and builds the 3D campus. For a real phone, use `npm start` and scan the code with Expo Go.

| To change | Edit | Then run |
|---|---|---|
| A place, or where a walk ends | `data/places.json` | `npm run map`, `npm run campus`, `npm test` |
| A new place | also its line in `WHERE` (`ar-app/src/Places.js`) and its id in `RANK` (`campus3d/core.js`), or it gets no label | the same three |
| A building | `campus3d/architecture.js` | `npm run campus` |
| Trees, roads, lake | `campus3d/nature*.js` | `npm run campus` |
| People, animals | `campus3d/life*.js` | `npm run campus` |
| Screens | `ar-app/App.js`, `ar-app/src/` | nothing, it reloads |
| Routes and turns | `ar-app/src/nav.js` | `npm test` |

To take pictures of the campus without opening a browser (needs Chrome; set `CHROME` if it is not found):

```
node campus3d/shot.mjs shots overview,main,canteen --labels
```

## Pull requests

1. Pick an issue and say you are taking it, or open one first for anything large.
2. Save and send your change, then press **Compare & pull request** on GitHub:

   ```
   git add .
   git commit -m "Say what changed"
   git push -u origin my-change
   ```

3. Keep each pull request to one change.
4. Run `npm test`. It walks every route and fails if one crosses a building.
5. For anything visible, attach a before and after picture.

## Keep in mind

- **Budget phones first.** The whole campus stays under 160 draw calls and 650,000 triangles.
- **Say what is a guess.** If you did not see it on site, write that in the pull request.
- **Privacy.** Hostels stay unlabelled. No names, faces or timetables of real people.
- **No college emblem.** This is a student project until the college says otherwise.
