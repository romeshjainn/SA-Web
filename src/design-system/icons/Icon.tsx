import { useId, type ReactNode, type SVGProps } from "react";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  /** When set, the icon is announced (role="img" + <title>). Otherwise it is aria-hidden. */
  title?: string;
  /** Rendered width/height in px (default 24; drawn on a 24px grid). */
  size?: number | string;
}

export type IconComponent = ((props: IconProps) => ReactNode) & { displayName?: string };

/**
 * Builds an icon component from 24px-grid path children. Stroke 1.5, currentColor,
 * decorative (aria-hidden) unless a `title` is given.
 */
export function createIcon(name: string, paths: ReactNode): IconComponent {
  function Icon({ title, size = 24, ...rest }: IconProps) {
    const titleId = useId();
    const labelled = Boolean(title);
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        data-icon={name}
        {...(labelled ? { role: "img", "aria-labelledby": titleId } : { "aria-hidden": true })}
        {...rest}
      >
        {labelled ? <title id={titleId}>{title}</title> : null}
        {paths}
      </svg>
    );
  }
  Icon.displayName = `${name}Icon`;
  return Icon;
}
