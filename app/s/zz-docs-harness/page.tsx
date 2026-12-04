import { notFound } from "next/navigation";
import Harness from "./harness";

export default function HarnessPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Harness />;
}
