import { load } from "cheerio";
export const paths: Record<string, string> = {
  Дананг: "da-nang",
  Нячанг: "khanh-hoa/nha-trang",
  Хошимин: "ho-chi-minh-city",
  Ханой: "ha-noi",
  Хойан: "quang-nam/hoi-an",
  Фукуок: "kien-giang/phu-quoc",
};
export const feeds = [...Object.keys(paths), "Vietlong"];
export type Home = {
  city: string;
  area: string;
  price: number;
  usd: number;
  name: string;
  type: string;
  beds: number;
  baths: number;
  size: number;
  now: boolean;
  term: string;
  url: string;
  photos: string[];
  phone: string;
  source: string;
  listed: number;
  features: string;
};
const num = (s: string) =>
  parseFloat(s.replaceAll(",", "").replace(/^\D+/, "")) || 0;
export async function parse(feed: string): Promise<Home[]> {
  const viet = feed === "Vietlong";
  const url = viet
    ? "https://vietlonghousing.com/"
    : "https://www.fazwaz.vn/property-for-rent/vietnam/" + paths[feed];
  const r = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error(String(r.status));
  const $ = load(await r.text());
  const out: Home[] = [];
  const phone =
    $('a[href^="tel:"]')
      .first()
      .attr("href")
      ?.replace(/^tel:0/, "+84")
      .replace(/[^+0-9]/g, "") || "";
  $(viet ? ".property_listing" : ".s2-card").each((_, el) => {
    const root = $(el);
    const txt = (s: string) => root.find(s).first().text().trim();
    const usd = viet
      ? num(txt(".listing_unit_price_wrapper"))
      : txt(".lm-p1").includes("$")
        ? num(txt(".lm-p1"))
        : 0;
    const price = usd ? usd * 26000 : num(txt(".lm-p1"));
    const url = root.find(viet ? "h4 a" : ".s2-ph").attr("href") || "";
    const title = viet ? txt("h4") : txt(".s2-price .sr");
    const availability = txt(".s2-move");
    const photos = root
      .find(viet ? "img" : ".s2-ph img")
      .map((_, e) => {
        const img = $(e);
        return (
          (viet
            ? img.attr("data-src")
            : img.attr("srcset")?.split(", ").pop()?.split(" ")[0]) ||
          img.attr("src") ||
          ""
        );
      })
      .get()
      .filter((x) =>
        /^https:\/\/(img.fazwaz.com|cdn.fazwaz.com|vietlonghousing.com)\//.test(
          x,
        ),
      )
      .slice(0, 8);
    const size = num(txt(viet ? ".infosize" : ".s2i-size"));
    const beds = num(txt(viet ? ".inforoom" : ".s2i-bed"));
    if (
      !url.startsWith(
        viet
          ? "https://vietlonghousing.com/properties/"
          : "https://www.fazwaz.vn/property-rent/",
      ) ||
      !photos.length ||
      price < 1000000 ||
      price > 400000000 ||
      /^From|rented/i.test(availability) ||
      !size ||
      (size > Math.max(140, beds * 150) && !/(house|villa)/i.test(title)) ||
      /office|land for|shop|commercial/i.test(title)
    )
      return;
    out.push({
      url,
      photos,
      city: viet ? "Ханой" : feed,
      source: viet ? "Vietlong Housing" : "FazWaz",
      phone: viet ? phone : "",
      name: viet
        ? root.find("img").first().attr("alt") || title
        : txt(".s2-pname") || title,
      area: txt(viet ? ".property_location_image a" : ".s2-where")
        .split(",")
        .slice(0, viet ? 1 : -1)
        .join(",")
        .trim(),
      usd,
      price,
      size: Math.round(size),
      beds,
      baths: num(txt(viet ? ".infobath" : ".s2i-bath")),
      type: /villa/i.test(title)
        ? "Вилла"
        : /house/i.test(title) && !/penthouse/i.test(title)
          ? "Дом"
          : /studio/i.test(title)
            ? "Студия"
            : "Квартира",
      now: availability.startsWith("Available Now"),
      term: availability.includes("1-yr min")
        ? "от 1 года"
        : availability.includes("3-mo min")
          ? "от 3 месяцев"
          : "",
      listed:
        Date.parse(txt(".s2-more-listed dd").split("(")[1]?.split(")")[0]) || 0,
      features: root
        .find(".s2-pill-features")
        .map((_, e) => $(e).text())
        .get()
        .join(" · "),
    });
  });
  return out;
}
