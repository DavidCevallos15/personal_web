export const SHELLS = 22;

// Esqueleto: la columna se curva desde la cadera, las patas van por hombro, codo y muñeca, y la cabeza cuelga del cuello.
// `torso()` y las medidas se repiten en rig.ts: si cambia una, cambia la otra.
const POSE = `
uniform vec3 uHead;    // giro, inclinación, ladeo (respecto al cuerpo)
uniform vec2 uEars;    // cuánto se echan atrás, izquierda y derecha
uniform float uBreath;
uniform float uBody;   // giro del cuerpo entero
uniform vec4 uView;    // lo que cubre el lienzo: centro x, centro y, medio ancho, medio alto
uniform vec2 uEye;     // hacia dónde mira la cámara: el centro del hero, aunque el lienzo sea menor
uniform float uCrouch; // 0 sentada, 1 echada
uniform vec3 uBend;    // columna: torsión, de lado, adelante o atrás
uniform vec3 uReach;   // cuánto estira el cuello
uniform vec4 uArm[2];  // hombro: eje y ángulo
uniform vec2 uFore;    // codo
uniform vec2 uWrist;
uniform vec3 uMove;
uniform float uJaw;
uniform float uStand;  // 0 sentada, 1 en cuatro patas
uniform vec3 uHind[2]; // cuánto se aparta cada pata trasera de su sitio
uniform vec3 uJoint[3]; // cuello y hombros ya colocados: iguales para todos los vértices, los calcula rig.ts
const float FLOOR = -0.945;
const vec3 NECK = vec3(0.0, 0.26, 0.30);
const vec3 HIP = vec3(0.0, -0.75, -0.30);
// Plano del collar, medido en la malla
const vec3 COLLAR = vec3(0.0, 0.3225, 0.485);
const vec3 COLLAR_UP = vec3(0.0, 0.8246, 0.5657);
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }
mat3 about(vec3 k, float a) {
  float c = cos(a), s = sin(a), t = 1.0 - c;
  return mat3(t * k.x * k.x + c, t * k.x * k.y + s * k.z, t * k.x * k.z - s * k.y, t * k.x * k.y - s * k.z, t * k.y * k.y + c, t * k.y * k.z + s * k.x, t * k.x * k.z + s * k.y, t * k.y * k.z - s * k.x, t * k.z * k.z + c);
}
// De pie: la grupa sube y el muslo doblado se estira hasta ser pata; la planta deja el talón en el aire
vec3 stand(vec3 rest, vec3 p) {
  float h = p.y - FLOOR, way = rest.x < 0.0 ? -1.0 : 1.0, rear = 1.0 - smoothstep(-0.12, 0.30, rest.z);
  vec3 up = vec3(p.x * mix(1.0, 0.74, rear), mix(p.y, -0.43 + h * 0.72, rear), p.z - 0.05 * rear);
  float t = clamp((h - 0.15) / 0.33, 0.0, 1.0), slim = mix(0.80, 0.52, smoothstep(0.0, 0.35, t)) + 0.36 * smoothstep(0.45, 1.0, t);
  vec2 hub = vec2(way * mix(0.215, 0.225, t), mix(-0.13, -0.26, t));
  vec3 leg = vec3(hub.x + (p.x - way * 0.31) * slim, mix(FLOOR + min(h, 0.15), -0.43 + 0.48 * 0.72, t), hub.y + (p.z + mix(0.10, 0.17, t)) * mix(0.46, 0.62, t));
  leg.z -= 0.11 * sin(t * 3.1416); // corvejón
  leg += uHind[rest.x < 0.0 ? 0 : 1] * (1.0 - smoothstep(0.0, 1.0, t));
  float is = smoothstep(0.11, 0.19, abs(rest.x)) * smoothstep(-0.52, -0.38, rest.z) * (1.0 - smoothstep(0.18, 0.30, rest.z)) * (1.0 - smoothstep(0.36, 0.52, h));
  return mix(p, mix(up, leg, is), uStand);
}
vec3 torso(vec3 rest, vec3 p, out mat3 turn) {
  float s = smoothstep(0.0, 1.0, dot(rest - HIP, vec3(0.0, 0.868, 0.496)) / 1.15), h = max(p.y - FLOOR, 0.0);
  // La cadera casi no se aplasta: baja el pecho, no el trasero
  float hip = (1.0 - smoothstep(-0.25, 0.40, p.z)) * (1.0 - smoothstep(-0.70, 0.25, p.y));
  p.xz *= 1.0 + 0.10 * uCrouch * smoothstep(0.0, 0.3, h) * (1.0 - smoothstep(0.6, 1.2, h));
  p.y -= h * mix(0.52, 0.30, hip) * uCrouch;
  p.z += uCrouch * 0.20 * smoothstep(0.0, 1.1, h);
  if (uStand > 0.0) p = stand(rest, p);
  turn = ry(uBend.x * s) * rz(uBend.y * s) * rx(uBend.z * s);
  return HIP + turn * (p - HIP) + uReach * smoothstep(0.55, 1.0, s);
}
vec3 pose(vec3 p, vec3 rest, float head, out mat3 frame) {
  float side = rest.x < 0.0 ? uEars.x : uEars.y;
  float ear = smoothstep(0.72, 0.92, rest.y) * smoothstep(0.08, 0.15, abs(rest.x));
  p += vec3(sign(rest.x) * 0.05, -0.035, -0.07) * side * ear;
  p.xz += normalize(rest.xz + 1e-4) * uBreath * 0.010 * smoothstep(-0.6, -0.1, rest.y) * (1.0 - head);
  // El collar aprieta: el cuello se estrecha a su alrededor
  vec3 off = rest - COLLAR; float band = dot(off, COLLAR_UP);
  p -= (off - COLLAR_UP * band) * 0.17 * exp(-band * band / 0.012) * (1.0 - smoothstep(0.55, 0.75, rest.z) * 0.5);
  // Mandíbula
  float jaw = head * (1.0 - smoothstep(0.388, 0.414, rest.y)) * smoothstep(0.62, 0.78, rest.z) * (1.0 - smoothstep(0.15, 0.27, abs(rest.x)));
  if (jaw * uJaw > 0.0) p = vec3(0.0, 0.43, 0.62) + rx(uJaw * jaw) * (p - vec3(0.0, 0.43, 0.62));

  mat3 turn; vec3 low = torso(rest, p, turn);
  float leg = (1.0 - smoothstep(-0.44, -0.20, rest.y)) * smoothstep(0.16, 0.22, rest.z) * max(smoothstep(0.02, 0.08, abs(rest.x)), 1.0 - smoothstep(-0.60, -0.52, rest.y));
  if (leg > 0.0) {
    int i = rest.x < 0.0 ? 0 : 1; float way = rest.x < 0.0 ? -1.0 : 1.0;
    vec3 shoulder = vec3(way * 0.19, -0.30, 0.36), elbow = vec3(way * 0.17, -0.60, 0.40), wrist = vec3(way * 0.165, -0.84, 0.42);
    mat3 paw = rx(uWrist[i] * (1.0 - smoothstep(-0.885, -0.790, rest.y))), fore = rx(-uFore[i] * (1.0 - smoothstep(-0.71, -0.49, rest.y))), arm = about(uArm[i].xyz, uArm[i].w * leg);
    vec3 q = arm * (elbow + fore * (wrist + paw * (p - wrist) - elbow) - shoulder);
    p = mix(low, uJoint[i + 1] + q, leg);
    turn = arm * fore * paw;
  } else if (head > 0.0) {
    mat3 tilt = ry(uHead.x * head) * rx(uHead.y * head) * rz(uHead.z * head);
    p = mix(low, uJoint[0] + tilt * (p - NECK), head);
    turn = tilt;
  } else p = low;
  p.y += uBreath * 0.004 * head;
  mat3 body = ry(uBody);
  frame = body * turn;
  return body * p + uMove;
}
const float CAMERA = 8.0;
vec4 project(vec3 p) {
  // Cámara algo por encima: se ve la cara de arriba de las letras, donde se posa
  p.y += p.z * -0.12;
  vec2 v = ((p.xy - uEye) * (CAMERA / (CAMERA - p.z)) + uEye - uView.xy) / uView.zw;
  return vec4(v, -p.z / 6.0, 1.0);
}
`;

const LIGHT = `
precision highp float;
const vec3 VIEW = vec3(0.0, 0.0, 1.0);
const vec3 KEY = normalize(vec3(-0.62, 0.62, 0.60));
const vec3 RIM = normalize(vec3(0.80, 0.42, -0.50));
const vec3 RIM2 = normalize(vec3(-0.85, 0.30, -0.62));
uniform vec3 uSky;
uniform vec3 uGlow;
// Ruido precalculado en una textura 3D: calcularlo por píxel en cada capa era lo más caro
precision mediump sampler3D;
uniform sampler3D uNoise;
float noise(vec3 x) { return texture(uNoise, x / 32.0).r; }
vec3 film(vec3 c) { return pow(clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
float strand(vec3 t, vec3 l, float power) {
  float th = dot(t, normalize(l + VIEW));
  return pow(sqrt(max(1.0 - th * th, 0.0)), power);
}
// Pelo: difusa suave, dos brillos a lo largo del mechón y contraluz en la silueta
vec3 fur(vec3 albedo, vec3 n, vec3 t, float ao, float depth, float white, float rim) {
  float key = clamp(dot(n, KEY) * mix(0.7, 0.85, white) + mix(0.3, 0.12, white), 0.0, 1.0);
  vec3 sky = mix(vec3(0.46, 0.40, 0.34), uSky, 0.5 + 0.5 * n.y);
  // El blanco necesita sombra entre mechones para no verse como una mancha plana
  depth *= mix(1.0, 0.84 * mix(0.55, 1.0, ao), white);
  vec3 c = albedo * (vec3(2.6, 2.4, 2.15) * key * mix(0.4, 1.0, ao) + sky * 1.1 * ao) * depth;
  float gloss = mix(1.0, 0.25, white);
  c += vec3(1.0, 0.95, 0.90) * strand(t, KEY, 46.0) * key * ao * depth * 0.050 * gloss;
  c += uSky * strand(t, normalize(vec3(0.1, 1.0, 0.3)), 12.0) * clamp(n.y * 0.6 + 0.4, 0.0, 1.0) * ao * depth * 0.016 * gloss * mix(0.3, 1.0, rim);
  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
  c += uGlow * (max(dot(n, RIM), 0.0) * 1.0 + max(dot(n, RIM2), 0.0) * 0.55) * edge * depth * mix(0.25, 1.0, ao) * 0.30 * rim;
  return c;
}
`;

export const catVert = `#version 300 es
precision highp float;
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec3 comb;
layout(location = 3) in vec4 traits; // oclusión, largo del pelo, calcetín, cabeza
layout(location = 4) in vec2 uv;
${POSE}
uniform float uShells;
out vec3 vRest; out vec3 vNormal; out vec3 vComb; out vec4 vTraits; out vec2 vUv; out float vH; out mat3 vFrame; out vec3 vCombRest; out float vBand;
void main() {
  float h = float(gl_InstanceID) / uShells;
  vec3 rest = position * 1.024;
  float len = traits.y * 0.12;
  vec3 p = rest + normal * len * h * 0.72 + (comb + vec3(0.0, -0.35, 0.0) * (1.0 - traits.w)) * len * h * h * 0.85;
  vBand = dot(p - COLLAR, COLLAR_UP);
  p = pose(p, rest, traits.w, vFrame);
  vRest = rest; vNormal = vFrame * normal; vComb = vFrame * normalize(normal * (1.0 - 0.75 * h) + comb * (0.35 + h));
  vCombRest = comb; vTraits = traits;
  // De pie queda a la vista lo que sentada no se ve: ahí es negra, salvo las botas
  float boot = smoothstep(0.13, 0.19, abs(rest.x)) * smoothstep(-0.46, -0.38, rest.z) * (1.0 - smoothstep(-0.815, -0.765, rest.y));
  vTraits.z *= 1.0 - uStand * (1.0 - boot) * (1.0 - smoothstep(0.16, 0.24, rest.z)) * (1.0 - smoothstep(-0.70, -0.55, rest.y)); vUv = uv; vH = h;
  gl_Position = project(p);
}
`;

export const catFrag = `#version 300 es
${LIGHT}
in vec3 vRest; in vec3 vNormal; in vec3 vComb; in vec4 vTraits; in vec2 vUv; in float vH; in mat3 vFrame; in vec3 vCombRest; in float vBand;
uniform float uJaw;
uniform float uCrouch;
const vec3 COLLAR = vec3(0.0, 0.3225, 0.485);
const vec3 COLLAR_UP = vec3(0.0, 0.8246, 0.5657);
uniform sampler2D uMap;   // normal xy, luminancia
uniform sampler2D uSkin;  // oreja por dentro y nariz
uniform vec2 uGaze;
uniform vec2 uLids;       // párpado izquierdo y derecho, 0 abierto
uniform float uPupil;
out vec4 color;

void main() {
  // La cola de la malla no se usa: la reemplaza una con peso propio
  if (vRest.y < -0.755 && vTraits.z < 0.5 && (vRest.z < -0.60 || (vRest.x > 0.33 && vRest.z < 0.09 && vRest.x - 0.33 > (vRest.z + 0.35) * 0.18))) discard;
  vec3 n = normalize(vNormal);
  // Collar de cuero sobre la propia piel: ocupa las capas bajas del pelo y el resto lo cubre por los bordes
  float band = vBand / 0.029;
  if (abs(band) < 1.0 && vRest.z < 0.80) {
    if (vH > 0.56) discard;
    vec3 across = normalize(vFrame * COLLAR_UP), m = normalize(n + across * band * abs(band) * 1.1);
    float around = atan(vRest.x, vRest.z - COLLAR.z), grain = noise(vRest * 210.0);
    float stitch = smoothstep(0.10, 0.04, abs(abs(band) - 0.70)) * step(0.35, fract(around * 26.0));
    vec3 red = mix(vec3(0.36, 0.013, 0.014) * (0.80 + 0.4 * grain), vec3(0.75, 0.52, 0.30), stitch * 0.8);
    float key = clamp(dot(m, KEY) * 0.8 + 0.2, 0.0, 1.0), sheen = pow(max(dot(m, normalize(KEY + VIEW)), 0.0), 26.0);
    vec3 c = red * (vec3(2.6, 2.4, 2.15) * key + mix(vec3(0.46, 0.40, 0.34), uSky, 0.5 + 0.5 * m.y)) * mix(0.45, 1.0, smoothstep(1.0, 0.7, abs(band))) * mix(0.6, 1.0, vTraits.x) + sheen * 0.16;
    color = vec4(film(c), 1.0);
    return;
  }
  float front = smoothstep(0.62, 0.70, vRest.z);
  float side = sign(vRest.x);
  // Coordenadas del ojo: almendra inclinada, el lagrimal más bajo
  vec2 e = vec2(abs(vRest.x) - 0.1185, vRest.y - 0.583);
  e = mat2(0.955, -0.296, 0.296, 0.955) * e;
  vec2 q = e / vec2(0.066, 0.053);
  float lid = side < 0.0 ? uLids.x : uLids.y;
  float top = 1.0 - q.x * q.x * (q.x < 0.0 ? 1.0 : 0.92);
  float upper = mix(1.06, -0.62, lid) * top - 0.10 * lid - 0.10 * smoothstep(0.3, -1.0, q.x) * (1.0 - lid), lower = -0.92 * top;
  float open = min(upper - q.y, q.y - lower);
  float eye = front * smoothstep(0.0, 0.10, open) * step(abs(q.x), 1.0);
  float around = front * (1.0 - smoothstep(1.02, 1.34, length(q)));
  vec2 k = (vRest.xy - vec2(0.0, 0.4725)) / vec2(0.044, 0.030);
  float nose = smoothstep(0.83, 0.87, vRest.z) * (1.0 - smoothstep(0.75, 1.1, length(k * vec2(1.0 + 0.35 * step(k.y, 0.0), 1.0))));

  // Boca: la franja entre labio y mentón se estira al abrir la mandíbula. Se dibuja en medidas reales: gape es cuánto se abrió
  float gape = uJaw * 0.29, lip = (0.4145 - vRest.y) / 0.0268, x = abs(vRest.x), reach = mix(0.070, 0.112, smoothstep(0.1, 0.6, uJaw));
  float wide = x / (reach * sqrt(clamp(1.0 - pow(abs(lip * 2.0 - 1.0), 3.0) * 0.55, 0.02, 1.0)));
  if (uJaw > 0.03 && vRest.z > 0.72 && lip > 0.0 && lip < 1.0 && wide < 1.0) {
    if (vH > 0.0) discard;
    float y = lip * gape, below = gape - y;
    vec3 flesh = mix(vec3(0.34, 0.085, 0.085), vec3(0.035, 0.004, 0.007), smoothstep(0.0, 0.34, lip) * (1.0 - 0.6 * smoothstep(0.55, 1.0, wide)));
    flesh *= 1.0 - 0.25 * step(0.5, fract(y * 95.0)) * (1.0 - smoothstep(0.0, 0.30, lip)); // pliegues del paladar
    vec2 tq = vec2(x / (reach * 0.62), below / max(gape * 0.66, 0.012)); float tongue = 1.0 - smoothstep(0.90, 1.0, length(tq));
    flesh = mix(flesh, vec3(0.56, 0.135, 0.145) * (0.62 + 0.5 * tq.y) * (1.0 - 0.35 * smoothstep(0.10, 0.0, tq.x)) * (0.85 + 0.3 * noise(vRest * 400.0)), tongue);
    float edge = 0.0016, up = min(0.058, gape * 0.62), down = min(0.042, gape * 0.42);
    float teeth = max(smoothstep(0.0, edge, 0.0115 * (1.0 - y / up) - abs(x - 0.050)), smoothstep(0.0, edge, 0.0095 * (1.0 - below / down) - abs(x - 0.041)));
    teeth = max(teeth, step(x, 0.032) * smoothstep(0.0, edge, 0.0085 * sqrt(abs(sin(x * 330.0))) - min(y, below + 0.002)));
    flesh = mix(flesh * (1.0 - 0.55 * pow(wide, 5.0)), vec3(0.88, 0.85, 0.76), teeth);
    color = vec4(film(flesh * 1.75), 1.0);
    return;
  }

  vec3 m = texture(uMap, vUv).rgb;
  // La base de la cola mira al cielo: sin esto se ve gris
  float rim = mix(1.0, 0.18, smoothstep(-0.42, -0.62, vRest.y) * max(smoothstep(-0.35, -0.6, vRest.z), smoothstep(0.30, 0.36, vRest.x)));
  // Al aplastarse, el lomo mira al cielo y el contraluz lo dejaba gris
  rim *= 1.0 - 0.6 * clamp(uCrouch * 1.6, 0.0, 1.0) * smoothstep(0.35, 0.8, n.y) * (1.0 - vTraits.w);
  // Pliegue de la nuca cuando la cabeza baja: la piel queda de espaldas a la luz, no a contraluz
  float fold_ = 1.0 - smoothstep(-0.06, 0.10, n.z); rim *= 1.0 - fold_;
  float skin = texture(uSkin, vUv).r * smoothstep(0.66, 0.72, vRest.y) * smoothstep(0.0, 0.3, normalize(vNormal * mat3(1.0)).z);

  // Al cerrarse, el párpado también tiene pelo: solo queda la línea donde se juntan
  float shutEye = smoothstep(0.80, 1.02, lid), seam = front * (1.0 - smoothstep(0.05, 0.15, abs(q.y + 0.72 * top))) * (1.0 - smoothstep(0.80, 1.0, abs(q.x)));
  if (vH > 0.0) {
    float bare = max(max(mix(around, seam, shutEye), nose), 0.0);
    if (bare > 0.5) discard;
    // Mechones: ruido fino estirado en la dirección en que está peinado
    vec3 c = normalize(vCombRest + 1e-4);
    float len = vTraits.y * 0.12, coarse = smoothstep(0.055, 0.10, len);
    vec3 s = vRest - c * dot(vRest, c) * mix(0.72, 0.25, vTraits.w);
    float fine = noise(s * mix(300.0, 185.0, coarse)), clump = noise(s * 72.0 + 7.0);
    float height = fine * 0.68 + clump * 0.46;
    float a = smoothstep(0.0, 0.16, height - vH * (1.02 + 0.6 * skin) - bare * vH);
    if (a < 0.12) discard;
    float white = smoothstep(0.42, 0.58, vTraits.z + (clump - 0.5) * 0.42 + (fine - 0.5) * 0.12);
    vec3 albedo = mix(mix(vec3(0.0052, 0.0042, 0.0040), vec3(0.0110, 0.0080, 0.0064), m.b), mix(vec3(0.74, 0.66, 0.55), vec3(0.84, 0.81, 0.77), smoothstep(0.2, 0.8, vH)), white);
    vec3 t = normalize(vComb + (vec3(fine, clump, fine * clump) - 0.4) * 0.35);
    vec3 result = fur(albedo, n, t, vTraits.x, mix(mix(0.42, 0.26, white), 1.15, vH) * (mix(0.80, 0.62, white) + mix(0.35, 0.80, white) * clump), white, rim);
    color = vec4(film(result) * a, a);
    return;
  }

  vec3 relief = normalize(vec3(m.rg * 2.0 - 1.0, 1.4));
  float white = smoothstep(0.42, 0.58, vTraits.z);
  vec3 albedo = mix(vec3(0.0035, 0.0032, 0.0038), vec3(0.62, 0.58, 0.53), white);
  albedo = mix(albedo, vec3(0.060, 0.034, 0.034), skin * 0.8);
  vec3 result = fur(albedo, normalize(n + vec3(relief.xy * 0.25, 0.0)), normalize(vComb), vTraits.x, mix(0.75, 0.9, front), white, rim);

  result = mix(result, vec3(0.0052, 0.0044, 0.0050) * (0.5 + 1.6 * noise(vRest * vec3(150.0, 40.0, 40.0))), fold_ * (1.0 - white));
  if (nose > 0.0) {
    float wet = pow(max(dot(n, normalize(KEY + VIEW)), 0.0), 60.0) * 0.55 + pow(max(dot(n, normalize(vec3(0.1, 1.0, 0.8) + VIEW)), 0.0), 22.0) * 0.14;
    float grain = noise(vRest * 420.0);
    result = mix(result, vec3(0.020, 0.016, 0.018) * (1.0 + n.y) * (0.7 + 0.6 * grain) + vec3(0.9, 0.95, 1.0) * wet * (0.6 + 0.4 * grain), nose);
  }
  if (eye > 0.0) {
    // Iris dorado con pupila vertical; se desplaza con la mirada y la córnea brilla fija a la luz
    vec2 g = vec2(vRest.x - side * 0.1185, vRest.y - 0.583) - uGaze * vec2(0.022, 0.014);
    float r = length(g) / 0.056, ang = atan(g.y, g.x);
    float slit = mix(0.12, 0.74, uPupil);
    float pupil = 1.0 - smoothstep(0.86, 1.02, length(g / vec2(0.047 * slit, 0.047 * mix(0.86, 0.90, uPupil))));
    float fibers = noise(vec3(cos(ang) * 14.0, sin(ang) * 14.0, r * 2.5)) * 0.6 + noise(vec3(cos(ang) * 34.0, sin(ang) * 34.0, r * 4.0)) * 0.4;
    vec3 gold = mix(vec3(0.40, 0.47, 0.105), vec3(0.62, 0.56, 0.120), smoothstep(0.25, 0.95, r));
    gold *= 0.55 + 0.85 * fibers;
    gold *= 0.55 + 0.75 * smoothstep(0.045, -0.045, g.y + g.x * -0.4);
    gold *= 1.0 - 0.75 * smoothstep(0.86, 1.12, r);
    vec3 ball = mix(gold * 1.15, vec3(0.002), pupil);
    ball *= mix(0.25, 1.0, smoothstep(0.0, 0.42, upper - q.y)) * mix(0.55, 1.0, smoothstep(0.0, 0.18, q.y - lower));
    vec2 w = (vec2(vRest.x - side * 0.1185, vRest.y - 0.583) - vec2(-0.018, 0.016)) / vec2(0.0105, 0.0125);
    ball += vec3(2.2, 2.1, 2.0) * (1.0 - smoothstep(0.75, 1.0, length(w))) * step(0.12, upper - q.y);
    vec2 w2 = (vec2(vRest.x - side * 0.1185, vRest.y - 0.583) - vec2(0.022, -0.017)) / vec2(0.012, 0.007);
    ball += uSky * 0.35 * (1.0 - smoothstep(0.3, 1.0, length(w2)));
    result = mix(vec3(0.004), ball, eye);
  } else if (around > 0.0) {
    // Borde del párpado, negro y algo húmedo
    float rimLine = front * smoothstep(-0.22, 0.0, open) * step(abs(q.x), 1.12);
    result = mix(result, vec3(0.004) + uSky * 0.012, rimLine);
  }
  // Ojo cerrado: el pliegue del párpado se marca con un filo de luz
result = mix(result, vec3(0.085, 0.074, 0.078), seam * shutEye * 0.8);
  color = vec4(film(result), 1.0);
}
`;

// Cola colgante: tubo con el mismo pelo, se mece desde la base
export const tailVert = `#version 300 es
precision highp float;
layout(location = 0) in vec2 at; // avance 0..1, ángulo
${POSE}
uniform float uShells;
uniform vec3 uTail[20]; // de la base a la punta, en el mundo
out vec3 vRest; out vec3 vNormal; out vec3 vComb; out float vH; out float vT;
vec3 spine(float t) {
  float k = clamp(t, 0.0, 1.0) * 19.0; int i = min(int(k), 18); float f = k - float(i);
  vec3 a = uTail[max(i - 1, 0)], b = uTail[i], c = uTail[i + 1], d = uTail[min(i + 2, 19)];
  return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f) + (t > 1.0 ? (uTail[19] - uTail[18]) * (t - 1.0) * 19.0 : vec3(0.0));
}
void main() {
  float t = at.x, h = float(gl_InstanceID) / uShells;
  vec3 p = spine(t), d = normalize(spine(t + 0.01) - spine(t - 0.01));
  vec3 side = normalize(cross(d, vec3(0.12, 0.35, 1.0))), up = cross(side, d);
  float tip = sqrt(max(1.0 - pow(max(t - 0.955, 0.0) / 0.045, 2.0), 0.0));
  float radius = mix(0.070, 0.078, smoothstep(0.1, 0.6, t)) * mix(1.0, 0.72, smoothstep(0.75, 1.0, t)) * tip;
  vec3 n = normalize((side * cos(at.y) + up * sin(at.y)) * max(tip, 0.05) + d * smoothstep(0.95, 1.0, t));
  float len = mix(0.075, 0.125, smoothstep(0.05, 0.45, t)) * mix(1.0, 0.70, smoothstep(0.86, 1.0, t));
  p += (side * cos(at.y) + up * sin(at.y)) * radius + n * len * h * 0.75 + d * len * h * h * 0.6;
  mat3 frame;
  frame = mat3(1.0);
  vRest = vec3(t * 1.9, cos(at.y) * 0.075, sin(at.y) * 0.075);
  vNormal = frame * n; vComb = frame * normalize(n * (1.0 - 0.75 * h) + d * (0.35 + h)); vH = h; vT = t;
  gl_Position = project(p);
}
`;
export const tailFrag = `#version 300 es
${LIGHT}
in vec3 vRest; in vec3 vNormal; in vec3 vComb; in float vH; in float vT;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal);
  vec3 s = vRest * vec3(0.28, 1.0, 1.0);
  float fine = noise(s * 165.0), clump = noise(s * 42.0 + 3.0), a = 1.0;
  if (vH > 0.0) { a = smoothstep(0.0, 0.16, fine * 0.68 + clump * 0.46 - vH * 1.02); if (a < 0.12) discard; }
  vec3 t = normalize(vComb + (vec3(fine, clump, fine * clump) - 0.4) * 0.35);
  vec3 c = fur(vec3(0.0075, 0.0058, 0.0050), n, t, mix(0.60, 0.95, smoothstep(0.05, 0.35, vT)), mix(0.42, 1.12, vH) * (0.80 + 0.35 * clump), 0.0, 0.45);
  color = vec4(film(c) * a, a);
}
`;

export const whiskerVert = `#version 300 es
precision highp float;
layout(location = 0) in vec2 at;     // lado, avance
layout(location = 1) in vec3 root;
layout(location = 2) in vec3 tip;
layout(location = 3) in vec4 shape;  // caída, grosor, tono, pertenece a la oreja
${POSE}
uniform float uPixel;
uniform float uTwitch;
out float vT; out float vSide; out float vTone;
vec3 along(float t) { vec3 p = mix(root, tip, t); p.y -= shape.x * t * t - uTwitch * 0.03 * t * (1.0 - shape.w); p.z -= abs(tip.x - root.x) * 0.45 * t * t * (1.0 - shape.w); return p; }
void main() {
  mat3 f; vec3 fake = shape.w > 0.5 ? root : vec3(0.0, 0.5, 0.8);
  vec4 a = project(pose(along(at.y), fake, 1.0, f)), b = project(pose(along(at.y + 0.02), fake, 1.0, f));
  vec2 d = normalize((b.xy - a.xy) * uView.zw), n = vec2(-d.y, d.x);
  a.xy += n * at.x * uPixel * shape.y * (1.0 - 0.75 * at.y) / uView.zw;
  a.z -= 0.01;
  vT = at.y; vSide = at.x; vTone = shape.z;
  gl_Position = a;
}
`;
export const whiskerFrag = `#version 300 es
precision highp float;
in float vT; in float vSide; in float vTone;
out vec4 color;
void main() {
  float a = (1.0 - vSide * vSide * 0.6) * mix(0.95, 0.40, vT) * mix(0.9, 1.0, vTone);
  color = vec4(mix(vec3(0.075, 0.062, 0.060), vec3(0.97, 0.96, 0.94), vTone) * a, a);
}
`;

// Collar, placa, ratón, pescado y lengua: mallas simples con la misma luz de la gata
export const propVert = `#version 300 es
precision highp float;
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec3 tint;
layout(location = 3) in float extra;  // collar: cuánto sigue a la cabeza; pescado: 1 si es carne
${POSE}
uniform mat4 uModel;
uniform vec4 uHold;    // punto del cuerpo del que cuelga y cuánto sigue a la cabeza
uniform float uAttach; // 0 suelto en el mundo, 1 pegado al cuello, 2 colgado de uHold
uniform float uShells;
uniform float uPile;   // largo del pelo del ratón
out vec3 vAt; out vec3 vNormal; out vec3 vTint; out float vExtra; out float vH;
void main() {
  vH = float(gl_InstanceID) / max(uShells, 1.0);
  vec3 p = (uModel * vec4(position + normal * uPile * vH * extra, 1.0)).xyz;
  mat3 frame = mat3(1.0), spin = mat3(uModel);
  if (uAttach > 1.5) { vec3 hold = pose(uHold.xyz, uHold.xyz, uHold.w, frame); p = hold + frame * p; }
  else if (uAttach > 0.5) p = pose(p, vec3(0.0, 0.3, 0.0), extra, frame);
  vAt = position; vNormal = frame * spin * normal; vTint = tint; vExtra = extra;
  gl_Position = project(p);
}
`;
export const propFrag = `#version 300 es
${LIGHT}
in vec3 vAt; in vec3 vNormal; in vec3 vTint; in float vExtra; in float vH;
uniform int uKind;     // 0 liso, 1 placa, 2 ratón, 3 pescado
uniform float uGloss;
uniform float uEaten;
uniform sampler2D uTag;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal), albedo = vTint; float a = 1.0, gloss = uGloss, depth = 1.0;
  if (uKind == 1) {
    vec4 t = texture(uTag, vec2(vAt.x / 0.46 + 0.5, 0.5 - vAt.y / 0.23));
    a = smoothstep(0.25, 0.75, t.a); if (a < 0.02) discard;
    albedo = pow(t.rgb / max(t.a, 0.01), vec3(2.2));
    if (n.z < 0.0) n = -n;
  } else if (uKind == 2 && vExtra > 0.0) {
    float tuft = noise(vAt * 300.0) * 0.6 + noise(vAt * 95.0) * 0.5;
    if (vH > 0.0) { a = smoothstep(0.0, 0.2, tuft - vH); if (a < 0.12) discard; }
    depth = mix(0.55, 1.1, vH) * (0.75 + 0.4 * tuft);
  } else if (uKind == 3 && vExtra > 0.1) {
    // A mordiscos: la carne se va desde la cola y queda el espinazo
    float bite = -0.17 + uEaten * 0.29 + (noise(vAt * 60.0) - 0.5) * 0.05 + abs(sin(vAt.y * 45.0)) * 0.018;
    bool gone = uEaten > 0.01 && vAt.x < bite;
    if (gone == (vExtra > 0.5)) discard; // el hueso solo existe donde falta carne
    if (vExtra > 0.5) {
    vec2 g = vec2(vAt.x * 46.0, vAt.y * 52.0); g.x += 0.5 * mod(floor(g.y), 2.0);
    float scale = length(fract(g) - vec2(0.62, 0.5));
    float back = smoothstep(-0.02, 0.05, vAt.y);
    albedo = mix(vec3(0.80, 0.84, 0.86), vec3(0.055, 0.16, 0.27), back) * mix(1.0, 0.62, smoothstep(0.30, 0.62, scale) * step(vAt.x, 0.10));
    }
  }
  float key = clamp(dot(n, KEY) * 0.75 + 0.25, 0.0, 1.0);
  vec3 c = albedo * (vec3(2.6, 2.4, 2.15) * key + mix(vec3(0.46, 0.40, 0.34), uSky, 0.5 + 0.5 * n.y) * 1.1) * depth;
  vec3 shine = uKind == 1 ? albedo * 3.0 : vec3(1.0);
  c += shine * gloss * (pow(max(dot(n, normalize(KEY + VIEW)), 0.0), 42.0) * 1.6 + pow(max(dot(n, normalize(vec3(0.2, 0.9, 0.7) + VIEW)), 0.0), 14.0) * 0.18);
  c += uGlow * max(dot(n, RIM), 0.0) * pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0) * 0.25;
  color = vec4(film(c) * a, a);
}
`;

// Nombre en 3D: paja toquilla tejida sobre letras macizas. Recibe la sombra de la gata como esferas, sin mapa de sombras.
export const letterVert = `#version 300 es
precision highp float;
layout(location = 0) in vec4 position; // x, y y bisel en em; 1 si está atrás
layout(location = 1) in vec4 normal;   // y recorrido por el borde
${POSE}
uniform vec3 uPlace;  // x, línea de base, tamaño del em
uniform vec2 uDepth;  // cara delantera y trasera
out vec3 vAt; out vec3 vNormal; out vec3 vEm;
void main() {
  vAt = vec3(uPlace.xy + position.xy * uPlace.z, mix(uDepth.x + position.z * uPlace.z, uDepth.y, position.w));
  vNormal = normal.xyz;
  vEm = vec3(position.xy, normal.w);
  gl_Position = project(vAt);
}
`;
const SHADE = `
uniform vec4 uBlobs[14]; // centro y radio
// Sombra dirigida (borde más suave cuanto más lejos) y oclusión por cercanía
vec2 shade(vec3 p, vec3 n) {
  float sun = 1.0, near = 1.0;
  for (int i = 0; i < 14; i++) {
    vec3 d = uBlobs[i].xyz - p; float r = uBlobs[i].w, t = dot(d, KEY), l2 = dot(d, d);
    if (r <= 0.0) continue;
    if (t > 0.0) { float soft = 0.03 + t * 0.16; sun *= mix(1.0, smoothstep(r - soft, r + soft, sqrt(max(l2 - t * t, 0.0))), clamp(1.25 - t * 0.35, 0.0, 1.0)); }
    near *= 1.0 - 0.80 * clamp(dot(n, d) / sqrt(l2) + 0.15, 0.0, 1.0) * min(1.0, r * r / l2);
  }
  return vec2(sun, near);
}
`;
export const letterFrag = `#version 300 es
${LIGHT}
in vec3 vAt; in vec3 vNormal; in vec3 vEm;
uniform vec3 uPlace; uniform vec2 uDepth; uniform float uUnder;
out vec4 color;
float hash(float a) { return fract(sin(a * 91.7) * 4375.5); }
void main() {
  vec3 n = normalize(vNormal); bool face = n.z > 0.72; float lip = smoothstep(0.98, 0.80, n.z) * step(0.05, n.z);
  vec3 u, v; vec2 q;
  if (face) { u = vec3(1, 0, 0); v = vec3(0, 1, 0); q = vEm.xy; } else { u = normalize(cross(vec3(0, 0, 1), n)); v = vec3(0, 0, 1); q = vec2(vEm.z, vAt.z / uPlace.z); }
  q *= 25.0;
  vec2 cell = floor(q), f = fract(q); float px = max(fwidth(vAt.x), fwidth(vAt.y)) * 25.0 / uPlace.z, detail = 1.0 - smoothstep(0.35, 0.95, px);
  // Sarga 2/2, como el sombrero fino: cada hebra pasa sobre dos y bajo dos, y el dibujo corre en diagonal
  float turn = mod(cell.x + cell.y, 4.0); bool weft = turn < 2.0;
  vec2 a = weft ? vec2((turn + f.x) * 0.5 - 0.5, f.y - 0.5) : vec2((turn - 2.0 + f.y) * 0.5 - 0.5, f.x - 0.5); // a.x a lo largo, a.y a lo ancho
  float id = weft ? cell.y * 3.1 : cell.x * 7.3 + 40.0;
  float arch = 1.0 - pow(abs(a.x) * 2.0, 4.0), round_ = sqrt(max(1.0 - a.y * a.y * 3.7, 0.0));
  vec2 slope = vec2(sign(a.x) * pow(abs(a.x) * 2.0, 3.0) * 0.75, a.y * 1.7) * detail; if (!weft) slope = slope.yx;
  vec3 m = normalize(n + u * slope.x + v * slope.y);
  float fiber = noise(vec3(a.x * 5.0 + id, a.y * 34.0, id)), tone = hash(id) * 0.5 + fiber * 0.5;
  vec3 straw = mix(vec3(0.46, 0.275, 0.095), vec3(0.82, 0.60, 0.30), mix(0.6, tone, detail));
  float dip = mix(0.78, mix(0.26, 1.0, round_ * (0.55 + 0.45 * arch)), detail);
  float into = smoothstep(uDepth.x - 0.02, uDepth.y, vAt.z);   // 0 en la cara, 1 al fondo
  float top = smoothstep(0.35, 0.8, n.y), wall = face ? 0.0 : 1.0 - top;
  float key = clamp(dot(m, KEY) * 0.95 + 0.05, 0.0, 1.0);
  // Las paredes se tapan la luz entre ellas: oscuras y frías, para que la cara se lea
  key *= mix(1.0, mix(0.24, 0.03, sqrt(into)), wall); float open_ = mix(1.0, mix(0.50, 0.14, into), wall);
  float hood = uUnder * max(top * (0.45 + 0.55 * into), face ? smoothstep(0.62, 0.87, vEm.y) * 0.55 : 0.6); key *= 1.0 - hood * 0.92; open_ *= 1.0 - hood * 0.75;
  float base = smoothstep(-0.02, 0.30, vEm.y) * 0.30 + 0.70;
  vec3 c = straw * (vec3(2.75, 2.45, 2.05) * key * (face ? 1.12 : 0.92) + mix(vec3(0.40, 0.33, 0.30), uSky, 0.5 + 0.5 * m.y) * 0.85 * base * open_) * dip;
  c += vec3(1.0, 0.90, 0.70) * pow(max(dot(m, normalize(KEY + VIEW)), 0.0), 34.0) * 0.16 * dip * (1.0 - wall);
  c += straw * lip * 0.8 * max(n.y * 0.9 - n.x * 0.6, 0.0);
  color = vec4(film(c), 1.0);
}
`;
// Solo la sombra de Negra sobre las letras que tiene cerca: oscurece el nombre ya dibujado en el lienzo de atrás
export const shadowFrag = `#version 300 es
precision highp float;
const vec3 KEY = normalize(vec3(-0.62, 0.62, 0.60));
${SHADE}
in vec3 vAt; in vec3 vNormal; in vec3 vEm;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal); vec2 s = shade(vAt, n);
  float lit = clamp(dot(n, KEY) * 1.4, 0.0, 0.82), dark = 1.0 - pow(mix(s.y, s.x * mix(0.6, 1.0, s.y), lit), 0.62);
  if (dark < 0.01) discard;
  color = vec4(vec3(0.050, 0.026, 0.022) * dark, dark);
}
`;
export const floorVert = `#version 300 es
precision highp float;
layout(location = 0) in vec2 at;
${POSE}
uniform vec4 uRow; // x inicial, x final, altura de la base
uniform vec2 uDepth;
out vec2 vAt;
void main() { vAt = vec2(mix(uRow.x - 1.6, uRow.y + 1.6, at.x), mix(uDepth.y - 1.8, uDepth.x + 0.8, at.y)); gl_Position = project(vec3(vAt.x, uRow.z, vAt.y)); gl_Position.z = 0.98; }
`;
export const floorFrag = `#version 300 es
precision highp float;
in vec2 vAt; uniform vec4 uRow; uniform vec2 uDepth;
out vec4 color;
float edge(float a, float b, float v, float s) { return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v)); }
void main() {
  // Sombra del bloque de letras: contacto oscuro y una penumbra que se va hacia la derecha
  float contact = edge(uRow.x - 0.02, uRow.y + 0.04, vAt.x, 0.14) * edge(uDepth.y, uDepth.x + 0.05, vAt.y, 0.13), fallen = edge(uRow.x + 0.30, uRow.y + 0.75, vAt.x, 0.50) * edge(uDepth.y - 0.9, uDepth.x - 0.15, vAt.y, 0.55) * (1.0 - smoothstep(uDepth.x - 0.10, uDepth.x + 0.16, vAt.y));
  color = vec4(vec3(0.045, 0.050, 0.17), 1.0) * (1.0 - (1.0 - contact * 0.55) * (1.0 - fallen * 0.40));
}
`;
export const cordVert = `#version 300 es
precision highp float;
layout(location = 0) in vec2 at; // lado, avance
${POSE}
uniform vec3 uCord[12];
out float vSide; out float vT;
vec3 path(float t) { float k = clamp(t, 0.0, 1.0) * 11.0; int i = min(int(k), 10); float f = k - float(i); vec3 a = uCord[max(i - 1, 0)], b = uCord[i], c = uCord[i + 1], d = uCord[min(i + 2, 11)]; return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f); }
void main() {
  vec4 a = project(path(at.y - 0.01)), b = project(path(at.y + 0.01)), p = project(path(at.y));
  vec2 d = normalize((b.xy - a.xy) * uView.zw + 1e-5);
  p.xy += vec2(-d.y, d.x) * at.x * 0.0095 / uView.zw;
  vSide = at.x; vT = at.y; gl_Position = p;
}
`;
export const cordFrag = `#version 300 es
precision highp float;
in float vSide; in float vT;
out vec4 color;
void main() { float twist = 0.72 + 0.28 * sin(vT * 420.0 + vSide * 2.2), a = 1.0 - smoothstep(1.0 - fwidth(vSide) * 1.2, 1.0, abs(vSide)); color = vec4(vec3(0.98, 0.93, 0.82) * twist * (1.0 - 0.45 * vSide * vSide) * a, a); }
`;
