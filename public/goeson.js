// three.js only asks for the next picture once this one is done, so a single error in one of them would leave the game standing still for
// good. With this the error is reported and the next picture comes all the same. `step` makes a picture and answers true if it did. When
// one after the other goes wrong, `heal` is called to get out of whatever it is, and then less and less often, as it seems not to help.
export const FEW = 20 // pictures in a row that may go wrong first
export function goesOn(step, heal, report = globalThis.reportError ?? console.error) {
  let failed = 0,
    next = FEW
  return (now) => {
    try {
      if (!step(now)) return
      failed = 0
      next = FEW
    } catch (e) {
      if (!failed++) report(e)
      if (failed < next) return
      next *= 2
      try {
        heal()
      } catch (e) {
        report(e)
      }
    }
  }
}
