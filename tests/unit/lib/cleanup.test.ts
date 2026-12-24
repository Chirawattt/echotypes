import { globalCleanup, trackTimeout } from '@/lib/cleanup'

jest.useFakeTimers()

it('leaving a run stops the timers of the game and nobody else\'s', () => {
  window.HTMLMediaElement.prototype.load = jest.fn()
  const game = jest.fn()
  const other = jest.fn()
  trackTimeout(game, 100)
  window.setTimeout(other, 100)

  globalCleanup()
  jest.advanceTimersByTime(200)

  expect(game).not.toHaveBeenCalled()
  expect(other).toHaveBeenCalledTimes(1)
})
