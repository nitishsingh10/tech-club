# Original Garuda shrine

![Original interactive shrine](preview.jpg)

The original GLB is saved intact in [eagle.glb](eagle.glb). The three adjacent TypeScript files document its custom feather and animation rig. The source archive also contains the hall, its materials, controls, UI, crest and thumbnail as they were before the workshop redesign.

To try the old version, work in a separate copy of the site. From the root of that copy run

```sh
tar -xzf archive/garuda-shrine/shrine-source.tar.gz
mkdir -p public/models
cp archive/garuda-shrine/eagle.glb public/models/eagle.glb
npm run dev
```

Open `/#garuda`, walk up to the eagle and press R.
