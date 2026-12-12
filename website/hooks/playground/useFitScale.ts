"use client";

import { useEffect, useRef, useState } from "react";

export function useFitScale<T extends HTMLElement>(width: number, height: number) {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const box = ref.current;
    if (!box || width === 0 || height === 0) {
      setScale(1);
      return;
    }
    const measure = () => {
      const { clientWidth, clientHeight } = box;
      if (clientWidth > 0 && clientHeight > 0) {
        setScale(Math.min(1, clientWidth / width, clientHeight / height));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [width, height]);

  return { ref, scale };
}
