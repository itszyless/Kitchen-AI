import { PixelRatio } from "react-native";
import { libraryThumb } from "@/domain/library";

/** A copy of a recipe photo sized for where it is shown, in layout points. */
export function photoFor(url: string | undefined, width: number) {
  if (!url) return undefined;
  if (url.includes("images.unsplash.com")) {
    const pixels =
      Math.ceil((width * Math.min(2, PixelRatio.get())) / 100) * 100;
    return url
      .replace(/([?&]w=)\d+/, `$1${pixels}`)
      .replace(/([?&]q=)\d+/, "$180");
  }
  return width <= 420 ? libraryThumb(url) : url;
}
