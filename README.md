# Home Designer

A web app for designing a home together: drag in rooms, style them, bring in real items from Pinterest, Amazon or any photo, and walk through it in 3D.

## Milestone 1: rooms (this version)

- Drag room blocks (living, bedrooms, kitchen, bath, dining, balcony, pooja room, study, hallway) onto a plan
- Move rooms; edges snap to neighbours and to a 10 cm grid
- Resize with handles or exact width and depth fields, in feet or metres
- Doors, windows and open entries on any wall, with adjustable width, height and sill; drag them along the wall
- A door on a shared wall cuts through both rooms
- Wall and floor colours per room
- 2D plan view and 3D orbit view, with a low-walls cutaway
- Autosaves to the browser

## Milestone 2: surfaces

- Wall finishes: plain paint, stripes, damask, block print, trellis, exposed brick, wood panels, with pattern colour and scale
- Six curated paint palettes (warm neutrals, festive, Scandi, earthy, pastels, bold) plus a custom colour picker
- Floors: wood (oak, teak, sheesham, walnut, ebony, maple, whitewash, grey ash, with plank width), tiles (grid, checker, offset; size, two colours, grout), marble (Carrara, Makrana, Udaipur green and more), terrazzo, concrete, carpet
- All textures are drawn procedurally at real-world scale and shared by the 2D plan and 3D view
- Selecting a room flies the 3D camera in to it; walls between the camera and the room drop down, dollhouse style
- Room inspector split into Style and Size & doors tabs

## Milestone 3: furnish

- 46 procedurally modelled pieces in 8 categories, including an Indian set: jhoola swing, diwan, gaddi floor seating, pooja mandir, chowki and a spinning ceiling fan
- Drag from the Furniture tab onto the plan, or click to add to the selected room
- Move in 2D or 3D; beds, sofas, wardrobes and counters snap their back to the nearest wall; mirrors, art, shelves and curtains hang on walls
- Rotate with the handle (15° steps, Shift for free), the R key, or the slider; arrow keys nudge
- Per-part colours and materials (fabric, velvet, leather, wood, lacquer, metal, brass, marble, cane, ceramic)
- Furniture moves with its room; the sample 2BHK comes furnished

## Milestone 4: import your finds

- My finds tab: drop or browse photos and screenshots, paste images with Ctrl/⌘+V, or paste a Pinterest, Amazon or shop link (title, price and main picture are read from the page)
- Quick cutout removes plain backgrounds instantly in the browser; AI cutout runs BiRefNet-lite (MIT) in the browser through transformers.js for busy photos
- Place a find as a standing furniture cutout (optionally always facing the camera), a framed poster, a frameless wall decal, or a rug
- Use any find as a print on fabric parts (bedsheets, throws, cushions, sofas) or as wallpaper, with adjustable repeat size
- Images are kept in the browser's IndexedDB; link reading goes through server routes that block private network addresses

## Milestone 5: atmosphere

- Time-of-day slider (5 AM to 11:30 PM) with Morning, Noon, Golden hour and Night presets; the sun moves east to west, changes colour, and casts real shadows through windows
- Lamps, pendants and lanterns light up after dark, along with a warm ceiling light in each room; switch lights Auto, On or Off
- Walk mode: step inside at eye height with ceilings on. Drag to look, WASD or arrow keys to move, Shift to hurry, double-click the floor to stroll there; walls and furniture block you, doorways don't. Esc returns to 3D

## Milestone 6: together

- Name everyone designing (you, your partner, family) and switch who's at the screen from the faces in the header
- Love or veto any room, piece of furniture or find; notes on each, with who said what. The plan marks loved (♥, ♥♥ when everyone agrees), vetoed (red outline) and noted pieces
- Shopping list grouped by room: real prices from saved links or ballpark estimates you can overwrite, store search links, bought checkboxes, totals, what everyone agrees on, vetoed pieces kept aside, CSV export
- Share: a link that carries the whole design, votes and notes inside its #fragment (nothing is uploaded), or a project file that also carries your pictures. Opening a link asks who you are

## Realistic rendering

- Image-based lighting built on the fly from glowing panels (sky, sun disc, horizon, floor bounce, lamps after dark), so glossy surfaces reflect something believable without downloading an HDR
- Physically based materials, shared and cached per look: fabric with a woven normal map and sheen, velvet, pebbled leather with clearcoat, lacquered wood with grain relief, polished marble, ceramic and brass
- Physical floors (clearcoat on tile, marble and wood, sheen on carpet) and relief on brick and panelled walls
- Contact-hardening soft shadows (PCSS), ambient occlusion (N8AO), bloom on lamps, Khronos PBR Neutral tone mapping so paint swatches stay true, SMAA and a light vignette
- Fast, Balanced and Best quality levels in the floating scene bar

## Realistic models

- Every furniture box has rounded edges from a shared geometry cache: soft, pillowy radii on fabric, velvet and leather; a small bevel on wood, stone and metal that catches the light
- Windows have frames, glazing bars, a transom, inside sills, outside drip ledges and thin reflective glass; doors have casings on both faces, lined jambs, a panelled leaf and brass lever handles; open entries get casings
- Painted skirting boards run along every wall; the home sits on a stone plinth in a lawn

## Sculpted furniture

- Every piece is modelled, not boxed: stuffed seat and back cushions with crowned tops, plump throw pillows, a diamond-tufted headboard with buttons, a duvet that drapes over the mattress with soft folds, a throw across the foot of the bed, bolsters gathered at the ends
- Lathe-turned legs, pots, lamp bases, basins, a toilet bowl and a pedestal table; tapered mid-century legs; carved chowki and diwan legs
- Shaker doors and drawer fronts with bar pulls, an undermount sink with a gooseneck tap, a glass hob with pan supports, chain-hung jhoola, ceiling fan with a turned motor housing and shaped blades
- Real plants: monstera, bushy and spiky-leaved kinds with individual leaves and stems, merged into two draw calls each
- Long-grain wood texture generated in the browser

## IKEA catalogue and "Check any furniture"

- **IKEA catalogue** (header button): 284 real IKEA products in 583 colours across 14 departments, with names, sizes and US prices from ikea.com. You can search, sort and filter by price. **Add to room** drops the piece in the best free spot; **Will it fit?** checks it first.
- **Check any furniture** (header button): paste any link (IKEA, Amazon, Wayfair, Temu, a Pinterest pin) or upload a photo. It works out what the piece is, its size and colour, checks the door into the room, finds the best free spot and shows it on a mini plan before you place it.

## Will it fit?

Checks you'd find in RoomSketcher, Planner 5D and the IKEA planner:

- **Live clearances**: select a piece and dimension lines show the clear space to the nearest wall or piece on every side, updating while you drag. The front is judged: green for a comfortable 30″ walkway, amber when tight, red under 18″. Sofas and chairs are judged against 14–18″ to a coffee table instead
- **Tape measure** (📏 or M): drag anywhere on the plan to measure; hold Shift for a straight line, Esc to clear
- **Fit check**: flags pieces that run into each other, block a door's swing or go through a wall, with the pieces outlined in red. Chairs tucked under tables and lamps leaning over sofas don't count
- **Gets through the door?**: each piece says whether it can be carried through your narrowest door, on its side if needed

## Real products, like the IKEA planner

- **IKEA tab**: 22 real IKEA products (KIVIK, FRIHETEN, STRANDMON, POÄNG, EKENÄSET, LACK, HEMNES, BILLY, KALLAX, MALM, PAX, MICKE, MARKUS, LISABO, HEKTAR, FADO, LOHALS and more) with their real names, colours, measurements and prices, and a link to the exact product page. Each is built in 3D at its true size and colour, with dedicated models for the iconic designs (wing chair, bentwood POÄNG, cube KALLAX, flat-panel MALM, MICKE desk, HEKTAR dome lamp, FADO globe)
- Selecting a product shows its store, price, colour and measurements with a **View at IKEA** button; the shopping list says **Buy at IKEA** and uses the real price
- **Paste any product link** (IKEA, Amazon, Wayfair, Temu, Pinterest…): the planner reads the title, description and Schema.org product data, works out what it is, reads its size from the listing (`89 3/4x37 3/8"`, `84"W x 35"D`, `200 x 90 cm`, `5'3"x7'7"`), samples its colour from the photo, and **Place in 3D** builds it as a real 3D piece linked back to the product
- Prices were checked in December 2026; stores change them, so every price can be edited

## Trending pieces and real scans

- **Trending**: the pieces all over Pinterest boards and Amazon and Temu best-seller lists, modelled in 3D: a cloud bouclé sofa, a curved bouclé chair, a cane accent chair, a travertine coffee table, a fluted side table, arched and wavy mirrors, a mushroom lamp, an arc floor lamp and a rattan pendant. Bouclé gets its own looped-yarn material
- **Real scans**: 28 photo-scanned pieces from [Poly Haven](https://polyhaven.com) (CC0): sofas, armchairs, tables, shelves, plants, lamps, a brass diya lantern and more. Compressed with meshopt and WebP (9.5 MB in all), downloaded only when placed, warmed on hover, cached for a year, and fitted to whatever size you set
- Every catalogue card shows a rendered product photo; filter by **Trending** or **Real scans**
- Shopping links search Amazon, Temu, Pinterest, IKEA and Wayfair for each piece

## Fast and installable

- The first page load dropped from 310 kB to 138 kB of JavaScript: the 3D viewer, shopping list and share dialog load on demand, and the 3D view is prefetched while the browser is idle
- The 3D scene only draws when something changes (camera, edits, time of day) instead of 60 times a second, which saves battery on laptops and phones
- Resolution adapts to the device: it drops while you orbit and on slow GPUs, then sharpens again when the camera stops
- Saving to the browser is batched (every 400 ms, and when you leave the tab) instead of on every drag step
- If the graphics card resets, the view says so and recovers; if 3D fails, the 2D plan keeps working
- App icon, home-screen manifest, social share image, loading, error and not-found pages, and security headers

## Live on GitHub Pages

Every merge to main publishes a static copy (Settings > Pages > Source must be "GitHub Actions") to **https://ckgk5hz.github.io/home-designer/**. Everything works there except reading shop pages, which needs a server: pasted links are read from the link itself, and IKEA links still match the catalogue exactly.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Stack

Next.js 15, TypeScript, Tailwind, three.js via React Three Fiber and drei, Zustand.
