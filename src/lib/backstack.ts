/**
 * 轻量返回栈：页面内的弹层（目录抽屉、排版面板等）可以临时接管系统返回键，
 * 保证「侧滑返回」先关弹层，而不是直接退出当前页面。
 *
 * 用法：
 *   useEffect(() => (open ? pushBackHandler(() => { close(); return true }) : undefined), [open])
 */
type Handler = () => boolean

const stack: Handler[] = []

export function pushBackHandler(handler: Handler) {
  stack.push(handler)
  return () => {
    const i = stack.indexOf(handler)
    if (i >= 0) stack.splice(i, 1)
  }
}

/** 依次询问栈顶处理者；返回 true 表示已被消费（不再执行路由返回） */
export function runBackHandler(): boolean {
  const handler = stack[stack.length - 1]
  if (!handler) return false
  try {
    return handler() === true
  } catch {
    return false
  }
}
