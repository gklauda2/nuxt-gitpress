/** For when what had the focus is gone: it goes on in the screen, not at the top of the page. */
export function focusScreen() {
  const screen = document.querySelector<HTMLElement>('[role="main"]')
  if (!screen) return
  screen.tabIndex = -1
  screen.focus({ preventScroll: true })
}
