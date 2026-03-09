import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  // Si la URL es absoluta (contiene localhost:3000 o similar), la convertimos en relativa
  // para que use el proxy de Vite y no falle por CORS/Ports
  if (url.includes("/uploads/")) {
    const parts = url.split("/uploads/");
    return `/uploads/${parts[parts.length - 1]}`;
  }
  return url;
}
