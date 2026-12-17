# Slicer

A local desktop editor for image-based, resizable UI components. Import individual raster images instead of maintaining an atlas. Mark only the narrow bands that may stretch; everything else keeps its native pixel size.

## Run

Requires Node.js 22+ and npm. Windows, macOS or a Linux graphical session.

```sh
npm install
npm start
```

`npm test` runs geometry tests. `npm run check` checks JavaScript syntax.

## Workflow

1. Import an individual PNG, WebP or JPEG (up to 4096 × 4096).
2. Select **Stretch X** or **Stretch Y** and drag the smallest suitable band. Add multiple bands, or edit pixel coordinates in the inspector. A one-pixel band is allowed.
3. Preview arbitrary target width and height. Fixed regions never shrink; remaining space is distributed according to the original lengths of flexible bands.
4. Import independent decorations or copy a rectangular selection as a new layer. Choose left/center/right and top/center/bottom anchors and pixel offsets. Extracting a decoration copies it; it does not erase or reconstruct the source background. Use a clean base image for separately movable ornaments.
5. Define content padding. Save a self-contained .slicer.json project.
6. Export the selected component into a new directory. No original files are overwritten.

## Export

- Original raster as PNG and individual rectangular PNG slices.
- Versioned JSON: source size, stretch intervals (start inclusive, end exclusive), minimum dimensions, padding, slice coordinates and decoration anchors.
- CSS Grid: fixed pixel tracks and weighted flexible tracks; optional CSS border-image for a single stretch band in each axis.
- HTML demo and a Vue single-file component using the exported CSS.
- Individual decoration PNGs.

The editor does not require a web server or remote service. Electron uses a sandboxed renderer, context isolation and narrow file-dialog IPC. Native Canvas and ES modules are used instead of a UI framework to keep the initial project small. The UI is English. No game-specific code, assets or branding.

## Current limitations

This is an initial implementation, not a packaged release. Export is per component; there is no batch export, automatic background removal, repeating tiles, or undo history yet. GUI behavior and installer packaging need validation on real desktops. No license has been selected; a public repository alone does not grant an open-source license.
