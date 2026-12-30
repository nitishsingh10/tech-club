# PWIOI Tech Club — Interactive 3D Nexus

An immersive, scroll-driven 3D web experience for the **PWIOI Tech Club** built with React, TypeScript, Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), and React Bits-inspired glassmorphic UI components.

## Highlights

- **Scroll-to-Zoom 3D Flight**: Scrolling smoothly flies the camera forward along the Z-axis (`CatmullRomCurve3`) through the monumental **PWIOI Gateway** into the **Nexus Hall** and **Events Sanctuary Plaza**.
- **About & 4 Core Domains**: Interactive 3D monoliths and detail dossiers for **Web Development**, **Competitive Programming**, **AI / Machine Learning**, and **Open Source**.
- **The Coding Dojo (Left Plaza)**: Japanese cyber-dojo with Torii gate, animated sliding *shoji* doors, *irimoya* pagoda roof, swaying *chochin* lanterns, woven *tatami* interior, low *chabudai* coding terminals, and sacred calligraphy scroll. Clicking triggers a smooth entry glide straight inside the Dojo.
- **Garuda Eagle Shrine (Right Plaza)**: Tiered obsidian & gold monument topped by a sculpted 3D perched **Eagle** with articulated layered flight feathers, hooked beak, and talons. Clicking sweeps the camera into a heroic close-up with full **Garuda** hackathon details.
- **Realistic Rendering**: Studio HDRI `<Environment>` reflections, real-time planar courtyard reflections (`MeshReflectorMaterial`), `2048x2048` `PCFSoftShadowMap` shadows, ACES Filmic tone mapping, and MSAA (`multisampling={4}`) postprocessing.

## Run Locally

```bash
npm install
npm run dev
```
