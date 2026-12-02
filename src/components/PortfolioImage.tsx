import type { ImgHTMLAttributes } from "react";
import { caseMediaUrl, caseText, type CaseImage, type CaseLang } from "../lib/cases";
import { hideBrokenImage } from "../lib/image";

type PortfolioImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "width" | "height" | "loading"> & {
  image: CaseImage;
  lang: CaseLang;
  hideOnError?: boolean;
  priority?: boolean;
};

export function PortfolioImage({ image, lang, hideOnError, priority, ...props }: PortfolioImageProps) {
  return (
    <img
      {...props}
      {...(hideOnError ? hideBrokenImage : {})}
      src={caseMediaUrl(image.src, import.meta.env.BASE_URL)}
      alt={caseText(image.alt, lang)}
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : props.fetchPriority}
    />
  );
}
