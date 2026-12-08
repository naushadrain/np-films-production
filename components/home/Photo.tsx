import Image from "next/image";

export const frames = {
  embrace: "A newlywed couple in embroidered wedding attire",
  vows: "A close view of two hands meeting during a wedding ceremony",
  ceremony: "Newlyweds walking through the surf beneath a sunset sky",
  couple: "Two people leaning together in a field at sunset",
  dancing: "A flower-lined ceremony aisle overlooking the sea",
  bouquet: "A couple lying together on a wedding dress scattered with leaves",
  gathering: "Flower arrangements and desserts on a reception table",
  portrait: "A smiling woman in soft natural light",
  camera: "A studio camera and lens against a pale backdrop",
};

export type Frame = keyof typeof frames;

export function Photo({ frame, sizes = "(max-width: 720px) 100vw, 50vw", preload = false }: {
  frame: Frame; sizes?: string; preload?: boolean;
}) {
  return <Image src={`/home/${frame}.jpg`} alt={frames[frame]} fill sizes={sizes} preload={preload} />;
}
