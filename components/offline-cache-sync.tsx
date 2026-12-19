"use client";

import * as React from "react";
import { writeOfflineCache, type CachedCard, type CachedRegionPack } from "@/lib/offline";

export function OfflineCacheSync({
  pack,
  card,
}: {
  pack: CachedRegionPack;
  card: CachedCard | null;
}) {
  React.useEffect(() => {
    writeOfflineCache(pack, card);
  }, [pack, card]);

  return null;
}
