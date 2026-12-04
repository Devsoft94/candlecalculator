# Candle Calculator

A small, mobile-first trading calculator built with plain HTML, Tailwind CSS and vanilla JavaScript. It runs entirely in the browser.

## Calculators

### 1. Percentages
- Enter a base price (`B`) and either a percentage (`P`) or a range (`R`).
- `R` can be entered directly or derived from a high/low pair.
- Shows the range, percentage, and up/down targets.
- If you type in `P`, the `R` field clears, and vice versa.

### 2. Candle fib position
- Uses the Fibonacci levels: `-1, -0.786, -0.618, -0.427, -0.236, 0, 0.5, 0.618, 0.786, 1, 1.236, 1.427, 1.618, 1.786, 2`.
- **Single candle:** direction is detected from close vs open, with a manual override.
- **Two candles:** uses the combined high/low of both candles and detects direction from the previous open vs the next close.
- Bullish: `0 = High`, `1 = Low`. Bearish: `0 = Low`, `1 = High`.
- Shows the full ladder, nearest level, active bracket zone, distance, and a quick summary.
- In two-candle mode, the target price is editable, so extension levels can be tested.

### 3. Fibonacci pivots
- Inputs: high, low and close.
- Pivot: `PP = (H + L + C) / 3`.
- Levels: `0.382`, `0.618`, `1.000`, `1.382`, `1.618`.
- Shows 1-5 resistance/support pairs (default 5) plus `PP`.
- Optional current price highlights the nearest level and shows distance in points, percent of price, and percent of range.

## Behaviour

- All calculated prices and percentages use two decimal places.
- Fibonacci ratio labels keep their defined precision (for example `-0.786` and `1.000`).
- No thousands separators.
- Press **Enter** to jump to the next input in the active calculator; it wraps back to the first field. **Shift + Enter** goes to the previous field.
- Click/tap any result chip, ladder value, pivot value or nearest-level value to copy it; a toast confirms the copy.
- Dark mode follows the system theme and can be toggled manually.
- Inputs are validated inline; invalid values never produce `NaN`.

## Tech stack

- HTML
- Tailwind CSS (compiled, no CDN)
- Vanilla JavaScript

## Local development

```bash
npm install
npm run build
```

Then open `index.html`, or serve the folder locally:

```bash
npx serve .
```

For Tailwind watch mode:

```bash
npm run dev
```

## Deploying to GitHub Pages

The compiled stylesheet is committed, so GitHub Pages can serve the repository directly.

1. Create a GitHub repository and push this folder:

   ```bash
   git init
   git add .
   git commit -m "Build candle calculator"
   git branch -M main
   git remote add origin https://github.com/<username>/<repository>.git
   git push -u origin main
   ```

2. In the repository, go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**.
4. Choose the `main` branch and the `/ (root)` folder, then save.

The `.nojekyll` file ensures GitHub Pages serves the static files as-is.

## Project structure

```
index.html            Markup and structure
assets/app.js         Calculator logic and UI behaviour
assets/styles.css     Compiled Tailwind output
src/input.css         Tailwind source and component styles
tailwind.config.js    Tailwind configuration
package.json          Build scripts and dev dependency
```
