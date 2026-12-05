import { cx } from "@/design-system/utils/cx";
import type { PageLayout } from "@/design-data/documents";

/** A line of "text" on the abstract page. */
function Bar({ w, className }: { w: string; className?: string }) {
  return <span className={cx("block h-[3px] rounded-pill bg-border-strong/70", className)} style={{ width: w }} />;
}

/**
 * Abstract page thumbnail: never a real image. A sheet of paper with a folded corner and
 * hairline "text" drawn to suggest the document's shape (ID card, form, letter…).
 */
export function DocumentPage({ layout, label, className }: { layout: PageLayout; label?: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "relative aspect-[1/1.414] w-full overflow-hidden rounded-sm border border-border bg-raised shadow-1",
        "[clip-path:polygon(0_0,calc(100%-14%)_0,100%_10%,100%_100%,0_100%)]",
        className,
      )}
    >
      <span className="absolute right-0 top-0 block aspect-square w-[14%] rounded-bl-sm bg-sunken" />
      <div className="flex h-full flex-col gap-[7%] p-[11%]">
        {layout === "id-card" ? (
          <>
            <div className="flex aspect-[85.6/54] w-full gap-[8%] rounded-sm border border-border bg-sunken p-[7%]">
              <span className="block aspect-[3/4] h-full rounded-[2px] bg-border" />
              <div className="flex flex-1 flex-col justify-center gap-[14%]">
                <Bar w="90%" />
                <Bar w="60%" />
                <Bar w="75%" className="bg-accent/60" />
              </div>
            </div>
            <div className="flex flex-col gap-[0.35rem]">
              <Bar w="70%" />
              <Bar w="45%" />
            </div>
          </>
        ) : null}
        {layout === "form" ? (
          <>
            <Bar w="55%" className="h-[5px] bg-text/60" />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-[6%] border-b border-border pb-[4%]">
                <Bar w="30%" />
                <Bar w={`${40 - i * 4}%`} className="bg-border" />
              </div>
            ))}
          </>
        ) : null}
        {layout === "letter" ? (
          <>
            <Bar w="35%" className="h-[5px] bg-text/60" />
            <div className="flex flex-col gap-[0.35rem]">
              {["92%", "88%", "95%", "70%", "90%", "84%", "60%"].map((w, i) => (
                <Bar key={i} w={w} />
              ))}
            </div>
            <Bar w="28%" className="mt-auto bg-accent/60" />
          </>
        ) : null}
        {layout === "certificate" ? (
          <div className="flex h-full flex-col items-center justify-center gap-[8%] rounded-sm border border-border p-[8%]">
            <Bar w="70%" className="h-[5px] bg-text/60" />
            <Bar w="50%" />
            <Bar w="60%" />
            <span className="mt-[6%] block aspect-square w-[24%] rounded-full border-2 border-accent/60" />
          </div>
        ) : null}
        {layout === "statement" ? (
          <>
            <div className="flex justify-between">
              <Bar w="40%" className="h-[5px] bg-text/60" />
              <Bar w="20%" />
            </div>
            <div className="flex flex-col gap-[0.4rem]">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex justify-between gap-2">
                  <Bar w={`${50 + ((i * 7) % 20)}%`} />
                  <Bar w="16%" className="bg-text/40" />
                </div>
              ))}
            </div>
          </>
        ) : null}
        {layout === "photo" ? (
          <div className="relative flex-1 overflow-hidden rounded-sm bg-sunken">
            <span className="absolute left-1/2 top-[22%] block aspect-square w-[34%] -translate-x-1/2 rounded-full bg-border-strong/60" />
            <span className="absolute bottom-0 left-1/2 block h-[38%] w-[70%] -translate-x-1/2 rounded-t-full bg-border-strong/60" />
          </div>
        ) : null}
      </div>
      {label ? (
        <span className="absolute bottom-[6%] left-[11%] font-mono text-[0.625rem] text-subtle">{label}</span>
      ) : null}
    </div>
  );
}
