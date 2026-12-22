let listener: ((msg: string) => void) | null = null

export function setToastListener(fn: ((msg: string) => void) | null) {
  listener = fn
}

export function toast(msg: string) {
  if (listener) listener(msg)
  else if (typeof console !== 'undefined') console.info('[toast]', msg)
}
