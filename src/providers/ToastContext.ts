import { createContext } from 'react'

export type ToastFn = (message: string) => void

export const ToastContext = createContext<ToastFn>(() => {})
