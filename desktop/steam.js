// Everything that knows about Steam. Without Steam, or without Valve's files, `start` answers false and the rest does nothing.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const TRIAL = 480 // Valve's own test game, whose achievements are not ours
// 'speed-100' is SPEED_100 on Steam's site.
export const nameOf = (id) => (/^[a-z][a-z0-9-]{0,40}$/.test(id) ? id.toUpperCase().replaceAll('-', '_') : null)

// `fetch` gives the library, and a test gives another one.
export function steam({ app, sdk, fetch = () => import('steamworks-ffi-node'), log = () => {} }) {
  let api = null,
    beat = null,
    again = null
  const owed = new Set() // deeds that Steam has not taken yet
  const unlock = async (name) => {
    owed.add(name)
    try {
      if (await api?.achievements.unlockAchievement(name)) owed.delete(name)
    } catch (e) {
      log(`Steam: ${e.message}`)
    }
  }
  async function load() {
    if (!Number.isInteger(app) || !existsSync(join(sdk, 'redistributable_bin'))) return null
    try {
      const m = await fetch(),
        S = m.default?.default ?? m.default ?? m,
        it = (S.getInstance ? S : m.SteamworksSDK).getInstance()
      it.setLogger?.({ debug() {}, info() {}, log() {}, warn: log, error: log })
      it.setSdkPath(sdk)
      return it
    } catch (e) {
      log(`Steam: ${e.message}`)
      return null
    }
  }
  const loaded = load()
  return {
    // True when the game was not started by Steam, and Steam is starting it again now. This one must then end.
    async elsewhere() {
      try {
        return app !== TRIAL && !!(await loaded)?.restartAppIfNecessary(app)
      } catch {
        return false
      }
    },
    async start() {
      try {
        const it = await loaded
        if (!it?.init({ appId: app })) return false
        api = it
      } catch (e) {
        log(`Steam: ${e.message}`)
        return false
      }
      beat = setInterval(() => api.runCallbacks(), 100)
      again = setInterval(() => owed.forEach(unlock), 15e3)
      return true
    },
    deed(id) {
      const name = nameOf(id)
      if (!name) return
      if (app === TRIAL) return log(`Steam: ${name} would be unlocked`)
      if (api) unlock(name)
    },
    presence(text) {
      if (!api) return
      const s = String(text).slice(0, 100)
      api.richPresence?.setRichPresence('status', s)
      api.richPresence?.setRichPresence('steam_display', s ? '#Status' : '')
    },
    stop() {
      clearInterval(beat)
      clearInterval(again)
      try {
        api?.shutdown()
      } catch {}
      api = null
    },
  }
}
