// A comment box opens from a tap on the page, and what was tapped can take the focus once that tap
// is done with: the keyboard comes up and goes again, under a box that stays. So a field that loses
// the focus just after it opened asks for it back.

// How long after opening a lost focus is not the reader's own doing.
export const SETTLING_MS = 1000
// Lets whoever took the focus finish taking it.
export const AGAIN_MS = 50
// Never a fight over the keyboard.
export const TRIES = 2

export function keepFocus(focus: () => void, now: () => number = Date.now) {
  const opened = now()
  let tries = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    blurred() {
      if (tries >= TRIES || now() - opened > SETTLING_MS) return
      tries++
      clearTimeout(timer)
      timer = setTimeout(focus, AGAIN_MS)
    },
    stop: () => clearTimeout(timer),
  }
}
