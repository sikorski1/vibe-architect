# My apartment

A React and Three.js planner for the apartment in the supplied drawing. The cutaway model and measured floor plan share the same furniture positions, room finishes and metric coordinates.

## Run locally

Use Node.js 24 and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm test` for the geometry, placement and design tests, `npm run lint` for Oxlint and `npm run build` for the TypeScript check and production build. `npm run preview` serves the build locally.

For a portable copy, run `npm run standalone` after the regular build. Open `dist/Apartment.html` directly in a browser. It contains the models, textures, fonts and product thumbnails. IKEA product links require a connection. Local storage is specific to the browser and page address, so use **Download design** and **Open design** to move a layout between the website and the file.

## Plan a room

1. Choose a room from **My apartment**, or double-click its floor. Select **All rooms** to see the full apartment.
2. Open **Redesign** to add IKEA furniture. The initial layout is furnished. Use **In room** to find a piece, remove it or clear the selected room. To try a different bed, remove the existing bed first.
3. Drag an object in either view. Its outline turns red if it crosses a wall, fixed fixture, door clearance or another piece. Release an invalid placement to return it to its previous position.
4. In **Floor plan**, select furniture to see distances from each side's midpoint in centimeters. The dotted lines stop at the next footprint, fixture or room boundary along that ray. A rug can sit under furniture. Door arcs indicate swing direction and the placement checks reserve rectangular space around the openings.
5. Apply a palette to the active room or the entire apartment. **Flooring** changes wood panels, tile and panel direction. **Colors** changes wall paint, accents, upholstery and wood. A color set on an individual item overrides the room palette.
6. Changes save automatically in this browser. Use **More options → Download design** to keep a JSON copy for comparison or to move between devices. **Open design** restores a copy. **Save a photo** exports a PNG of the current view, including room measurements when enabled.

| Action | Control |
| --- | --- |
| Orbit the model | Drag empty space in 3D |
| Pan | Shift + drag, two fingers, or drag empty space in the plan |
| Zoom | Wheel, pinch or the + and − buttons |
| Position furniture | Drag on a 5 cm grid, or hold Alt for a 1 cm grid |
| Nudge | Arrow keys for 1 cm, Shift + arrows for 10 cm |
| Rotate | R for 90°, [ and ] for 15° steps |
| Remove selection | Delete or Backspace |
| Undo and redo | Ctrl or ⌘ + Z, add Shift to redo |
| Show controls | ? |

## Scale and assumptions

The origin is the inside upper-left corner of the living area. X increases toward the bedroom and Z increases down the plan. Structural coordinates are in meters. Catalog dimensions use centimeters in width × depth × height order.

| Space | Modeled dimensions |
| --- | --- |
| Balcony | Approximately 1.40 × 5.58 m. The drawing crops the far end. |
| Living room and kitchen | 5.65 m deep. The entrance wall spans 5.34 m and the hob wall extends 5.03 m to the service shaft. |
| Hallway | The passage in front of the bathroom is 1.21 m deep. |
| Bathroom | 2.41 × 2.99 m, with a service shaft in one corner |
| Bedroom | 3.10 × 4.30 m |

The drawing and room photos guide the wall offsets, glazing, radiators, doors and plumbing. The model assumes a 2.65 m ceiling. The split between the living area and hallway is a choice for assigning finishes. The approximately 55.8 m² interior area excludes the balcony, partition footprints and shaft. Kitchen units, bathroom fixtures and wall decorations are fixed. Verify actual dimensions, door movement and access on site before ordering furniture.

## Assets and implementation

- [Apartment dimensions](src/data/apartment.ts) define room sections, obstructions and openings. [Placement](src/data/placement.ts) tests rotated rectangles and circular footprints.
- [Catalog](src/data/catalog.ts) holds dimensions and links to the original IKEA Poland listings, including [KIVIK](https://www.ikea.com/pl/pl/p/kivik-sofa-3-osobowa-gunnared-bezowy-s69484806/) and [TÄRNKULLEN](https://www.ikea.com/pl/pl/p/taernkullen-tapicerowana-rama-lozka-vissle-bezowy-s09569224/). The product photos in `src/resources/catalog` come from those listings. The [3D models](src/scene/models) are custom approximations. The dimensions describe the listed item, excluding styling such as books, lamps and bedding. Plant footprints use the pot diameter. Color choices are design previews and may differ from the finishes available for purchase.
- Wood and fabric textures use Poly Haven's [Wood Floor](https://polyhaven.com/a/wood_floor), [Wooden Floor 02](https://polyhaven.com/a/wooden_floor_02), [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), [Rough Linen](https://polyhaven.com/a/rough_linen), [Hessian 380](https://polyhaven.com/a/hessian_380) and [Wool Boucle](https://polyhaven.com/a/wool_boucle) under [CC0](https://polyhaven.com/license). The herringbone texture uses the veneer grain. Tile patterns were generated for this scene. Palette thumbnails are renders of the apartment.
- [Petal Row Studio](https://petal-row-studio.openai.chatgpt.site/) informed the floating controls and finish previews. The planner uses an orbit camera and an orthographic plan.
- The production build includes local model resources, catalog thumbnails and fonts. The original apartment photos and drawing stay out of the build. No account or remote storage is required.
