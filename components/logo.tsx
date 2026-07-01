interface Props {
  variant?: "white" | "black";
  className?: string;
}

// The Uniora "U" monogram mark — drop this inside any element that already
// provides the background/size/border-radius (.sidebar__logo-icon,
// .login-card__brand-icon, .public-navbar__logo-icon, etc.); sizing for img
// inside those containers is handled centrally in globals.css.
export default function Logo({ variant = "white", className }: Props) {
  const src = variant === "white" ? "/logo-mark-white.png" : "/logo-mark-black.png";
  return <img src={src} alt="Uniora" className={className} />;
}
