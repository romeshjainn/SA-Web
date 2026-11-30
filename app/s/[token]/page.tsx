import { Suspense } from "react";
import { ShareViewer } from "./_components/share-viewer";
import { ShareViewerSkeleton } from "./_components/share-viewer-skeleton";

export default function SharedLinkPage({ params }: PageProps<"/s/[token]">) {
  return (
    <Suspense fallback={<ShareViewerSkeleton />}>
      {params.then(({ token }) => (
        <ShareViewer token={token} />
      ))}
    </Suspense>
  );
}
