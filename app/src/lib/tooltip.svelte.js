// One shared tooltip. Use it on an element as {@attach tip('text')}.
// The tooltip has a fixed position on the page. Therefore a container that scrolls or clips does not cut it off.
export const tooltip = $state({ text: '', x: 0, y: 0, below: false, show: false })

export function tip(text) {
  return (node) => {
    if (!text) return
    if (getComputedStyle(node).cursor === 'auto') node.style.cursor = 'help'
    const show = () => {
      const r = node.getBoundingClientRect()
      tooltip.text = text
      tooltip.x = r.left + r.width / 2
      tooltip.below = r.top < 80
      tooltip.y = tooltip.below ? r.bottom : r.top
      tooltip.show = true
    }
    const hide = () => (tooltip.show = false)
    const events = [['mouseenter', show], ['mouseleave', hide], ['focus', show], ['blur', hide]]
    for (const [e, fn] of events) node.addEventListener(e, fn)
    return () => {
      for (const [e, fn] of events) node.removeEventListener(e, fn)
      hide()
    }
  }
}
