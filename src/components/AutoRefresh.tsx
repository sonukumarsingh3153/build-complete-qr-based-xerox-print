"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AutoRefresh({ seconds = 12 }: { seconds?: number }) {
  const router = useRouter();
  const [tick, setTick] = useState(seconds);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => (t <= 1 ? 0 : t - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (tick > 0) return;
    router.refresh();
    setTick(seconds);
  }, [tick, router, seconds]);

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
      <span className="dot dot-pulse text-accent" />
      Live · refresh in {Math.max(1, tick)}s
    </span>
  );
}
