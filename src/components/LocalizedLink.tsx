import { Link, useLocation, type LinkProps } from "react-router-dom";
import { localizedPath, routeLanguage } from "../lib/language";

export function LocalizedLink({ to, ...props }: Omit<LinkProps, "to"> & { to: string }) {
  const { pathname } = useLocation();
  return <Link {...props} to={localizedPath(to, routeLanguage(pathname))} />;
}
