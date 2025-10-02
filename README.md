# Electron + React Offline Map (Leaflet + Shapefile)

An Electron + React (Vite) boilerplate focused on offline mapping:

- Leaflet map via `react-leaflet`
- Load local shapefiles (`.shp` or zipped shapefile `.zip`) via `shpjs`
- Offline raster tiles served from `public/tiles/{z}/{x}/{y}.png`
- Packaged with `electron-builder`

## Getting Started

1. Install dependencies

```bash
npm install
```

2. Start in development (Vite + Electron with hot reload)

```bash
npm run dev
```

3. Build distributable app

```bash
npm run build
```

## Offline tiles

- Put tiles under `public/tiles/{z}/{x}/{y}.png`
- During dev they are served at `http://localhost:5173/tiles/...`
- In production they are packaged to `resources/tiles` and referenced by Leaflet using the same `url` path (`/tiles/{z}/{x}/{y}.png`).

## Shapefile loading

- Use the "Open Shapefile" button to pick a `.shp` or `.zip` shapefile
- The file is read via Electron preload and parsed in the renderer using `shpjs`
- Features are added as a GeoJSON layer, and the map fits to layer bounds

## Notes

- This is a boilerplate. Adjust security settings, signing, and builder config for production.
- If you need GeoPackage, MBTiles, or vector tile support, we can extend this.
