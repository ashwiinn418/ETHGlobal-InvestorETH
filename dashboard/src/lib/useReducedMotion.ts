import { useMediaQuery } from "./useMediaQuery.ts";

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
