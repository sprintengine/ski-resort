// How many other people there are on the mountain, which the player chooses in the settings. Nothing here draws, so it can be tested by itself.

// For each choice, how much of the whole crowd is on the runs, and how much of the usual number comes to each lift. A lift sends everybody who
// comes to it down the runs around it, so it counts for as much as the crowd does.
export const THRONG = {
  none: { runs: 0, lifts: 0 },
  few: { runs: 0.12, lifts: 0.12 },
  some: { runs: 0.3, lifts: 0.3 },
  many: { runs: 1, lifts: 1 },
}
export const USUAL = 'some'

// How many there are now. Players who ski together have tickets for the same chairs, so there the queues are the same for all of them. On the runs
// each of them sees as many as they like, and whoever sees fewer sees some of those that the others see.
export const throng = (choice, shared) => ({ runs: THRONG[choice].runs, lifts: THRONG[shared ? USUAL : choice].lifts })
