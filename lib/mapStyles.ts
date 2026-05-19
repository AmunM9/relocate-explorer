export const LIGHT_MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

// Lighter dark map style — Cosmos-aligned, slightly lighter than pure black
export async function getDarkMapStyle(): Promise<any> {
  try {
    const res = await fetch(LIGHT_MAP_STYLE);
    const style = await res.json();

    const dark = JSON.parse(JSON.stringify(style));

    if (dark.layers && Array.isArray(dark.layers)) {
      for (const layer of dark.layers) {
        if (layer.id === 'background' && layer.paint) {
          layer.paint['background-color'] = '#212130';
        }
        if (layer.type === 'fill') {
          if (!layer.paint) layer.paint = {};
          const src = layer['source-layer'] || '';
          if (src === 'water' || layer.id?.includes('water')) {
            layer.paint['fill-color'] = '#080e1c';
            layer.paint['fill-opacity'] = 1;
          } else {
            layer.paint['fill-color'] = '#212130';
            layer.paint['fill-opacity'] = 1;
            delete layer.paint['fill-pattern'];
          }
        }
        if (layer.type === 'line' && layer.paint) {
          if (layer.id?.includes('boundary')) {
            layer.paint['line-color'] = 'rgba(90,90,130,0.35)';
          } else if (layer.paint['line-color']) {
            layer.paint['line-color'] = 'rgba(60,60,90,0.25)';
          }
        }
        if (layer.type === 'symbol' && layer.paint) {
          if (layer.paint['text-color']) {
            layer.paint['text-color'] = 'rgba(255,255,255,0.5)'; // more readable
          }
          if (layer.paint['text-halo-color']) {
            layer.paint['text-halo-color'] = 'rgba(14,14,28,0.9)';
          }
        }
      }
    }

    dark.projection = { type: 'globe' };

    // Keep atmosphere-blend at 1.0 from zoom 0–5 (matching the official MapLibre
    // atmosphere example). This fully covers back-hemisphere tile artifacts that
    // project outside the globe sphere at low zoom levels. Fades to 0 by zoom 7.
    dark.sky = {
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
    };

    return dark;
  } catch (e) {
    console.warn('Failed to create dark map style, using fallback', e);
    return LIGHT_MAP_STYLE;
  }
}

// Cosmos-aligned light map style — warm off-white editorial tones
export async function getLightMapStyle(): Promise<any> {
  try {
    const res = await fetch(LIGHT_MAP_STYLE);
    const style = await res.json();

    const light = JSON.parse(JSON.stringify(style));

    if (light.layers && Array.isArray(light.layers)) {
      for (const layer of light.layers) {
        if (layer.id === 'background' && layer.paint) {
          layer.paint['background-color'] = '#EDE8DF';
        }
        if (layer.type === 'fill' && layer.paint) {
          const src = layer['source-layer'] || '';
          if (src === 'water' || layer.id?.includes('water')) {
            layer.paint['fill-color'] = '#D4CFC8';
          } else if (src === 'landcover' || layer.id?.includes('landcover')) {
            layer.paint['fill-color'] = '#E4DFD6';
          } else if (layer.id?.includes('building')) {
            layer.paint['fill-color'] = '#D8D2C8';
          }
        }
        if (layer.type === 'symbol' && layer.paint) {
          if (layer.paint['text-color']) {
            layer.paint['text-color'] = 'rgba(30,25,20,0.65)';
          }
          if (layer.paint['text-halo-color']) {
            layer.paint['text-halo-color'] = 'rgba(237,232,223,0.9)';
          }
        }
      }
    }

    light.projection = { type: 'globe' };

    light.sky = {
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
    };

    return light;
  } catch {
    return LIGHT_MAP_STYLE;
  }
}
