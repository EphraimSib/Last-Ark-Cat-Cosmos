/** Loads public/assets/manifest.json. Images are decoded; .glb/.gltf are fetched as raw bytes. */
export interface AssetEntry { id: string; src: string }
interface Manifest { version: string; assets: AssetEntry[] }

const images = new Map<string, HTMLImageElement>();
const models = new Map<string, ArrayBuffer>();

export const getImage = (id: string) => images.get(id);
export const getModel = (id: string) => models.get(id);

async function loadOne({ id, src }: AssetEntry): Promise<void> {
  if (/\.(png|webp)$/i.test(src)) {
    const img = new Image();
    img.src = `assets/${src}`;
    await img.decode();
    images.set(id, img);
  } else if (/\.(glb|gltf)$/i.test(src)) {
    const res = await fetch(`assets/${src}`);
    if (!res.ok) throw new Error(`Missing model ${src}`);
    models.set(id, await res.arrayBuffer());
  }
}

/** A missing or broken asset is skipped, and the built-in vector art is used instead. */
export async function loadAssets(): Promise<void> {
  try {
    const manifest: Manifest = await (await fetch('assets/manifest.json')).json();
    await Promise.allSettled(manifest.assets.map(loadOne));
  } catch {
    /* no manifest: vector art only */
  }
}
