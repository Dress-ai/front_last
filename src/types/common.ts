export interface SnackbarState {
  open: boolean
  message: string
  type: 'success' | 'error' | 'info' | 'warning'
}

export interface SelectOption {
  value: string
  label: string
}
