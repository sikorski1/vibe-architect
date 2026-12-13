# My apartment

A React and Three.js planner for the apartment in the supplied drawing. The cutaway model and measured floor plan share the same furniture positions, room finishes and metric coordinates.

## Run locally

Use Node.js 24 and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm test` for the geometry, placement and design tests, `npm run lint` for Oxlint and `npm run build` for the TypeScript check and production build. `npm run preview` serves the build locally.

For a portable copy, run `npm run standalone` after the regular build. Open `dist/Apartment.html` directly in a browser. It contains the models, textures, fonts and product thumbnails. Supplier links require a connection. Prices, product photos and planning tools work offline. Local storage is specific to the browser and page address, so use **Download design** and **Open design** to move a layout between the website and the file.

## Plan a room

1. Open **More options** (⋯) and choose **Start empty** or **Start furnished**. The first visit shows the furnished example. Empty removes all furniture, kitchen units, bathroom fixtures, curtains and decorations. Both choices can be undone.
2. Select a room from **My apartment** or double-click its floor. Use **Redesign → In room** to find furniture, switch fixtures on or off, or empty a room. Restoring a fixture requires a clear footprint.
3. Search **Furniture** by product, brand or category. Choose **Custom** to enter a name, brand, outside measurements, shape, price and optional product link. Duplicate a piece to reuse its details. Adjust a custom item through **Position & price → Edit size**.
4. Drag furniture in either view. Magnetic guides align edges and centers within 6 cm of the drag position. Red marks an invalid placement. Releasing it restores the last valid position. Rugs can sit under furniture.
5. Select a piece and use **Position & price** (sliders) to set an exact gap in centimeters on each axis. Directions follow the small plan inside the dialog. The gap uses the closest part of the footprint to a structural wall or partition in that direction, including rotated corners. An open passage can extend this distance into the adjacent room.
6. In **Floor plan**, dotted guides use a different measurement. Each ray runs from the midpoint of a side to the next item, fixture or boundary. Door arcs indicate swing direction. Placement reserves space around the openings.
7. **Replace furniture** (two arrows) keeps the center and angle of a selected item. An incompatible replacement leaves the original in place. A new model uses its own price and finish.
8. Apply a palette to a room or the entire apartment. In **Colors**, choose a room and then a wall on the diagram or in **Paint surface**. Choose **Use room color** to remove an override. Painting all walls or selecting a palette replaces individual wall colors in the selected rooms. An individual furniture color overrides its room palette.
9. Use **Lighting** (sun) to preview morning, afternoon or evening. Set the direction the balcony faces, which defaults to west and is remembered locally. The previews simulate a few sun angles, window shadows and evening lamps. They do not model an exact date, latitude, obstructions outside the windows or measured illuminance.

## Layouts and costs

- Edits automatically save to the current draft. Open **Saved layouts** (folder) or **More options → Save & compare layouts** to save named copies. Compare two entries using the two selectors. Each includes its plan, wall colors, floors, item counts and cost. Opening a copy replaces the draft and keeps the snapshot intact. Undo restores the previous draft during the same session.
- Use **Download design** and **Open design** to move an individual layout between browsers or devices. The JSON includes custom furniture, paint, fixture selections, prices and flooring settings. Older saves without a fixture list open furnished with the original fixtures. **Save a photo** exports a PNG of the current view, including measurements when enabled.
- **Shopping list** (bag) combines catalog furniture, custom pieces, enabled fixtures and whole packs of flooring. Supplier links open the exact listing where available. Unit prices apply to matching pieces in that row. Edit one item's price separately via its inspector. Enter 0 for an owned item. Missing prices stay separate from the subtotal. Prices are a Polish retail snapshot from 13 December 2026. Confirm current offers, variants and delivery costs before purchase. **Export CSV** saves the full list with decimal commas and semicolon separators for Polish spreadsheets.
- In **Flooring**, select wood or tiles and a direction. The calculator below shows floor area, cutting waste, pieces required, whole packs, purchased coverage and extra area. Pack inputs apply to the material throughout this layout. A room estimate considers only that room. The shopping list combines all rooms sharing a material before rounding up. Areas include the floor under fixtures and furniture. The balcony is included in whole-apartment orders.
- The [Weninger Dąb Lazaro listing](https://www.castorama.pl/panele-podlogowe-winylowe-weninger-spc-dab-lazaro-jodelka-1-48-m2/5902188793659_CAPL.prd) supplies the 610 × 122 mm board size, 1.48 m² pack coverage and 20 pieces per pack. The calculator uses the declared coverage. Other pack sizes are editable estimates. Default waste is 12% for herringbone and 10% for other materials. This is an area estimate, without a board-by-board cutting plan.

| Action | Control |
| --- | --- |
| Orbit the model | Drag empty space in 3D |
| Pan | Shift + drag, two fingers, or drag empty space in the plan |
| Zoom | Wheel, pinch or the + and − buttons |
| Position furniture | Drag on a 5 cm grid with snapping, or hold Alt or turn off the magnet for a 1 cm grid |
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

The drawing and room photos guide the wall offsets, glazing, radiators, doors and plumbing. The model assumes a 2.65 m ceiling. The split between the living area and hallway is a choice for assigning finishes. The approximately 55.8 m² interior area excludes the balcony, partition footprints and shaft. Kitchen units, bathroom fixtures and wall decorations can be removed and restored at their original locations. The shaft, radiators, walls, windows and door openings are structural constraints. Verify actual dimensions, door movement and access on site before ordering furniture.

## Assets and implementation

- [Apartment dimensions](src/data/apartment.ts) define room sections, obstructions and openings. [Placement](src/data/placement.ts) tests rotated rectangles and circular footprints.
- [Budget calculations](src/data/budget.ts) group pieces and floor orders, total prices in grosze, and export the list. [Design loading](src/data/design.ts) validates imported data and restores earlier file formats.
- [Catalog](src/data/catalog.ts) holds prices, dimensions and links to listings such as [PUSZMAN KOMMA](https://puszman.com/products/sofa-z-funkcja-spania-komma-tilia-01), [IKEA BESTÅ with doors](https://www.ikea.com/pl/pl/p/besta-lawa-tv-z-drzwiami-czarnybraz-bjoerkoeviken-brazowy-bejcowana-okleina-debowa-s69422187/), [KIVIK](https://www.ikea.com/pl/pl/p/kivik-sofa-3-osobowa-gunnared-bezowy-s69484806/) and [TÄRNKULLEN](https://www.ikea.com/pl/pl/p/taernkullen-tapicerowana-rama-lozka-vissle-bezowy-s09569224/). The product photos in `src/resources/catalog` come from those listings. The [3D models](src/scene/models) are custom approximations. The dimensions describe the listed item, excluding styling such as books, lamps and bedding. Plant footprints use the pot diameter. Color choices are design previews and may differ from the finishes available for purchase.
- Wood and fabric textures use Poly Haven's [Wood Floor](https://polyhaven.com/a/wood_floor), [Wooden Floor 02](https://polyhaven.com/a/wooden_floor_02), [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), [Rough Linen](https://polyhaven.com/a/rough_linen), [Hessian 380](https://polyhaven.com/a/hessian_380) and [Wool Boucle](https://polyhaven.com/a/wool_boucle) under [CC0](https://polyhaven.com/license). Both herringbone textures use the veneer grain. Tile patterns were generated for this scene. Palette thumbnails are renders of the apartment.
- [Petal Row Studio](https://petal-row-studio.openai.chatgpt.site/) informed the floating controls and finish previews. The planner uses an orbit camera and an orthographic plan.
- The production build includes local model resources, catalog thumbnails and fonts. The original apartment photos and drawing stay out of the build. No account or remote storage is required.
