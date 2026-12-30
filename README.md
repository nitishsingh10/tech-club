# PW IOI Tech Club

This React, TypeScript and Vite site renders one connected Three.js world using WebGL 2. Visitors can explore on foot or use the menu to follow a guided route to a club section. A site menu remains available if WebGL is unavailable.

## Development

Run `npm ci` and `npm run dev`. Run `npm run build` to type-check and build the production site in `dist`. Use `npm run preview` to check the build.

## Explore

Walk straight through the torii and over the bridge. The four monuments in the Domain Court are a globe for Web Development, crossed swords for Competitive Programming, a neural network for AI / Machine Learning and branching paths for Open Source. Click or tap a monument to read about its domain. At the fork, follow blue lanterns to the Coding Dojo on the left or gold lanterns to the Garuda Shrine on the right. Approach the eagle to see it turn and spread its wings. Step back beyond the entrance to let it fold them. The central path circles the Will of Fire monument and continues to the clubhouse.

Drag to look around. The scroll wheel moves forward or backward. On a phone, tap **Enter the World**, use the thumbstick to walk, and drag elsewhere to turn. Use the gamepad button to show the current location’s club information.

| Key | Action |
| --- | --- |
| W / S or Up / Down | Walk forward / backward |
| A / D | Strafe left / right |
| Left / Right | Turn |
| Shift | Sprint |
| F | Toggle location information |
| R | Inspect a nearby monument in view |
| M | Open map |
| E | Open challenge |
| ? | Show controls |
| Escape | Close panel |

Audio is opt-in. Completed seals are saved in local storage under `pwioi:seals`. With reduced motion enabled, choosing a destination skips the camera journey and environmental animation stops. Manual walking still works.

## Scene and content

Direct links use `#gate`, `#nexus`, `#domains`, `#dojo` and `#garuda`. Club information and schedules live in `src/data/clubData.ts`. Locations and puzzles live in `src/data/world.ts`.

- `src/components/World.tsx` owns the WebGL renderer, controls and animation loop.
- `src/three/walk.ts` handles camera motion, collision queries and route planning. Register new obstacles with `Site.block` when adding scenery.
- `src/three/gate.ts`, `halls.ts`, `forest.ts`, `garden.ts` and `monuments.ts` construct the world. The shared courtyard coordinates live in `layout.ts`.
- `paths.ts` lays out the paths and lanterns. `fire.ts` constructs the Will of Fire brazier and its animated flame.
- `garuda.ts` animates the original `public/models/eagle.glb` with weighted head movement and articulated feather geometry.
- `wind.ts` shares the gust model between the trees, reeds, airborne leaves and water. River impacts from `garden.ts` feed the reflection shader.
- `src/three/lighting.ts` handles the sky, lantern lights, moonlight and a shared reflection pass for water and paving. `src/three/film.ts` applies highlight bloom and tone mapping.
- `public/scenes` contains small map thumbnails captured from the WebGL renderer.

The locally compressed materials use [Poly Haven’s CC0 assets](https://polyhaven.com/license), including [Large Floor Tiles 02](https://polyhaven.com/a/large_floor_tiles_02), [Dark Rock 02](https://polyhaven.com/a/dark_rock_02), [Mossy Rock](https://polyhaven.com/a/mossy_rock), [Japanese Cedar Bark](https://polyhaven.com/a/japanese_cedar_bark), [Wood Table 001](https://polyhaven.com/a/wood_table_001) and [Kloofendal 38d Partly Cloudy](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky).

The pine and oak branch textures are adapted from Daniel Greenheck’s [EZ Tree](https://github.com/dgreenheck/ez-tree). Its MIT license is in `public/materials/foliage-LICENSE.txt`. The lunar texture uses frame 0319 of [Moon Phase and Libration, 2025](https://svs.gsfc.nasa.gov/5415/), courtesy of NASA’s Scientific Visualization Studio.

## Registration

By default, the membership and event forms prepare a downloadable text application on the visitor’s device. The site does not store personal information or send it to a server in this mode.

To enable submission, set `VITE_REGISTRATION_URL` in `.env.local` or the deployment build environment, then rebuild. Use a public endpoint URL without any embedded secrets. The form sends a JSON POST with `application`, `name`, `email`, `domain`, and, for Garuda, `squad`. The endpoint must validate the request and return a 2xx status on success. A separate domain needs to allow requests from the site origin.
