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

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Stack

Next.js 15, TypeScript, Tailwind, three.js via React Three Fiber and drei, Zustand.
