import { db } from "@/db";
import { catalogue } from "@/db/schema";
import seed from "./seed.json";
import { parse, feeds, type Home } from "./parser";
const covers = new Map(
  seed.flatMap((d) => d.rows).map((x) => [x.photos[0], x.cover]),
);
const picks = [13, 111, 173, 0, 58, 142, 15, 112, 27, 26, 9, 114].map(
  (i) => seed.flatMap((d) => d.rows)[i].url,
);
const pending = new Map<string, Promise<Home[]>>();
function download(feed: string) {
  let task = pending.get(feed);
  if (!task) {
    task = parse(feed).finally(() => pending.delete(feed));
    pending.set(feed, task);
  }
  return task;
}
export async function getData(refresh = false, city = "") {
  const cache = await db
    .select()
    .from(catalogue)
    .catch(() => []);
  let failed = false;
  const sets = await Promise.all(
    feeds.map(async (feed) => {
      const saved = cache.find((c) => c.feed === feed);
      const old = saved || seed.find((s) => s.feed === feed)!;
      if (
        !refresh ||
        (city && city !== feed && !(city === "Ханой" && feed === "Vietlong")) ||
        (saved && Date.now() - saved.at < 90000)
      )
        return old;
      try {
        const rows = await download(feed);
        if (!rows.length) throw Error("empty");
        const next = { feed, rows, at: Date.now() };
        await db
          .insert(catalogue)
          .values(next)
          .onConflictDoUpdate({ target: catalogue.feed, set: next })
          .catch(() => {});
        return next;
      } catch {
        failed = true;
        return old;
      }
    }),
  );
  const seen = new Set<string>();
  const rows = sets
    .flatMap((s) =>
      s.rows.map((h) => ({ ...h, at: s.at, cover: covers.get(h.photos[0]) })),
    )
    .filter((h) => {
      const key = [
        h.city,
        h.area,
        h.beds,
        h.size,
        h.price,
        h.photos[0].split("/").pop(),
      ].join(":");
      if (seen.has(key) || h.beds > 15) return false;
      seen.add(key);
      return true;
    });
  const score = (h: Home) =>
    picks.includes(h.url) ? picks.indexOf(h.url) : 99;
  rows.sort((a, b) => score(a) - score(b) || b.listed - a.listed);
  return { rows, failed };
}
