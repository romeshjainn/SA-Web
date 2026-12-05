import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

type CardElement = "div" | "article" | "section";

export interface CardProps extends ComponentProps<"div"> {
  as?: CardElement;
}

/** Quiet raised surface with a hairline border (no heavy shadow). */
export function CardRoot({ as: Tag = "div", className, ...rest }: CardProps) {
  return <Tag className={cx("rounded-lg border border-border bg-raised", className)} {...rest} />;
}

export function CardHeader({ className, ...rest }: ComponentProps<"div">) {
  return <div className={cx("flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5", className)} {...rest} />;
}

export interface CardTitleProps extends ComponentProps<"h3"> {
  /** Heading level to keep the document outline correct (default h3). */
  as?: "h2" | "h3" | "h4";
}

export function CardTitle({ as: Tag = "h3", className, ...rest }: CardTitleProps) {
  return <Tag className={cx("min-w-0 text-lg font-semibold text-text text-balance", className)} {...rest} />;
}

export function CardBody({ className, ...rest }: ComponentProps<"div">) {
  return <div className={cx("px-4 py-4 text-text sm:px-5", className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: ComponentProps<"div">) {
  return (
    <div
      className={cx("flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5", className)}
      {...rest}
    />
  );
}

type CardCompound = typeof CardRoot & {
  Header: typeof CardHeader;
  Title: typeof CardTitle;
  Body: typeof CardBody;
  Footer: typeof CardFooter;
};

/** Compound Card: `<Card><Card.Header><Card.Title/></Card.Header><Card.Body/><Card.Footer/></Card>`. */
export const Card: CardCompound = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Body: CardBody,
  Footer: CardFooter,
});
