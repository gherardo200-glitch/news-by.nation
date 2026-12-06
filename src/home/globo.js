// Il globo della homepage: terre fatte di punti (girasole, un punto = un paese), oceano scuro con il bordo che
// prende luce, alone dietro, arco tra due paesi, anelli che pulsano sul paese scelto. Un solo draw call per i punti.
// Metodo da GitHub e Stripe, regole nella skill siti-immersivi-3d.
import * as THREE from 'three'

const G = Math.PI / 180
export const versore = (lat, lon, v = new THREE.Vector3()) => v.set(Math.cos(lat * G) * Math.sin(lon * G), Math.sin(lat * G), Math.cos(lat * G) * Math.cos(lon * G))

const VERT_PUNTI = /* glsl */`
attribute float aPaese; attribute float aSeme;
uniform float uScelto, uPrima, uLuce, uLucePrima, uTempo, uNotte, uFade, uBordo;
uniform vec3 uSole;
varying vec3 vColore; varying float vAlfa;
void main() {
  float sel = (1. - step(.5, abs(aPaese - uScelto))) * uLuce + (1. - step(.5, abs(aPaese - uPrima))) * uLucePrima;
  vec4 centro = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
  vec4 mondo = modelMatrix * instanceMatrix * vec4(position * (1. + sel * .55), 1.);
  vec3 n = normalize(centro.xyz - (modelMatrix * vec4(0., 0., 0., 1.)).xyz);
  float fronte = dot(n, normalize(cameraPosition - centro.xyz));
  float luce = smoothstep(-.35, .7, dot(n, normalize(uSole)));
  float vivo = .78 + .22 * sin(uTempo * 1.4 + aSeme * 60.);
  vec3 giorno = mix(vec3(.16, .42, 1.), vec3(.32, .86, 1.), aSeme * aSeme) * (.42 + .75 * luce);
  vec3 citta = mix(vec3(1., .62, .24), vec3(1., .93, .74), aSeme) * (step(.42, aSeme) * (.25 + 1.1 * (1. - luce)) + .05);
  vColore = mix(mix(giorno, citta, uNotte) * vivo, vec3(1., .52, .1) * 1.2, sel);
  vAlfa = smoothstep(-.01, uBordo, fronte) * uFade;
  gl_Position = projectionMatrix * viewMatrix * mondo;
}`
const FRAG_PUNTI = /* glsl */`
varying vec3 vColore; varying float vAlfa;
void main() { gl_FragColor = vec4(vColore, vAlfa); }`

const VERT_SFERA = /* glsl */`
varying vec3 vN; varying vec3 vP;
void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`
const FRAG_OCEANO = /* glsl */`
uniform vec3 uSole; uniform float uNotte, uFade;
varying vec3 vN; varying vec3 vP;
void main() {
  vec3 cam = normalize(cameraPosition - vP);
  float bordo = 1. - max(0., dot(vN, cam));
  float luce = smoothstep(-.3, .8, dot(vN, normalize(uSole)));
  vec3 c = mix(vec3(.010, .020, .050), vec3(.024, .064, .165), luce * (1. - uNotte * .85));
  c += vec3(.14, .42, 1.) * pow(bordo, 3.2) * (.35 + .9 * luce) * (1. - uNotte * .55);
  gl_FragColor = vec4(c, uFade);
}`
// alone: un piano sempre rivolto alla camera dietro al globo, luce che cala fuori dal bordo
const VERT_ALONE = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const FRAG_ALONE = /* glsl */`
uniform float uK, uFade, uNotte; uniform vec3 uColore;
varying vec2 vUv;
void main() {
  float d = length(vUv) * uK;
  float a = d < .985 ? 0. : pow(clamp(1. - (d - .985) / (uK - .985), 0., 1.), 2.6);
  gl_FragColor = vec4(mix(uColore, vec3(1., .55, .22), uNotte * .6), a * uFade * .9);
}`

export function creaGlobo(dati) {
  const grp = new THREE.Group(), terra = new THREE.Group(); grp.add(terra)
  const paesi = dati.paesi.map(([nome, lat, lon, punti]) => ({ nome, lat, lon, punti }))
  const indice = new Map(paesi.map((p, k) => [p.nome, k]))
  const u = {
    uScelto: { value: -9 }, uPrima: { value: -9 }, uLuce: { value: 0 }, uLucePrima: { value: 0 }, uTempo: { value: 0 },
    uNotte: { value: 0 }, uFade: { value: 1 }, uBordo: { value: .32 }, uSole: { value: new THREE.Vector3(-.6, .5, 1) },
  }

  // oceano
  const oceano = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 54), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_SFERA, fragmentShader: FRAG_OCEANO, transparent: true }))
  terra.add(oceano)

  // punti
  const n = dati.p.length / 3, raggio = .0056
  const forma = new THREE.CircleGeometry(raggio, 6)
  const aPaese = new Float32Array(n), aSeme = new Float32Array(n), dir = new Float32Array(n * 3)
  const punti = new THREE.InstancedMesh(forma, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: VERT_PUNTI, fragmentShader: FRAG_PUNTI, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), s = new THREE.Vector3(1, 1, 1)
  let seme = 7
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) {
    versore(dati.p[i * 3] / 10, dati.p[i * 3 + 1] / 10, v); v.toArray(dir, i * 3)
    q.setFromUnitVectors(z, v); m.compose(v.clone().multiplyScalar(1.0015), q, s); punti.setMatrixAt(i, m)
    aPaese[i] = dati.p[i * 3 + 2]; aSeme[i] = caso()
  }
  forma.setAttribute('aPaese', new THREE.InstancedBufferAttribute(aPaese, 1))
  forma.setAttribute('aSeme', new THREE.InstancedBufferAttribute(aSeme, 1))
  punti.frustumCulled = false; punti.renderOrder = 1 // dopo l oceano: i punti non scrivono la profondità
  terra.add(punti)

  // alone
  const K = 1.32, alone = new THREE.Mesh(new THREE.PlaneGeometry(2 * K, 2 * K), new THREE.ShaderMaterial({
    uniforms: { uK: { value: K }, uFade: u.uFade, uNotte: u.uNotte, uColore: { value: new THREE.Color(.22, .52, 1) } },
    vertexShader: VERT_ALONE, fragmentShader: FRAG_ALONE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  alone.renderOrder = -1
  grp.add(alone)

  // arco tra due paesi: curva sopra la superficie, alta quanto la metà della distanza (Stripe)
  const SEG = 90, LATI = 6
  const arcoMat = new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  const arco = new THREE.Mesh(new THREE.BufferGeometry(), arcoMat); arco.visible = false; arco.renderOrder = 2; terra.add(arco)
  let arcoDa = -1, arcoA = -1
  function arcoTra(a, b) {
    if (a === arcoDa && b === arcoA) return
    arcoDa = a; arcoA = b
    const va = versore(paesi[a].lat, paesi[a].lon), vb = versore(paesi[b].lat, paesi[b].lon), d = va.distanceTo(vb)
    const su = 1 + d * .5, c1 = va.clone().lerp(vb, .25).normalize().multiplyScalar(su), c2 = va.clone().lerp(vb, .75).normalize().multiplyScalar(su)
    arco.geometry.dispose()
    arco.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(va.multiplyScalar(1.003), c1, c2, vb.multiplyScalar(1.003)), SEG, .0042, LATI, false)
  }
  function arcoMostra(da, a) { // porzione visibile, da 0 a 1
    const tot = SEG * LATI * 6, i0 = Math.floor(Math.max(0, da) * SEG) * LATI * 6, i1 = Math.ceil(Math.min(1, a) * SEG) * LATI * 6
    arco.visible = arcoDa >= 0 && i1 > i0; arco.geometry.setDrawRange(i0, Math.min(tot, i1) - i0)
  }

  // anelli che si allargano sul paese scelto
  const anelli = [0, 1].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
    r.visible = false; r.renderOrder = 2; terra.add(r); return r
  })
  let anelloK = -1, anelloVis = 0
  function anello(k, vis) {
    anelloVis = vis
    if (k !== anelloK && k >= 0) { anelloK = k; versore(paesi[k].lat, paesi[k].lon, v); anelli.forEach((r) => { r.position.copy(v).multiplyScalar(1.004); r.quaternion.setFromUnitVectors(z, v) }) }
  }

  // stelle
  const stelleGeo = new THREE.BufferGeometry(), sp = new Float32Array(1400 * 3)
  for (let i = 0; i < 1400; i++) { versore(Math.asin(caso() * 2 - 1) / G, caso() * 360, v).multiplyScalar(30 + caso() * 20).toArray(sp, i * 3) }
  stelleGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  const stelle = new THREE.Points(stelleGeo, new THREE.PointsMaterial({ color: 0xa9c2ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .55, depthWrite: false }))

  // scelta col puntatore: raggio contro la sfera, poi il punto più vicino
  const ray = new THREE.Raycaster(), sfera = new THREE.Sphere(new THREE.Vector3(), 1), inv = new THREE.Matrix4(), hit = new THREE.Vector3(), ndc = new THREE.Vector2()
  function sotto(x, y, camera) {
    ndc.set(x, y); ray.setFromCamera(ndc, camera)
    inv.copy(terra.matrixWorld).invert(); ray.ray.applyMatrix4(inv)
    if (!ray.ray.intersectSphere(sfera, hit)) return -1
    hit.normalize()
    let best = -1, bd = .9985
    for (let i = 0; i < n; i++) { const d = hit.x * dir[i * 3] + hit.y * dir[i * 3 + 1] + hit.z * dir[i * 3 + 2]; if (d > bd) { bd = d; best = i } }
    return best < 0 ? -1 : aPaese[best]
  }

  return {
    grp, terra, stelle, paesi, indice, u, alone,
    arcoTra, arcoMostra, anello, sotto,
    tick(t) {
      u.uTempo.value = t
      anelli.forEach((r, i) => {
        const f = (t * .55 + i * .5) % 1, sc = .012 + f * .07
        r.visible = anelloVis > .01 && anelloK >= 0; r.scale.setScalar(sc); r.material.opacity = (1 - f) * (1 - f) * anelloVis * u.uFade.value
      })
      arcoMat.opacity = u.uFade.value
    },
  }
}
