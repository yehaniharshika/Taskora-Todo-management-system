// Small shared helpers.
import { clsx, type ClassValue } from "clsx";
import { useEffect, useState } from "react";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
