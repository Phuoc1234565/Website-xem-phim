import { available, getTitles, normalize, type Filters, type Title } from "./catalog";
import { validSource } from "./validation";

export const maxSearchLength = 160;
type Field = keyof Filters | "audio" | "subtitles" | "released" | "subject";
type Condition = { field: Field; value: string; phrase: string };

const languages = [
  ["Quan Thoại", "tiếng Trung", "tiếng Trung Quốc", "tiếng Hoa", "Trung Quốc", "Trung", "Hoa", "Mandarin"],
  ["Tiếng Nhật", "Nhật Bản", "Nhật", "Japanese"],
  ["Tiếng Việt", "Việt Nam", "Việt"],
  ["Tiếng Anh", "Anh"],
  ["Tiếng Hàn", "Hàn Quốc", "Hàn"],
];
const words = (s: string) => s.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const key = (s: string) => normalize(words(s).join(" "));
export const asksForMonster = (q: string) => q.length <= maxSearchLength && /\bquai (vat|thu)\b/.test(key(q));
const audioKey = (s: string) => languages.find(group => group.some(v => key(v) === key(s)))?.[0] ?? s;

// Only public names and metadata participate. Descriptions and episode notes
// are deliberately not indexed, even when a query names a plot detail.
function parse(query: string, data: Title[]) {
  const phrases = new Map<string, Pick<Condition, "field" | "value">>();
  let longest = 1;
  function add(field: Field, value: string, ...variants: string[]) {
    for (const phrase of [value, ...variants]) {
      const text = key(phrase);
      longest = Math.max(longest, text.split(" ").length);
      phrases.set(text, { field, value });
    }
  }
  add("subject", "Quái vật", "quái thú");
  add("genre", "Mạt thế", "tận thế", "hậu tận thế", "hậu khải huyền");
  add("genre", "Tu tiên", "tiên hiệp");
  add("genre", "Ngôn tình học đường", "tình cảm học đường");
  add("released", "Đã phát hành", "đã phát", "đã ra", "có tập", "xem được");
  add("status", "Chưa phát hành", "chưa phát", "chưa chiếu");
  add("status", "Hoàn tất", "hoàn thành", "trọn bộ");
  add("subtitles", "Vietsub", "viet sub", "sub Việt", "phụ đề Việt", "phụ đề tiếng Việt");
  add("subtitles", "Không phụ đề", "không có phụ đề");
  for (const [name, ...variants] of languages) add("audio", name, ...variants);
  for (const title of data) {
    add("genre", title.genre);
    add("season", title.season, "mùa " + title.season);
    add("year", String(title.year), "năm " + title.year);
    for (const episode of available(title)) add("audio", audioKey(episode.language), episode.language);
    for (const name of [title.name, ...title.aliases]) {
      if (!phrases.has(key(name))) add("q", name);
    }
  }
  const tokens = words(query);
  const conditions: Condition[] = [];
  const filler = /^(phim|tim|cho|minh|toi|muon|xem|the loai|co|va|voi|giong|thoai|bang|ngon ngu|giup|goi y|mot bo|bo|nhe)$/;
  let text = "";
  function flush() {
    if (text) conditions.push({ field: "q", value: text, phrase: text });
    text = "";
  }
  for (let i = 0; i < tokens.length;) {
    let end = Math.min(tokens.length, i + longest);
    for (; end > i; end--) {
      const phrase = tokens.slice(i, end).join(" ");
      const normalized = normalize(phrase);
      const hit = phrases.get(normalized);
      if (hit || filler.test(normalized)) {
        flush();
        if (hit) conditions.push({ ...hit, phrase });
        break;
      }
    }
    if (end === i) {
      text = (text + " " + tokens[i]).trim();
      i++;
    } else i = end;
  }
  flush();
  return conditions;
}

function match(title: Title, conditions: Condition[], monsterFilms: ReadonlySet<string>) {
  const episodes = available(title);
  if (!episodes.length || title.status === "Chưa phát hành") return;
  const monster = conditions.some(c => c.field === "subject");
  if (monster && !monsterFilms.has(title.slug)) return;
  let score = 0;
  const names = [title.name, ...title.aliases].map(key);
  for (const { field, value } of conditions) {
    if (field === "subject" || field === "audio" || field === "subtitles" || field === "released") continue;
    const term = key(value);
    if (field !== "q") {
      if (key(String(title[field])) !== term) return;
      continue;
    }
    const rank = names[0] === term ? 4 : names.includes(term) ? 3 :
      names[0].includes(term) ? 2 : names.some(name => name.includes(term)) ? 1 : 0;
    if (!rank && !key(title.genre).includes(term)) return;
    score += rank;
  }

  // Both media conditions must hold for the same playable release.
  for (const episode of episodes) {
    if (conditions.some(c => c.field === "audio" && key(c.value) !== key(audioKey(episode.language)))) continue;
    for (const source of episode.sources) {
      if (!validSource(source)) continue;
      const captions = source.captions;
      const vietsub = captions.kind !== "none" && captions.language === "vi";
      if (conditions.some(c => c.field === "subtitles" &&
        (c.value === "Vietsub" ? !vietsub : captions.kind !== "none"))) continue;
      const reasons = [title.genre, episode.language];
      if (vietsub) reasons.push("Vietsub");
      else if (captions.kind === "none") reasons.push("Không phụ đề");
      if (monster) reasons.push("Có quái vật");
      if (score) reasons.unshift("Khớp tên");
      return { title, score, reasons };
    }
  }
}

export function searchTitles(filters: Filters, data: Title[], monsterFilms: ReadonlySet<string> = new Set()) {
  const { q = "", ...selected } = filters;
  const tooLong = q.length > maxSearchLength;
  const conditions = tooLong ? [] : parse(q, data);
  const matches = tooLong || (q.trim() && !words(q).length) ? [] :
    getTitles(selected, data)
      .flatMap(t => match(t, conditions, monsterFilms) ?? [])
      .sort((a, b) => b.score - a.score);

  const removals = conditions.map((condition, index) => {
    const params = new URLSearchParams();
    for (const [field, value] of Object.entries(selected)) if (value) params.set(field, value);
    const remaining = conditions.filter((_, i) => i !== index).map(c => c.phrase);
    if (remaining.length) params.set("q", remaining.join(", "));
    return { label: condition.value, href: "/kham-pha" + (params.size ? "?" + params : "") };
  });
  return { matches, removals, tooLong };
}
