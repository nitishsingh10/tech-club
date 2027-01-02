# PW IOI Tech Club

Explore the club through a walkable 3D sanctuary. Cross the bridge to discover four technical domains, follow lantern-lit paths to events, or use the map to go straight to a destination.

![The Domain Court at night, with four illuminated monuments and the Will of Fire in front of the clubhouse](docs/domain-court.jpg)

## Run locally

Use **Node.js 22 or newer** and npm. The 3D world uses WebGL 2. Visitors can still browse club information through the menus if WebGL is unavailable.

```sh
git clone https://github.com/nitishsingh10/tech-club.git
cd tech-club
npm ci
npm run dev
```

Open the URL Vite prints in the terminal, usually [localhost:5173](http://localhost:5173/). No environment variables are needed to explore the site.

## Explore the sanctuary

Choose an [exploration mode](docs/exploration-modes.jpg) at the gate. Use **Guided tour** to scroll through the 12 checkpoints or **Wander** to explore with WASD and the mouse wheel. The switch at the bottom lets you change modes along the way. At the gate you can also scroll to start the tour or press **W** to walk.

Open the [illustrated map](docs/world-map.jpg) with **M** to see your position or visit a landmark. In Wander you can leave the paving west of Domain Court to explore the [forest](docs/forest.jpg).

The last tour stop invites you to wander. In **Wander**, find [Akari in the ivory mask](docs/lounge-guide.jpg) in the Team Lounge and press **R** or tap the prompt. After the first three chapters, return to Ren in the midnight mask. The guards offer written hints for your current objective.

Open the [quest journal](docs/quest-journal.jpg) with **Q** or from the map. Each chapter unlocks the next. Expand a completed chapter to switch its reward on or off. Guided tour hides the quests, guards and rewards.

- **Chapters 1–3** follow the bell’s echo through Domain Court and bring two inscriptions to the lantern lock.
- **Chapters 4–6** take you behind the falls, onto three rooftops and through a timed ember run. Use **Space** to jump across rocks. On the rooftop mission, face a brass crescent and press **R** to release its rope. Press **R** again to climb. Return to the anchor to descend. Finish the ember run to open the moon mirror in the Team Lounge and visit the [Moon Observatory](docs/moon-observatory.jpg).

This browser saves your progress and equipment under `pwioi:night-watch-v1`. Older saves keep completed missions and resume at the first missing step.

| Destination | URL fragment | What to try |
| --- | --- | --- |
| Sanctuary Gate | `#gate` | Walk through the torii and follow the lanterns toward the bridge. |
| The Nexus | `#nexus` | Look toward the [waterfall](docs/bridge-waterfall.jpg) on the right side of the bridge. |
| Domain Court | `#domains` | Select a monument to explore Web Development, Competitive Programming, AI / Machine Learning, or Open Source. |
| Coding Dojo | `#dojo` | Follow the blue lanterns to the Sword of Coding Samurai and four interactive coding stations. |
| Garuda Hall | `#garuda` | Visit Core Builders on the left for team projects or Voyagers on the right for guidance and workshops. |
| Clubhouse | `#clubhouse` | Explore the Team Lounge, Project Lab, and Achievements gallery. |

The central path circles the [Will of Fire](docs/will-of-fire.jpg) and leads to the [clubhouse](docs/clubhouse-exterior.jpg). Walk between the [red pillars](docs/clubhouse-entrance.jpg) to reach the Team Lounge. To share a destination, append its fragment to the site URL, for example [localhost:5173/#domains](http://localhost:5173/#domains).

From the clubhouse entrance, walk up the staircase on your right to the Project Lab. At the landing, cross the back of the room and turn onto the opposite staircase for Achievements. Walk down either flight to retrace your steps. Choosing a map destination from upstairs also follows the stairs.

### Controls

| Input | Action |
| --- | --- |
| **W / S** or **↑ / ↓** | Walk forward or backward |
| **A / D** | Strafe left or right |
| **Shift** while moving | Sprint |
| **Space** | Jump in Wander. You can also tap Jump while using the thumbstick. |
| **Q** | Open the quest journal after accepting missions |
| Drag or **← / →** | Look around or turn |
| **Guided tour** · Scroll, **Page Down / Page Up**, or the footer arrows | Go to the next or previous checkpoint. |
| **Wander** · Scroll down / up | Walk forward or back in the direction you’re facing. Drag to look around. |
| **F** | Toggle location information or open the guide for your current clubhouse floor |
| **R** | Talk to a guide, climb or descend a rope, inspect a hidden object, use a Garuda Hall exhibit, sit at a nearby computer, inspect a domain monument, or switch demos while facing the Project Lab projector |
| **M** | Open the map |
| **?** or **Esc** | Show controls or close an open panel. Esc also leaves the computer |

The 12 guided stops cover six map locations. The camera turns toward the next landmark, follows the bends in the paved paths and circles the Will of Fire on the way to the clubhouse. In Domain Court, each [monument view](docs/domain-checkpoint.jpg) shows the domain’s tools, sessions, and member work. Select **Join the Club** to open the form with that domain selected.

**On touchscreens**, choose **Guided tour** and tap the footer arrows to browse stops. Choose **Wander** to move with the thumbstick and drag elsewhere to look around. Tap a monument for details or the info button for location information.

Sound is off by default. Select **Sound off** to enable the forest, waterfall and footsteps. The falls get louder as you approach the river and shift left or right as you turn. In **Wander**, your pace and the surface underfoot change the footsteps. Try crossing the wooden bridge from the stone path, or walking from the clubhouse floor onto a rug.

The system’s **Reduce Motion** setting pauses environmental and orrery animations and skips guided camera journeys. Manual walking remains available.

### Garuda Hall

![Core Builders and Voyagers desks in Garuda Hall](docs/garuda-hall.jpg)

Choose **Programs → Garuda Hall**, then **Wander**. The [brass orrery](docs/orrery.jpg) between the desks shows all eight planets, Saturn’s rings and Earth’s Moon. The sizes, distances and orbital speeds are stylized to fit the display. Walk up to either desk and press **R** or tap its sign. Both desks are also available directly from the hall overview.

**Core Builders** brings project teams together. Choose a system design challenge, post a team request and reply to coordinate roles, milestones or competition plans. Select **Garuda Hackathon** for the event details and squad registration.

**Voyagers** accepts requests for mentor guidance, a guided walkthrough or a hands-on workshop. Select any of the four domains, describe the topic, and enter your name and email. A successful request is saved for the organizers. Scheduling and follow-up are manual.

#### Server setup

Development, preview and Node hosting share the same storage. Set `GARUDA_DATA_DIR` to a private persistent directory outside the web root. The default is `~/.pwioi-garuda`. Include `src/builders/board.ts` and `src/data/clubData.ts` with the server files when deploying. Use a single server process.

- The team board uses `/api/garuda` and `board.json`. Anyone with access to the server can read posts and use a nickname to reply. Posts can be removed from the original browser. Use **Refresh** to see new replies. The board supports up to 1,000 entries including replies.
- Voyagers sends requests to `POST /api/voyagers`. Organizers can read `voyagers.jsonl` on the server, with one JSON record per line. The site has no read endpoint for these requests. Limit file access to the organizers.
- On static-only hosting the team board is local to the browser and the learning form offers a downloaded request for manual sharing. The deployment needs the included server to receive requests.

### Coding Dojo

Walk down the center aisle, face a computer and press **R**, tap its screen or choose **Sit at computer**. Choose a JavaScript challenge, complete `solve` and select **Run tests** (Ctrl or Cmd + Enter). Compare the actual and expected values for each case. **Submit** awards points once per solved challenge. Use **Stand up** or **Esc** to resume walking.

Drafts and player keys stay in browser storage. Select the player name to switch handles. The first accepted submission claims that handle on this server. Clearing browser storage loses access to claimed handles.

- **Run tests** executes the visible cases locally in an isolated QuickJS worker with time and memory limits.
- **Shared leaderboard** runs with `npm start`, `npm run dev` and `npm run preview`. Submit sends code to `/api/dojo` for extra checks. A single server process stores handles, player keys and solved challenge IDs in `~/.pwioi-dojo/scores.json`. Set `DOJO_DATA_DIR` to change the private data directory. The server only publishes handles and solved challenge IDs.
- **Static deployment** of `dist/` alone uses the visible cases and a browser-only leaderboard. Player handles are for casual practice and are separate from club membership.

## Configure registration

By default, membership and event forms download `PW-IOI-application.txt` to the visitor’s device. **The club receives no submission in this mode.**

To accept online applications, provide a registration endpoint in `.env.local` or the deployment build environment. Replace the example URL with your own.

```dotenv
VITE_REGISTRATION_URL=https://example.org/api/applications
```

Restart the dev server or rebuild for production. The endpoint URL is visible in the browser, so keep credentials out of it.

The form sends a JSON `POST` containing `application`, `name`, `email`, and `domain`. Garuda registration also includes `squad`. The endpoint should validate the fields and return a 2xx response on success. For a separate origin, allow the site’s origin and JSON requests through CORS. The client times out after 15 seconds.

## Build and deploy

```sh
npm run build
npm run preview
```

The build runs the TypeScript check and bundles the site into `dist/`. Preview it locally at the URL printed by Vite. For static hosting, publish the contents of `dist/` at the site root. The app loads assets from root-relative paths such as `/garuda.svg` and `/materials/`.

For a shared leaderboard, use Node 22.6+ and run `npm start` from the project root after building. This serves the site and [score API](server/dojo.ts) together on `127.0.0.1:3000`. Keep the `server/` and `src/dojo/` directories with the build for the [judge](server/judge.mjs). Set `HOST` and `PORT` as needed and use a persistent private volume outside the web root for `DOJO_DATA_DIR`.

Before publishing, check that you can open a destination by URL, walk across the bridge, inspect a monument, and reach both event buildings. Check the touch controls on a narrow screen and confirm the forms use the intended registration mode.

## Where to make changes

React handles the site interface. Three.js renders the connected world. The project uses TypeScript and Vite.

| Area | Files |
| --- | --- |
| Club details, domains, and event schedules | [clubData.ts](src/data/clubData.ts) |
| Destinations, challenges, and hints | [world.ts](src/data/world.ts) |
| Navigation, dialogs, forms, and styling | [App.tsx](src/App.tsx), [PanelContent.tsx](src/components/PanelContent.tsx), [index.css](src/index.css) |
| Renderer, input, and animation loop | [World.tsx](src/components/World.tsx) |
| Building positions, walking, and collision detection | [layout.ts](src/three/layout.ts), [walk.ts](src/three/walk.ts), [tour.ts](src/three/tour.ts), [build.ts](src/three/build.ts) |
| Coding Dojo stations, challenges and editor | [dojo.ts](src/three/dojo.ts), [challenges.ts](src/dojo/challenges.ts), [DojoSession.tsx](src/dojo/DojoSession.tsx) |
| Clubhouse exterior, floors, rooms, and exhibits | [floors.ts](src/three/floors.ts), [clubhouse.ts](src/three/clubhouse.ts), [clubhouseExterior.ts](src/three/clubhouseExterior.ts), [interiors.ts](src/three/interiors.ts), [projector.ts](src/three/projector.ts) |
| Gate, bridge, paths, and buildings | [gate.ts](src/three/gate.ts), [paths.ts](src/three/paths.ts), [halls.ts](src/three/halls.ts) |
| Domain monuments and Will of Fire | [monuments.ts](src/three/monuments.ts), [fire.ts](src/three/fire.ts), [flame.ts](src/three/flame.ts) |
| Garuda Hall, Core Builders and Voyagers | [garudaHall.ts](src/three/garudaHall.ts), [orrery.ts](src/three/orrery.ts), [CoreBuilders.tsx](src/components/CoreBuilders.tsx), [Voyagers.tsx](src/components/Voyagers.tsx), [team board and requests](server/garuda.ts), [Garuda crest](public/garuda.svg) |
| Climbing routes and hidden cave | [traversal.ts](src/three/traversal.ts), [grotto.ts](src/three/grotto.ts) |
| Lounge guides and rewards | [Conversation.tsx](src/components/Conversation.tsx), [guides.ts](src/data/guides.ts), [guardians.ts](src/three/guardians.ts), [helmets and masks](src/three/helmet.ts), [observatory.ts](src/three/observatory.ts) |
| Quest journal, map, and hidden items | [Atlas.tsx](src/components/Atlas.tsx), [mysteries.ts](src/data/mysteries.ts), [relics.ts](src/three/relics.ts) |
| Floorboards, woven textiles, ground cover, and dust | [finishes.ts](src/three/finishes.ts) |
| Positional waterfall, forest ambience and surface footsteps | [worldAudio.ts](src/three/worldAudio.ts), [sounds](public/sounds) |
| Trees, forest floor, falling leaves, wind, and water impacts | [forestFloor.ts](src/three/forestFloor.ts), [forest.ts](src/three/forest.ts), [garden.ts](src/three/garden.ts), [waterfall.ts](src/three/waterfall.ts), [riverbank.ts](src/three/riverbank.ts), [wind.ts](src/three/wind.ts) |
| Lighting, reflections, bloom, and tone mapping | [lighting.ts](src/three/lighting.ts), [film.ts](src/three/film.ts) |

Register uneven outdoor rocks with `site.rocks.add(geometry)` after positioning the mesh. When adding an obstacle, register its footprint with `Site.block(x, z, width, depth)` so manual walking and guided routes respect it. Use `Room.block` inside the clubhouse to limit collisions to the current floor. If a destination changes visually, refresh its [map thumbnail](public/scenes/) from the WebGL scene.

## Assets and credits

- The previous eagle, feather rig, animation and shrine are preserved in the [Garuda shrine archive](archive/garuda-shrine/README.md) outside the production build.
- [Poly Haven](https://polyhaven.com/license) provides the CC0 materials and sky. The site uses [Large Floor Tiles 02](https://polyhaven.com/a/large_floor_tiles_02), [Dark Rock 02](https://polyhaven.com/a/dark_rock_02), [Mossy Rock](https://polyhaven.com/a/mossy_rock), [Japanese Cedar Bark](https://polyhaven.com/a/japanese_cedar_bark), [Wood Table 001](https://polyhaven.com/a/wood_table_001), and [Kloofendal 38d Partly Cloudy](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky).
- The pine and oak textures are adapted from Daniel Greenheck’s [EZ Tree](https://github.com/dgreenheck/ez-tree) under its [MIT license](public/materials/foliage-LICENSE.txt).
- The Moon texture uses frame 0319 of [Moon Phase and Libration, 2025](https://svs.gsfc.nasa.gov/5415/), courtesy of NASA’s Scientific Visualization Studio.
