export const SHELLS = 22;

// Postura: la cabeza gira desde el cuello, el cuerpo respira y las orejas reaccionan
const POSE = `
uniform vec3 uHead;    // giro, inclinación, ladeo
uniform vec2 uEars;    // cuánto se echan atrás, izquierda y derecha
uniform float uBreath;
uniform float uBody;   // giro del cuerpo entero
uniform vec4 uView;    // centro x, centro y, medio ancho, medio alto
uniform float uCrouch; // 0 sentada, 1 echada
uniform vec3 uPawL;    // pata delantera: hombro, codo, hacia afuera
uniform vec3 uPawR;
uniform vec3 uMove;    // salto y desplazamiento
const float FLOOR = -0.945;
const vec3 NECK = vec3(0.0, 0.26, 0.30);
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }
// Al echarse, el torso baja hacia el suelo y el pecho se adelanta; la cabeza no se deforma
vec3 sink(vec3 p) {
  float h = max(p.y - FLOOR, 0.0);
  p.xz *= 1.0 + 0.10 * uCrouch * smoothstep(0.0, 0.3, h) * (1.0 - smoothstep(0.6, 1.2, h));
  // La cadera casi no se aplasta: baja el pecho, no el trasero
  float hip = (1.0 - smoothstep(-0.25, 0.40, p.z)) * (1.0 - smoothstep(-0.70, 0.25, p.y));
  p.y -= h * mix(0.52, 0.30, hip) * uCrouch;
  p.z += uCrouch * 0.20 * smoothstep(0.0, 1.1, h);
  return p;
}
vec3 pose(vec3 p, vec3 rest, float head, out mat3 frame) {
  float side = rest.x < 0.0 ? uEars.x : uEars.y;
  float ear = smoothstep(0.72, 0.92, rest.y) * smoothstep(0.08, 0.15, abs(rest.x));
  p += vec3(sign(rest.x) * 0.05, -0.035, -0.07) * side * ear;
  p.xz += normalize(rest.xz + 1e-4) * uBreath * 0.010 * smoothstep(-0.6, -0.1, rest.y) * (1.0 - head);
  mat3 turn = ry(uHead.x * head) * rx(uHead.y * head) * rz(uHead.z * head);
  vec3 drop = sink(NECK) - NECK;
  // Patas delanteras: sueltas del torso por debajo del pecho, se doblan en hombro y codo
  float leg = (1.0 - smoothstep(-0.44, -0.20, rest.y)) * smoothstep(0.16, 0.22, rest.z)
    * max(smoothstep(0.02, 0.08, abs(rest.x)), 1.0 - smoothstep(-0.60, -0.52, rest.y));
  if (leg > 0.0) {
    vec3 paw = rest.x < 0.0 ? uPawL : uPawR, shoulder = vec3(sign(rest.x) * 0.19, -0.30, 0.36), elbow = vec3(sign(rest.x) * 0.17, -0.60, 0.40);
    mat3 fore = rx(-paw.y * (1.0 - smoothstep(-0.72, -0.52, rest.y)));
    mat3 arm = rz(paw.z * sign(rest.x) * leg) * rx(-paw.x * leg);
    vec3 q = shoulder + arm * (elbow + fore * (p - elbow) - shoulder);
    p = mix(sink(p), q - shoulder + sink(shoulder), leg);
    turn = arm * fore;
  } else p = mix(sink(p), NECK + turn * (p - NECK) + drop, head);
  p.y += uBreath * 0.004 * head;
  mat3 body = ry(uBody);
  frame = body * turn;
  return body * p + uMove;
}
const float CAMERA = 9.0;
vec4 project(vec3 p) {
  // Cámara apenas por encima: se ve que está sentada sobre las letras
  p.y += p.z * -0.075;
  vec2 v = (p.xy - uView.xy) * (CAMERA / (CAMERA - p.z)) / uView.zw;
  return vec4(v, -p.z / 4.0, 1.0);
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
  c += uSky * strand(t, normalize(vec3(0.1, 1.0, 0.3)), 12.0) * clamp(n.y * 0.6 + 0.4, 0.0, 1.0) * ao * depth * 0.016 * gloss;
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
out vec3 vRest; out vec3 vNormal; out vec3 vComb; out vec4 vTraits; out vec2 vUv; out float vH; out mat3 vFrame; out vec3 vCombRest;
void main() {
  float h = float(gl_InstanceID) / uShells;
  vec3 rest = position * 1.024;
  float len = traits.y * 0.12;
  vec3 p = rest + normal * len * h * 0.72 + (comb + vec3(0.0, -0.35, 0.0) * (1.0 - traits.w)) * len * h * h * 0.85;
  p = pose(p, rest, traits.w, vFrame);
  vRest = rest; vNormal = vFrame * normal; vComb = vFrame * normalize(normal * (1.0 - 0.75 * h) + comb * (0.35 + h));
  vCombRest = comb; vTraits = traits; vUv = uv; vH = h;
  gl_Position = project(p);
}
`;

export const catFrag = `#version 300 es
${LIGHT}
in vec3 vRest; in vec3 vNormal; in vec3 vComb; in vec4 vTraits; in vec2 vUv; in float vH; in mat3 vFrame; in vec3 vCombRest;
uniform sampler2D uMap;   // normal xy, luminancia
uniform sampler2D uSkin;  // oreja por dentro y nariz
uniform vec2 uGaze;
uniform vec2 uLids;       // párpado izquierdo y derecho, 0 abierto
uniform float uPupil;
out vec4 color;

void main() {
  vec3 n = normalize(vNormal);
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

  vec3 m = texture(uMap, vUv).rgb;
  // La base de la cola mira al cielo: sin esto se ve gris
  float rim = mix(1.0, 0.18, smoothstep(-0.42, -0.62, vRest.y) * max(smoothstep(-0.35, -0.6, vRest.z), smoothstep(0.30, 0.36, vRest.x)));
  float skin = texture(uSkin, vUv).r * smoothstep(0.66, 0.72, vRest.y) * smoothstep(0.0, 0.3, normalize(vNormal * mat3(1.0)).z);

  if (vH > 0.0) {
    float bare = max(max(around, nose), 0.0);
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
  color = vec4(film(result), 1.0);
}
`;

// Cola colgante: tubo con el mismo pelo, se mece desde la base
export const tailVert = `#version 300 es
precision highp float;
layout(location = 0) in vec2 at; // avance 0..1, ángulo
${POSE}
uniform float uShells;
uniform vec4 uTail; // fase, amplitud, curva de la punta, recogida alrededor del cuerpo
out vec3 vRest; out vec3 vNormal; out vec3 vComb; out float vH; out float vT;
vec3 spine(float t) {
  vec3 a = vec3(0.335, -0.835, -0.34), b = vec3(0.440, -0.800, 0.02), c = vec3(0.500, -0.835, 0.27);
  if (t < 0.30) { float u = t / 0.30; return mix(mix(a, b, u), mix(b, c, u), u); }
  float u = (t - 0.30) / 0.70, l = u * 0.74, ring = 0.50 + u * 1.75;
  vec3 wrapped = vec3(cos(ring) * 0.57, FLOOR + 0.095 + 0.03 * sin(uTail.x + u * 2.0) * u, sin(ring) * 0.60);
  float swing = sin(uTail.x - u * 1.3) * uTail.y * u * u;
  float curl = uTail.z * u * u * u;
  // Pasa el borde de la letra con una curva y cae por su peso
  float over = 1.0 - exp(-u * 6.0);
  vec3 hanging = c + vec3(swing + curl * 0.27, -l * over + 0.045 * sin(min(u * 7.0, 3.1416)) + curl * 0.20, 0.10 * over + curl * 0.04);
  return mix(hanging, mix(c, wrapped, smoothstep(0.0, 0.18, u)), uTail.w);
}
void main() {
  float t = at.x, h = float(gl_InstanceID) / uShells;
  vec3 p = spine(t), d = normalize(spine(t + 0.01) - spine(t - 0.01));
  vec3 side = normalize(cross(d, vec3(0.0, 0.3, 1.0))), up = cross(side, d);
  float tip = sqrt(max(1.0 - pow(max(t - 0.955, 0.0) / 0.045, 2.0), 0.0));
  float radius = mix(0.066, 0.080, smoothstep(0.1, 0.6, t)) * tip;
  vec3 n = normalize((side * cos(at.y) + up * sin(at.y)) * max(tip, 0.05) + d * smoothstep(0.95, 1.0, t));
  float len = mix(0.055, 0.125, smoothstep(0.12, 0.5, t)) * mix(1.0, 0.62, smoothstep(0.86, 1.0, t));
  p += (side * cos(at.y) + up * sin(at.y)) * radius + n * len * h * 0.75 + d * len * h * h * 0.6;
  mat3 frame;
  p = pose(p, vec3(0.3, -0.9, 0.0), 0.0, frame);
  vRest = vec3(t * 1.3, cos(at.y) * 0.075, sin(at.y) * 0.075);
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
  vec3 c = fur(vec3(0.0075, 0.0058, 0.0050), n, t, mix(0.45, 0.95, smoothstep(0.05, 0.35, vT)), mix(0.42, 1.12, vH) * (0.80 + 0.35 * clump), 0.0, 0.45);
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
    if (t.a < 0.5) discard;
    albedo = pow(t.rgb, vec3(2.2));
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
