import type { ReactEventHandler } from "react";

const onError: ReactEventHandler<HTMLImageElement> = ({ currentTarget }) => {
  currentTarget.hidden = true;
};

export const hideBrokenImage = {
  onError,
  ref(image: HTMLImageElement | null) {
    // An image in static HTML can fail before React attaches its event handler.
    if (image?.complete && image.naturalWidth === 0) image.hidden = true;
  },
};
