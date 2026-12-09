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

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Stack

Next.js 15, TypeScript, Tailwind, three.js via React Three Fiber and drei, Zustand.
