/// <reference types="vite/client" />

import type { Pinia } from 'pinia'

declare global {
  interface Window {
    __pinia?: Pinia
  }
}

export {}
