# How to help

## Report a mistake (easiest)

Open the **Issues** tab, press **New issue** and fill in the form. A photo helps a lot.

## Fix the words or a torque value yourself

1. Open `data.js` and press the pencil icon.
2. Use your browser's find (Ctrl+F) to find the words you want to change.
3. Change only the words between the quote marks.
4. Press **Commit changes**, say what you changed and which manual page it came from, then press **Propose changes** and **Create pull request**.

The owner checks it and approves it. The page updates a few minutes later.

### Example

Before:

    tq:[['Turbo to bracket (3)','23 lb-ft']]

Only touch what's inside the quotes. Leave every quote mark, comma and bracket where it is. If you need an apostrophe, use the curly one (’). A straight one (') breaks the page.

If you see a red X on your change, a quote, comma or bracket is probably missing.

## Rules

- Every torque value or repair step needs a source: the manual and page number.
- Say which model year it applies to. 2003 to 2007 trucks differ.
- Tips from experience are welcome. Say it's from experience, not the manual.
- Don't upload manual PDFs, scans or pictures copied from them. They're copyrighted. Page numbers are fine.
- Only post photos you took.

## Change the 3D model

The shapes are in `engine.js`, using three.js. One unit is 66.7 mm. +x is the driver side, +y is up, +z is the front of the engine. Each part starts with `part('name', ...)`, and the name matches the entry in `data.js`.

To test on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000. Run `node check.js` to check for mistakes.

## Get credit

Add your name to the `CREDITS` list near the top of `data.js`.
