# QR Designer

A QR code generator with visual customization — pick module shapes, finder styles, colors, and gradients.
Everything runs client-side; export as SVG or PNG.

## Features

- 4 module shapes: square, rounded, dot, diamond
- 6 finder styles: square, rounded, circle, squircle, cut-corner, diamond
- 4 gradient types: none, linear, radial, custom
- SVG and PNG export
- All rendering client-side (no server round-trip)

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 3
- [`qrcode`](https://www.npmjs.com/package/qrcode) for QR matrix computation

## Getting Started

```bash
npm install
npm run dev
```

Then open [http://localhost:3005](http://localhost:3005).

## License

MIT — see [LICENSE](./LICENSE).
