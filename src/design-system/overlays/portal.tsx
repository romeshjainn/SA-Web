"use client";

import { createContext, use, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "./hooks";

/**
 * Where floating layers (menus, tooltips) mount. Inside a modal <dialog> they must mount in
 * the dialog itself, because everything outside an open modal dialog is inert.
 */
export const PortalContainerContext = createContext<HTMLElement | null>(null);

export function Portal({ children, container }: { children: ReactNode; container?: HTMLElement | null }) {
  const fromContext = use(PortalContainerContext);
  const isClient = useIsClient();
  if (!isClient) return null;
  return createPortal(children, container ?? fromContext ?? document.body);
}
