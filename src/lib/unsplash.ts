/** Unsplash image URL, cropped server-side before Next optimizes it. */
export function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=2400&q=80`;
}

/** A zoomed 4:5 crop of an Unsplash image around a focal point (0–1). */
export function detail(id: string, x: number, y: number, zoom: number) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${zoom}&w=1600&h=2000&q=80`;
}
