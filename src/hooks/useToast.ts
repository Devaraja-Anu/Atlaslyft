import { useContext } from 'react'
import { ToastContext, type ToastFn } from '../providers/ToastContext'

export function useToast(): ToastFn {
  return useContext(ToastContext)
}
