// What shows the way down from the top of Everest or K2: orange flags all along it, and a board with its name at every famous place. climb.js knows
// where they are. The ways down in marked.js have the same flags. Nobody runs into any of them.
import * as THREE from 'three'
import { flags, guide } from './climb.js'
import { lettered, shapeOf } from './monuments.js'
import { COMMON, mat } from './paint.js'
import { place } from './shapes.js'

const FAR = 2400, // metres to the flags that can be seen
  READ = 420, // and to the words on a board
  HIGH = 2.3, // metres
  LEAST = 8 // dots on the screen that a flag is high at least, until it fades away
const { hypot } = Math

// Far away there is only every second of them, and then every fourth, so that they stay a line of dots. Each is one sheet that looks at the eye, with the pole and the cloth painted on it.
export function flagged(list) {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 0, 0, 1, 0, 0, 1, 1, 0, -0.1, 1, 0], 3))
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((f) => [f.x, f.z, (f.s * 0.37) % 6.28, f.n])), 4))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = list.length
  const o = new THREE.Mesh(
    g,
    mat(
      `attribute vec4 spot;varying vec3 q,at;varying float lit,wave,thin;void main(){vec3 w=vec3(spot.x,hgt(spot.xy)-.12,spot.y);float vz=-(viewMatrix*vec4(w,1.)).z;if(vz<.4||vz>${FAR}.||vz>450.&&mod(spot.w,2.)>.5||vz>900.&&mod(spot.w,4.)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 float px=foc/vz,k=max(1.,${LEAST}./(${HIGH}*px));q=vec3(position.xy,vz);at=w;wave=spot.z;thin=1./(${HIGH}*.62*px*k);lit=ground(spot.xy,0.).z;gl_Position=place(w,vec2(position.x*${HIGH}*.62,position.y*${HIGH})*px*k,.1+.006*vz);}`,
      COMMON +
        `varying vec3 q,at;varying float lit,wave,thin;void main(){float flap=.035*sin(q.x*7.+wave)*q.x,y=q.y-flap,cloth=step(.0,q.x)*step(.62+.12*q.x,y)*step(y,.985-.1*q.x)*step(q.x,.97),pole=step(abs(q.x),max(.022,thin*.8));
 if(cloth+pole<.5)discard;vec3 c=cloth>.5?mix(vec3(.93,.2,.04),vec3(1.,.42,.08),.5+.5*sin(q.x*7.+wave+1.5)):vec3(.24,.16,.34);c*=mix(.8,1.06,lit);gl_FragColor=vec4(mix(c,fogc(c,at),.6),smoothstep(${FAR}.,${FAR * 0.7}.,q.z));}`,
      { p: { transparent: true } },
    ),
  )
  o.frustumCulled = false
  o.renderOrder = 24.6
  return o
}

export function waymarks(scene, world, line) {
  const list = flags(line),
    passes = guide(line)
  scene.add(flagged(list))
  const boards = [...line.places, line.wrong].map((m) => {
    const o = place(shapeOf(m), 60),
      says = lettered(m)
    for (const g of [o, says]) {
      g.rotation.y = m.yaw
      scene.add(g)
    }
    return { m, o, says }
  })
  let wait = 0
  return {
    list,
    passes,
    draw(eye) {
      if (wait-- > 0) return
      wait = 15
      for (const { m, o, says } of boards) {
        // Beside the ridge the ground is lower than the path, and the board is as high as whoever reads it.
        const y = Math.max(world.height(m.x, m.z), m.path ? world.height(...m.path) - 0.3 : -1e9)
        for (const g of [o, says]) g.position.set(m.x, y, m.z)
        says.visible = hypot(m.x - eye.x, m.z - eye.z) < READ
      }
    },
  }
}
