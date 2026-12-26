// Puts the riddle of the day, written in the form of the "Daily riddle" workflow, into public/daily/riddles.json.
// Everything arrives as environment variables, so nothing that is typed in the form is ever run as a command.
import fs from "node:fs";

const FILE = "public/daily/riddles.json";
const KEEP = 30; // how many riddles stay in the file
const env = (k) => (process.env[k] || "").replace(/\s+/g, " ").trim();
const say = (text) => { console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n\n`); };
const out = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const stop = (text) => { say(`## החידה לא עלתה\n\n${text}`); process.exit(1); };

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
let date = today;
const typed = env("DATE");
if (typed) { // 25.12, 25/12 or 25.12.2026
  const m = typed.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{4}))?$/);
  if (!m) stop("את התאריך כותבים כך: 25.12");
  let year = Number(m[3] || today.slice(0, 4));
  const at = (y) => `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (!m[3] && today.slice(5, 7) === "12" && Number(m[2]) === 1) year += 1; // written in December for January
  date = at(year);
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) stop("אין תאריך כזה.");
  if (date < today) stop("התאריך הזה כבר עבר.");
}
// Two tracks to the same answer. "clues" is the hard one: a page that was opened before there were tracks reads only it.
const TRACKS = { HARD: "המסלול הקשה", EASY: "המסלול הקל" };
const [clues, easy] = Object.keys(TRACKS).map((k) => [1, 2, 3].map((n) => env(`${k}${n}`) || stop(`חסר רמז ${n} של ${TRACKS[k]}.`)));
const answer = env("ANSWER");
if (!answer) stop("חסרה תשובה.");
const explain = env("EXPLAIN");
if (!explain) stop("חסר הסבר קצר.");
if (explain.length > 240) stop(`ההסבר ארוך מדי: ${explain.length} תווים, ואפשר עד 240.`);
const long = [...clues, ...easy].find((c) => c.length > 160);
if (long) stop(`הרמז הזה ארוך מדי, עד 160 תווים: ${long}`);
const also = env("ALSO").split(",").map((x) => x.trim()).filter(Boolean);

const all = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const replaced = !!all[date];
all[date] = { clues, easy, answer, also, explain };
const kept = Object.fromEntries(Object.keys(all).sort().slice(-KEEP).map((k) => [k, all[k]]));

const ok = process.env.APPROVED === "true";
const show = [`**תאריך:** ${date.split("-").reverse().join(".")}`, ...[[TRACKS.HARD, clues], [TRACKS.EASY, easy]].flatMap(([name, list]) => list.map((c, i) => `**${name}, רמז ${i + 1}:** ${c}`)), `**התשובה:** ${answer}`, `**ההסבר:** ${explain}`, also.length ? `**מתקבל גם:** ${also.join(", ")}` : ""].filter(Boolean).join("\n\n");
if (ok) {
  fs.mkdirSync("public/daily", { recursive: true });
  fs.writeFileSync(FILE, `${JSON.stringify(kept, null, 2)}\n`);
  say(`## ${replaced ? "החידה הוחלפה" : "החידה אושרה"}\n\n${show}\n\n${date === today ? "תוך כמה דקות היא באתר" : `היא תופיע ב־${date.split("-").reverse().join(".")}, מחצות`}: https://salongames.co.il/?kitchen`);
} else say(`## תצוגה מקדימה בלבד, שום דבר לא עלה\n\n${show}\n\nכדי לפרסם: ממלאים שוב ומסמנים את תיבת האישור.`);
out("publish", ok ? "yes" : "no");
out("date", date);
