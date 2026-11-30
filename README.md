# Misuri — PC Builder

Pick PC parts, check whether they fit together, and estimate gaming performance.

Live at https://misuri.imronaldmendoza.com

## Running it

- **On this computer:** double-click `start.bat`, or run `node server.js`, then open http://localhost:4747
- **On your phone (same Wi-Fi):** double-click `start-phone.bat` and type the address shown in the window into your phone.

Keep the server window open while using it.

## Publishing

The website is plain HTML, CSS and JavaScript in `public/`. `vercel.json` already points Vercel at that folder, so no build step is needed.

## Features

- 3D system unit that fills up as you choose parts, with labels pointing to each one. Drag to rotate, zoom, auto rotate or explode the parts apart; click a part or label to take it out of the case, see it turning up close, and choose, change or remove it in the side panel (`public/scene.js`, plain CSS 3D, no library)
- Compatibility checks: CPU socket, BIOS notes, RAM type and slots, cooler capacity and clearance, case fit, power supply wattage and cables, storage slots
- Performance tier and estimated FPS for esports, AA and AAA games at 1080p, 1440p and 4K
- Power estimate, sample builds, saved builds, share link, copy parts list
- Dark and light theme; English, Filipino, Japanese, Korean and Chinese

## Auto detect

**Auto detect my PC** reads the motherboard, processor, memory, graphics card and drives. It only reads part names and sizes (see `public/detect.ps1`); nothing is uploaded.

- Opened from `start.bat` on the same computer, it works in one click.
- On a hosted website, or from a phone, the page shows a command to run in Windows PowerShell (not Command Prompt) and a box to paste the result into.

The cooler, power supply and case cannot be detected.

## Prices

Each chosen part can have a price (or a price range) and a link to where it was seen. The totals appear in **Estimated cost**, in the copied list and on the PDF, with clickable sources. Prices are typed by the visitor and stay on their device; share links do not include them.

## PDF build sheet

**Download this setup (PDF)** saves the parts, specifications, compatibility notes, estimated FPS and power, with blank price lines for a store to fill in. It is created in the browser; nothing is uploaded.

## Security

`vercel.json` sets a strict Content Security Policy and other protective headers, and the local server sends the same ones. The page has no accounts, database or third-party code. Right-click is turned off, which discourages casual copying only. Visitor statistics use Vercel Web Analytics on the hosted site.

## Adding or editing parts

Edit `public/data.js`, then run `node --test`.

After changing any script or style, run `node stamp.js` before committing. It updates the version in each address so visitors get the new files at once (the tests fail if it was forgotten).

## Accuracy

CPUs and graphics cards use typical reference specifications; card length and power connectors differ between brands. Boards, coolers, memory, drives, power supplies and cases are typical classes, not specific products. FPS figures come from a simple model based on relative scores. They are estimates, not benchmarks. Prices are not included.
