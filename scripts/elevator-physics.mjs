// Space elevator ascent: the numbers first, the picture second.
//
// "分毫不差" is only meaningful against a model someone can check, so this file is the
// model. The stage receives the altitude this computes - it does not invent its own -
// which means the sky in frame 137 is dark for exactly the reason frame 137 is at 228 km.
//
// Sources are the ones anyone can re-derive:
//   equatorial radius      R = 6378.137 km        (WGS-84)
//   standard gravity       g0 = 9.80665 m/s^2
//   geopotential mu        mu = 398600.4418 km^3/s^2
//   Earth rotation         omega = 7.292115e-5 rad/s
//   geostationary radius   r = (mu/omega^2)^(1/3) = 42164.17 km  => h = 35786.03 km
//   scale height           H = 8.5 km (isothermal approximation, good to ~1% below 100 km)

export const R = 6378.137e3;          // m
export const G0 = 9.80665;            // m/s^2
export const MU = 3.986004418e14;     // m^3/s^2
export const OMEGA = 7.2921159e-5;    // rad/s
export const H_SCALE = 8.5e3;         // m
export const GEO_ALT = (MU / OMEGA ** 2) ** (1 / 3) - R;   // 35 786 055 m

/** A cargo climber, not the film's car: 200 km/h is the number real proposals quote. */
export const SPEED = 200e3 / 3600;    // 55.5556 m/s

export const gravity = (h) => (MU / (R + h) ** 2);
/** Weight a passenger would feel: gravity minus the centrifugal pull of the rotation. */
export const effectiveGravity = (h) => gravity(h) - OMEGA ** 2 * (R + h);
/** Isothermal barometric law against sea-level density. */
export const density = (h) => 1.225 * Math.exp(-h / H_SCALE);
export const pressure = (h) => 101325 * Math.exp(-h / H_SCALE);
/** Distance to the horizon from that altitude - this is what you actually see shrink. */
export const horizon = (h) => Math.sqrt(2 * R * h + h * h) / 1000;
/** Angular radius of Earth as seen from altitude h, in degrees. */
export const earthAngularRadius = (h) => (Math.asin(R / (R + h)) * 180) / Math.PI;
/** Sky brightness proxy: the air column above you, relative to sea level. */
export const skyFactor = (h) => Math.exp(-h / H_SCALE);

export const altitudeAt = (seconds) => SPEED * seconds;
export const timeTo = (meters) => meters / SPEED;

/** Named layers, so the shot can say where it is instead of guessing. */
export const LAYERS = [
  { name: "对流层", from: 0, to: 12e3 },
  { name: "平流层", from: 12e3, to: 50e3 },
  { name: "中间层", from: 50e3, to: 85e3 },
  { name: "热层", from: 85e3, to: 600e3 },
  { name: "外逸层", from: 600e3, to: Infinity },
];
export const layerOf = (h) => LAYERS.find((l) => h >= l.from && h < l.to)?.name ?? "外逸层";

export function hms(seconds) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), rest = s % 60;
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h ${m}m`;
  return h ? `${h}h ${m}m ${rest}s` : `${m}m ${rest}s`;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("elevator-physics.mjs")) {
  console.log(`R=${R / 1000} km  g0=${G0}  GEO altitude=${(GEO_ALT / 1000).toFixed(2)} km`);
  console.log(`climber ${(SPEED * 3.6).toFixed(1)} km/h -> GEO in ${hms(GEO_ALT / SPEED)}\n`);
  const rows = [0, 100, 500, 1e3, 2e3, 5e3, 10e3, 12e3, 30e3, 50e3, 85e3, 100e3, 400e3, 600e3, 3000e3, 20e6, GEO_ALT];
  console.log("altitude(km)   time        g(m/s²)  g_eff   rho(kg/m³)  p(hPa)   horizon(km)  Earth°  sky");
  for (const h of rows) {
    console.log(
      [
        (h / 1000).toFixed(0).padStart(9),
        hms(h / SPEED).padStart(10),
        gravity(h).toFixed(4).padStart(7),
        effectiveGravity(h).toFixed(4).padStart(7),
        density(h).toExponential(2).padStart(11),
        (pressure(h) / 100).toFixed(3).padStart(8),
        horizon(h).toFixed(0).padStart(11),
        earthAngularRadius(h).toFixed(1).padStart(7),
        skyFactor(h).toFixed(3).padStart(6),
      ].join("  "),
    );
  }
}
