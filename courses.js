// The timed runs of all mountains, for the servers and the tests. The game only brings those of one. tools/resorts.js writes this.
import { enter } from './public/courses.js'
import * as home from './public/courses/home.js'
import * as wengen from './public/courses/wengen.js'
import * as stanton from './public/courses/stanton.js'
import * as whistler from './public/courses/whistler.js'
import * as valleys from './public/courses/valleys.js'
import * as mayrhofen from './public/courses/mayrhofen.js'
import * as davos from './public/courses/davos.js'
import * as donard from './public/courses/donard.js'
import * as everest from './public/courses/everest.js'
import * as k2 from './public/courses/k2.js'

for (const [id, all] of Object.entries({ home, wengen, stanton, whistler, valleys, mayrhofen, davos, donard, everest, k2 })) enter(id, all)
