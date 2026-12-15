import type { Title } from "./types";
import { validDate } from "./validation";

const zone = "Asia/Ho_Chi_Minh";
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
const time = new Intl.DateTimeFormat("vi-VN", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function schedule(data: Title[]) {
  const rows = data.flatMap(t => t.seasons.flatMap(s => s.episodes.flatMap(e => {
    if (e.status === "draft") return [];
    const date = e.scheduledAt && validDate(e.scheduledAt) ? new Date(e.scheduledAt) : null;
    if (!date && e.status === "scheduled") return [];
    return [{
      slug: t.slug, title: t.name, art: t.art, season: s.number, episode: e.number,
      name: e.name, status: e.status, stamp: date?.getTime() ?? Infinity,
      day: date ? day.format(date) : "", time: date ? time.format(date) : "",
    }];
  }))).sort((a,b) => a.stamp - b.stamp);
  return {
    confirmed: rows.some(r => r.status === "scheduled"),
    groups: Object.entries(Object.groupBy(rows, row => row.day)),
  };
}
