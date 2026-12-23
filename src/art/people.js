/* The twelve people of the salon, drawn in code (the "רטרו חם" look). A player's look is a number, 0 to 11.
   person(i, pose) returns the inside of an <svg> <g>: x 0 is the middle of the body, y 0 is the seat line, the head is above.
   Poses: "" (sitting, hands together), "table" (hands are on the table, drawn by the screen), "yes", "no", "talk". */

export const INK = "#3B2318", CLAY = "#C65A3E", MUSTARD = "#E6AC45", CREAM = "#F5E6C9", PAPER = "#FFFAEE";
export const PETROL = "#1F4F55", SAGE = "#A9BF9A", SAGE_LIGHT = "#B9CBAA", CLAY_DARK = "#A8452F", CARD_RED = "#B4362A";
const K = INK, R = CLAY, Y = MUSTARD, C = CREAM, P = PAPER, T = PETROL, G4 = SAGE, CRED = CARD_RED;
const S1 = "#F0BC98", S2 = "#CB8E62", S3 = "#915A3C", KR = "#B9AD98"; // skins, and grey hair
const SHADE = { [S1]: "#E19A76", [S2]: "#B27148", [S3]: "#77432B" };
const cloth = (n) => `url(#s${n})`; // the patterned fabrics, see FABRICS in scenes.js

// shirt, skin, hair, woman, what is on the body (collar, tie, necklace)
const WHO = [[cloth(0),S1,K,1,""],
  [T,S1,"#B4512F",1,`<rect x="-17" y="-140" width="34" height="25" rx="4" fill="${T}"/><path d="M-17-126H17" stroke="${C}" stroke-opacity=".35" stroke-width="2"/><path d="M-26-117L0-72L26-117" stroke="${Y}" stroke-width="4" fill="none"/><circle cx="0" cy="-60" r="13" fill="${Y}"/><circle cx="0" cy="-60" r="5" fill="${R}"/>`],
  [cloth(2),S3,K,1,""],
  [Y,S1,K,0,`<path d="M-44-114H-30V14H-44zM30-114H44V14H30z" fill="${K}"/><path d="M-24-124L0-100L24-124L16-86L0-100L-16-86z" fill="${C}"/>`],
  [K,S3,K,0,`<path d="M-26-123L0-30L26-123z" fill="${C}"/><path d="M-7-116H7L10-62L0-42L-10-62z" fill="${G4}"/><path d="M-26-123L-34-84L0-30L34-84L26-123L0-34z" fill="#5A392A"/>`],
  [C,S1,KR,1,`<path d="M-26-124L0-74L26-124L34-92L0-58L-34-92z" fill="${G4}"/><circle cx="0" cy="-34" r="5" fill="${K}"/><circle cx="0" cy="-10" r="5" fill="${K}"/>`],
  [cloth(6),S2,K,1,""],
  [C,S1,K,0,`<path d="M-62-104L-22-122L-6-40V14H-70zM62-104L22-122L6-40V14H70z" fill="${K}"/><path d="M-22-122L-40-92L-26-84L-32-74L-6-40zM22-122L40-92L26-84L32-74L6-40z" fill="${Y}"/>`],
  [cloth(8),S2,K,1,""],
  [G4,S3,K,0,`<rect x="-18" y="-142" width="36" height="26" rx="5" fill="${G4}"/><path d="M-18-129H18" stroke="${K}" stroke-opacity=".5" stroke-width="2.5"/>`],
  [cloth(10),S1,"#C4623B",1,""],
  [cloth(11),S1,"#D99A3E",0,""]];
export const PEOPLE = WHO.length;
export const skinOf = (i) => WHO[((i % PEOPLE) + PEOPLE) % PEOPLE][1];
// hair behind the head, and hair, hats, beards and glasses in front of it
const BACK = {0:(h) => `<path d="M-47-148V-218A47 46 0 0 1 47-218V-148H28V-200H-28V-148z" fill="${h}"/>`,2:(h) => `<circle cx="0" cy="-212" r="60" fill="${h}"/>`,8:(h) => `<path d="M-42-84V-222A42 40 0 0 1 42-222V-84H22V-200H-22V-84z" fill="${h}"/>`,10:(h) => [[-38, -170],[-42, -202],[-30, -234],[0, -248],[30, -234],[42, -202],[38, -170]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="21" fill="${h}"/>`).join(""),6:(h) => `<path d="M-40-140V-240H40V-140H26V-200H-26V-140z" fill="${h}"/>`};
const FRONT = {0:(h) => `<path d="M-34-250H34V-219H-34z" fill="${h}"/><circle cx="-39" cy="-140" r="8" fill="${R}"/><circle cx="39" cy="-140" r="8" fill="${R}"/>`,
1:(h) => `<circle cx="0" cy="-268" r="16" fill="${h}"/><path d="M-37-196V-222A37 34 0 0 1 37-222V-196L30-206V-222Q0-222-16-240Q-20-222-30-216V-206z" fill="${h}"/>`,
2:(h) => `<path d="M-32-244H32V-226L0-236L-32-226z" fill="${h}"/><path d="M-42-172L-32-148H-52zM42-172L52-148H32z" fill="${Y}"/>`,
3:(h) => `<path d="M-35-204V-240L-20-266H42L35-240V-204L28-228H-24z" fill="${h}"/><path d="M-33-196L-22-180H22L33-196V-168L14-140H-14L-33-168z" fill="${h}"/>`,
4:(h) => `<path d="M-36-210V-260Q-36-270-26-270H26Q36-270 36-260V-210L28-232H-28z" fill="${h}"/><path d="M-30-213H-3V-203Q-4-190-16-190Q-28-190-30-203zM3-213H30V-203Q28-190 16-190Q4-190 3-203z" fill="${Y}" fill-opacity=".28" stroke="${K}" stroke-width="4"/>`,
5:(h) => `<path d="M-40-172V-226Q-40-258-4-258H20Q42-258 42-222V-190L33-200V-226H4L-28-206V-172z" fill="${h}"/><path d="M-30-216H-4V-196H-30zM4-216H30V-196H4zM-4-208H4" fill="none" stroke="${CRED}" stroke-width="5"/>`,
6:(h) => `<path d="M-33-242H33V-220L-10-226L-33-206z" fill="${h}"/><path d="M-46-234Q-50-268 6-268Q56-266 50-238z" fill="${Y}"/><path d="M6-268V-278" stroke="${Y}" stroke-width="6"/>`,
7:(h) => `<path d="M-33-228V-198H-28V-228zM33-228V-198H28V-228z" fill="${h}"/><path d="M-60-230H60V-222H-60z" fill="${K}"/><path d="M-36-230L-30-270Q0-260 30-270L36-230z" fill="${K}"/><path d="M-36-240H36V-230H-36z" fill="${Y}"/><path d="M-20-166L0-176L20-166L16-160H-16z" fill="${h}"/>`,
8:(h) => `<path d="M-33-244H33V-206L0-240L-33-206z" fill="${h}"/><path d="M-41-232Q0-256 41-232" stroke="${Y}" stroke-width="9" fill="none"/>`,
9:(h) => `<path d="M-33-204L-24-184H24L33-204V-168L14-140H-14L-33-168z" fill="${h}"/>`,
10:(h) => `<path d="M-32-244H32V-218Q16-236 0-220Q-16-236-32-218z" fill="${h}"/>`,
11:(h) => `<path d="M-36-204V-236Q-36-262-8-262H38V-236L35-204L30-228H-14L-29-216z" fill="${h}"/><path d="M-19-164L0-174L19-164L14-159H-14z" fill="${h}"/>`};
const LEGS = [T, K, K, K, K, T, K, "#5A392A", T, K, K, T];
const GLANCE = [-3, 3, -2, 3, -3, 2, -3, 3, 2, -2, 3, -3];
const BROW = { 1: "#8E3C22", 5: "#8C8070", 10: "#98452A", 11: "#A06C25" };
const LINE = `stroke="${K}" stroke-width="2.4" stroke-linejoin="round"`;

const cache = {};
export function person(i, pose = "") {
  const n = ((i % PEOPLE) + PEOPLE) % PEOPLE;
  const key = `${n}|${pose}`;
  return cache[key] || (cache[key] = draw(n, pose));
}

function draw(i, pose) {
  const [shirt, skin, hair, woman, extra] = WHO[i];
  const sh = shirt, sk = skin, sd = SHADE[skin], w = !!woman, beard = i === 3 || i === 9, bald = i === 9;
  const face = w ? "M-33-226Q-33-243-18-243H18Q33-243 33-226V-190Q32-150 0-144Q-32-150-33-190z" : "M-34-226Q-34-244-18-244H18Q34-244 34-226V-184Q33-160 15-146Q0-139-15-146Q-33-160-34-184z";
  const side = w ? "M22-240Q33-238 33-226V-190Q32-150 0-144Q17-156 17-174Q14-186 23-198Q17-222 22-240z" : "M23-241Q34-238 34-226V-184Q33-160 15-146Q8-142 0-142Q17-156 18-174Q14-186 24-198Q18-222 23-241z";
  const top = bald ? `<path d="M-34-242Q-32-264 0-264Q32-264 34-242z" fill="${sk}"/><path d="M-34-206V-242Q-32-264 0-264Q32-264 34-242V-206" fill="none" ${LINE}/><rect x="-32" y="-245" width="64" height="8" fill="${sk}"/>` : "";
  const ears = w ? "" : `<path d="M-33-206Q-44-208-42-194Q-40-184-33-186zM33-206Q44-208 42-194Q40-184 33-186z" fill="${sk}" ${LINE}/>`;
  let o = BACK[i] ? BACK[i](hair) : "";
  o +=`<path d="M-62-6H-4L-12 92H-42zM62-6H4L12 92H42z" fill="${LEGS[i]}"/><path d="M-42 90H-12V102H-42zM42 90H12V102H42z" fill="${[Y, G4, C][i % 3]}"/><path d="M-66 116Q-64 102-44 100H-12V116zM66 116Q64 102 44 100H12V116z" fill="${K}"/>`;
  o +=`<path d="M-13-160H13V-116Q0-104-13-116z" fill="${sk}"/><path d="M-13-146Q4-140 13-150V-116Q4-122-13-134z" fill="${sd}"/><path d="M-70 14L-63-94Q-61-106-50-110L-22-122Q0-104 22-122L50-110Q61-106 63-94L70 14z" fill="${sh}" ${LINE}/>${extra}`;
  const dx = GLANCE[i];
  const eye = (a, m) => `<path d="M${a - 11}-201Q${a - 2 * m}-213 ${a + 11}-202Q${a}-192 ${a - 11}-201z" fill="${P}"/><circle cx="${a + dx}" cy="-202" r="5" fill="${K}"/><circle cx="${a + dx + 1.6}" cy="-204" r="1.5" fill="${P}"/><path d="M${a - 12}-200Q${a - 2 * m}-214 ${a + 12}-202" stroke="${K}" stroke-width="3.2" fill="none" stroke-linecap="round"/>${w ? `<path d="M${a + 11 * m}-202l${6 * m}-5" stroke="${K}" stroke-width="3" stroke-linecap="round"/>` : ""}`;
  const up = pose === "yes" || pose === "no" ? -3 : 0;
  const brow = [0, 4, 8].includes(i) ? "" : `<path d="M-28${-216 + up}Q-18${-224 + up}-7${-219 + up}M28${-217 + up}Q18${-226 + up} 7${-220 + up}" stroke="${BROW[i] || K}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`;
  const nose = `<path d="M-3-198Q-3-188-8-181Q-7-176 2-177" stroke="${K}" stroke-opacity=".75" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const lip = skin === S3 ? "#B8503F" : "#A93F31";
  let mouth = w
    ? `<path d="M-13-166Q-6-172 0-168Q6-172 13-167Q3-154-13-166z" fill="${lip}"/><path d="M-14-167Q0-161 14-168" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : i === 7 || i === 11
      ? `<path d="M-9-157Q1-151 10-158" stroke="${K}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
      : `<path d="M-11-163Q2-154 13-166" stroke="${beard ? C : K}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  const arm = (d) => `<path d="${d}" stroke="${K}" stroke-width="29" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="${shirt}" stroke-width="25" fill="none" stroke-linejoin="round"/>`;
  let a = "";
  if (pose === "yes") {
    a = arm("M-52-94L-90-164L-71-236") + arm("M52-94L90-164L71-236") + `<path d="M-84-232Q-90-262-76-270Q-58-276-57-254L-59-234zM84-232Q90-262 76-270Q58-276 57-254L59-234z" fill="${skin}" ${LINE}/>`;
    mouth = `<path d="M-16-173Q0-168 16-173Q13-151 0-151Q-13-151-16-173z" fill="#7C2A22"/><path d="M-13-171Q0-167 13-171L11-165Q0-162-11-165z" fill="${P}"/>`;
  } else if (pose === "no") {
    a = arm("M-52-94L-86-154L-52-212") + arm("M52-94L86-154L52-212") + `<path d="M-66-208Q-58-238-36-250Q-24-246-32-232L-44-204zM66-208Q58-238 36-250Q24-246 32-232L44-204z" fill="${skin}" ${LINE}/>`;
    mouth = `<ellipse cx="1" cy="-161" rx="6.5" ry="7.5" fill="${beard ? C : "#7C2A22"}"/>`;
  } else if (pose === "talk") {
    a = arm("M-52-94L-96-92L-100-150") + arm("M52-94L96-92L100-150") + [-1, 1].map((e) => `<path d="M${e * 100 - 14}-150Q${e * 100 - 18}-178 ${e * 100}-184Q${e * 100 + 18}-178 ${e * 100 + 14}-150z" fill="${skin}" ${LINE}/>`).join("");
    mouth = `<path d="M-10-168Q0-164 11-168Q9-152 0-152Q-9-152-10-168z" fill="#7C2A22"/>`;
  } else if (pose !== "table") {
    const dark = shirt === K || shirt === T || i === 7;
    a = `<path d="M-50-82Q-60-30-44-12L-18-10M50-82Q60-30 44-12L18-10" stroke="${dark ? C : K}" stroke-opacity="${dark ? 0.45 : 0.55}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-26-16Q-12-24 0-18Q12-24 26-16Q28 0 14 8H-14Q-28 0-26-16z" fill="${skin}" ${LINE}/><path d="M0-18Q-3-6 2 6" stroke="${K}" stroke-opacity=".6" stroke-width="2.4" fill="none"/>`;
  }
  const outline = w ? "M-33-208V-190Q-32-150 0-144Q32-150 33-190V-208" : "M-34-208V-184Q-33-160-15-146Q0-139 15-146Q33-160 34-184V-208";
  const head = `${ears}<path d="${face}" fill="${skin}"/>${top}<path d="${side}" fill="${sd}"/><path d="${outline}" fill="none" ${LINE}/>`;
  return `${o}${head}${nose}${eye(-15, -1)}${eye(16, 1)}${brow}${beard ? "" : mouth}${FRONT[i](hair)}${beard ? mouth : ""}${a}`;
}
