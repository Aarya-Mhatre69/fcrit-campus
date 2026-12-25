<div align="center">

<a href="https://fcrit-campus.vercel.app"><img src="docs/flythrough.webp" width="100%" alt="The camera rises from the campus road over the main building, then follows a blue walking route to the ITI building"></a>

# FCRIT Campus

**The whole FCRIT Vashi campus in 3D, in your browser. Pick a place, see the way, walk it.**

[**Open the live map →**](https://fcrit-campus.vercel.app)

[![Check](../../actions/workflows/check.yml/badge.svg)](../../actions/workflows/check.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-A73121)](LICENSE)
[![Map data: ODbL](https://img.shields.io/badge/map_data-ODbL-1F2937)](data/README.md)
[![Good first issues](https://img.shields.io/badge/good_first_issues-open-1A6FE0)](../../issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

Student project. Not an official college app, and not endorsed by the college.

</div>

## Find your way

<img src="docs/phone.jpg" width="100%" alt="Four phone screens: the campus map, a route to the ITI building, the walk preview, and the camera view with a blue path on the road">

1. **Search** for a place or tap it on the map.
2. **Preview** the walk from above, turn by turn.
3. **On campus, hold up your phone.** The path is drawn on the ground in front of you, with a voice for each turn.

Not on campus? Any walk can be previewed from anywhere.

<sub>Real screens from the app. In the last one, the 3D campus stands in for the phone camera.</sub>

## Every tree is drawn by code

There are no 3D model files and no texture images here. Buildings, trees, people, dogs and auto-rickshaws are all generated when the page opens, from about 780 KB of JavaScript.

| In the scene | |
|---|---|
| Buildings | 54 on the campus map, on their real outlines |
| Trees | about 1,200, roughly where the satellite view shows cover |
| People | 54, walking, chatting or eating in the canteen |
| Drawing cost | under 50 draw calls, so it can run on a phone |
| Routes tested on every change | 132, and none may cross a building |

## What is real and what is a guess

| Real | Still a guess |
|---|---|
| Building outlines, roads and lake, from OpenStreetMap | The gate, canteen and church front |
| The main building's front, matched to a photo | Its sides and back, and the entrance porch |
| Where trees, lawns and open ground are | Most building heights, and exact stopping points |
| | The names Great Lawn, Shortcut Alley and Lakeside |

Rooms and departments are missing, and the map knows no walls or fences. The camera view still needs testing on real phones. **If you are on campus, you can fix this:** [send a photo or a correction](../../issues/new?template=campus.yml), no code needed.

## Run it

Needs Node 22 or newer.

```
npm install
npm run web
```

For the phone app, run `npm start` and scan the code with [Expo Go](https://expo.dev/go).

## How it fits together

```
data/        the map: OpenStreetMap shapes and the list of places
campus3d/    the 3D campus, three.js, packed into one page
ar-app/      the app, React Native and Expo, for web, Android and iPhone
```

The camera view turns the phone's compass and tilt into a view of the floor, then draws the route on it in true metres. GPS is smoothed and pulled onto the route, because outdoors it is usually several metres off.

## Contribute

Students, staff and first-time contributors are welcome. Start with a [good first issue](../../issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and read [CONTRIBUTING.md](CONTRIBUTING.md). Your location and camera are used only on your phone; the app does not save or send them.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. Tree and ground cover, and one missing building, were worked out from Esri World Imagery (Esri, Maxar, Earthstar Geographics and the GIS User Community); no imagery is included. Built with [three.js](https://threejs.org) and [Expo](https://expo.dev). Font: Roboto. Code under the [MIT License](LICENSE).
