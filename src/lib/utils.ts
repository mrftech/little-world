import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Point } from '../domain/rules'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export function pointFromClient(element: HTMLElement, x: number, y: number): Point {
  const rect = element.getBoundingClientRect()
  return { x: (x - rect.left) / rect.width, y: (y - rect.top) / rect.height }
}
