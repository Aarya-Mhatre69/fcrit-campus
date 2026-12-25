# FCRIT Campus

A phone app for finding your way around the campus of Fr. C. Rodrigues Institute of Technology, Vashi. A 3D map shows the places and the walking route. On campus, the camera view draws the path on the ground in front of you.

Student project. Not an official college app.

## Run it on your phone

1. Install **Expo Go** from the App Store or Play Store.
2. In the folder above this one, run `npm install`, then `npm start`.
3. Scan the QR code with your phone on the same Wi-Fi.

Away from campus, choose any start and tap **Preview walk**. **Try the camera view** shows how the camera guidance looks.

## How it works

- `App.js`: the screens, your location, and what the 3D map is told to show
- `src/Campus3D.js`: the 3D map, built from `../campus3d` with `npm run campus`
- `src/Places.js`, `src/Panels.js`, `src/Preview.js`: list and search, the panels over the map, the walk preview
- `src/sense.js`, `src/sense.web.js`: compass and tilt, on a phone and in a browser
- `src/Navigate.js`, `src/view.js`: the camera view, phone orientation, and the path on the real floor
- `src/nav.js`: GPS smoothing, routes that stay out of buildings, turn directions
- `tools/build-data.mjs`: packs the campus map from `../data`
- `tools/icons.py`: draws the app icons
- `tools/test.mjs`: checks every route, the sensor maths and simulated walks with noisy GPS

## Limits

Outdoors only. GPS is usually several metres off, and more beside tall buildings. The map has no walls or fences, and some buildings and stopping points are estimates that need checking on site. Rooms and departments are not on the map.

Map data © OpenStreetMap contributors, ODbL. Font: Roboto (SIL OFL).
