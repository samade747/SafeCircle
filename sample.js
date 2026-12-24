import { make, member, log } from "./engine.js";
export function sample() {
  const c = make("me", "Maya", "My family"),
    t = Date.now();
  for (let [id, name, pic, place, lat, lng, battery, color, age] of [
    ["me", "Maya", 32, "Home", 37.78, -122.427, 92, "#4459ee", 0],
    ["b", "Daniel", 12, "At work", 37.786, -122.409, 74, "#158b67", 1],
    ["c", "Sofia", 47, "School", 37.772, -122.414, 83, "#9749da", 2],
    ["d", "James", 60, "Riverside Park", 37.786, -122.434, 46, "#ec822e", 4],
  ]) {
    c.members[id] = {
      ...member(name),
      pic,
      place,
      battery,
      color,
      seen: t - age * 60000,
      pos: { lat, lng, at: t - age * 60000, accuracy: 15 },
    };
  }
  log(c, "Daniel arrived at work", t - 37 * 60000);
  log(c, "Sofia entered School", t - 25 * 60000);
  log(c, "James checked in at Riverside Park", t - 4 * 60000);
  return c;
}
export function town() {
  let blocks = "";
  for (let i = -5; i < 26; i++)
    for (let j = -6; j < 30; j++) {
      let x = i * 68,
        y = j * 39;
      blocks +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="62" height="33" fill="' +
        ((i * j) % 9 === 2 ? "#c7e8c2" : (i + j) % 4 ? "#ebeae6" : "#e5e6e3") +
        '" rx="3"/>';
      for (let k = 0; k < 4; k++)
        blocks +=
          '<rect x="' +
          (x + 4 + k * 14) +
          '" y="' +
          (y + 4) +
          '" width="10" height="' +
          (10 + (Math.abs(i + j + k) % 12)) +
          '" rx="1" fill="#dadbd9" opacity=".57"/>';
    }
  let paths = [
    "M0 270L1200 60",
    "M0 630L1200 420",
    "M0 475L1200 266",
    "M345 0L490 850",
    "M676 0L826 850",
    "M0 60Q300 500 555 510T1200 734",
    "M900 0L920 305Q935 440 790 558L300 950",
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850"><rect width="1200" height="850" fill="white"/><g transform="rotate(-10 600 425)">${blocks}</g>
 <path fill="#b1dfaf" d="M0 0H445L472 186L315 315L171 342L0 379ZM815 473l126 -22 22 116 -127 21zM301 629l128 -22 15 90 -128 22z"/>
 <path d="M60 200Q200 50 325 160T280 270T310 90M836 510L946 542M405 120L298 318" fill="none" stroke="#e4f3d4" stroke-width="5"/>
 <path d="M-30 430Q158 412 192 585T515 860M1070 -20Q920 185 1070 375T1080 920" stroke="#9dd5f9" stroke-width="108" fill="none"/>
 ${paths.map((d, i) => `<path d="${d}" stroke="#d5d4cf" stroke-width="15" fill="none"/><path d="${d}" stroke="${i > 4 ? "#ffdf9d" : "white"}" stroke-width="12" fill="none"/>`).join("")}
 <g font-family="Arial,sans-serif" text-anchor="middle" fill="#686f7a" font-size="13" stroke="white" stroke-width="3" paint-order="stroke">
 <text x="336" y="233" fill="#32855a" stroke="#d9f2d0">Riverside Park</text><text x="595" y="291" letter-spacing="2" font-size="16">NORTH HILL</text><text x="384" y="561" letter-spacing="2" font-size="16">WEST END</text><text x="858" y="521" fill="#418455">Oak Park</text><text x="604" y="465" letter-spacing="2" font-size="16">BROOKFIELD</text>
 <text transform="translate(640 363) rotate(-10)">Madison Street</text><text transform="translate(548 534) rotate(-10)">Park Avenue</text><text transform="translate(740 355) rotate(80)">5th Avenue</text><text transform="translate(330 412) rotate(-10)">West Street</text><text transform="translate(813 277) rotate(-10)">Union Road</text><text transform="translate(526 202) rotate(-10)">North Avenue</text><text transform="translate(895 660) rotate(30)">Franklin Street</text><text x="524" y="698">South Market</text>
 </g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
