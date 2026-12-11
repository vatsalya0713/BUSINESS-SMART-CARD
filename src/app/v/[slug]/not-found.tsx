import Link from "next/link";
import { LuIdCard as IdCard } from "react-icons/lu";

import { Button } from "@/components/ui/button";

export default function PublicCardNotFound() {
  return (
    <main id="main-content" className="flex min-h-screen flex-col items-center justify-center bg-subtle px-4 text-center">
      <div className="max-w-md rounded-2xl border bg-card p-8 shadow-sm">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <IdCard className="size-6" />
        </div>
        <h1 className="type-h2">Card Not Found</h1>
        <p className="type-body-sm mt-2 text-muted-foreground">
          This digital business card may have been unpublished, set to private, or moved to a different link.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/v/dr-ananya-rao">View Example Card</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Go Home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
