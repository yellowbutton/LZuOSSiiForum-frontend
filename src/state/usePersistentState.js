import { useEffect, useState } from "react";

function readInitialValue(key, fallbackValue) {
  if (typeof window === "undefined") {
    return fallbackValue;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

export function usePersistentState(key, fallbackValue) {
  const [value, setValue] = useState(() => readInitialValue(key, fallbackValue));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore write failures (private mode / quota exceeded).
    }
  }, [key, value]);

  return [value, setValue];
}
