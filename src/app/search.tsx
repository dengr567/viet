"use client";
import { useEffect, useState } from "react";
import {
  Search,
  Heart,
  History,
  Smartphone,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  House,
  Wallet,
  BedDouble,
  SlidersHorizontal,
  ArrowDownUp,
  LayoutGrid,
  List,
  X,
  Bath,
  Maximize,
  ArrowUpRight,
  RefreshCw,
  Phone,
  Download,
  Copy,
  Trash2,
  MapPinned,
  Check,
  Building2,
  Globe,
  LoaderCircle,
} from "lucide-react";
import type { Home } from "@/parser";
type Row = Home & { at: number; cover?: string };
const blank = {
  city: "",
  kind: "",
  min: "",
  max: "",
  beds: "",
  area: "",
  size: "",
  now: false,
  phone: false,
  pool: false,
  sea: false,
  source: "",
  currency: "USD",
};
type Filters = typeof blank;
const labels: Record<string, string> = {
  "Sea View": "Вид на море",
  "Lake View": "Вид на озеро",
  Beachfront: "Первая линия",
  "River or Canal View": "Вид на реку или канал",
  "Park View": "Вид на парк",
  "Private Pool": "Частный бассейн",
  "Access to BTS/MRT": "Рядом с метро",
  "360° View": "Панорамный вид",
  "Private Garden": "Собственный сад",
  "Golf Course View": "Вид на поле для гольфа",
  "Corner Unit": "Угловая квартира",
};
const nav = ["Поиск", "Избранное", "История"];
const options = [
  "Все города",
  "Дананг",
  "Нячанг",
  "Хошимин",
  "Ханой",
  "Хойан",
  "Фукуок",
];
const types = ["Любой тип", "Квартира", "Студия", "Вилла", "Дом"];
const format = (n: number, c: string) =>
  c === "USD"
    ? "$" + Math.round(n / 26000).toLocaleString("ru-RU")
    : n.toLocaleString("ru-RU") + " ₫";
const budget = (f: Filters) =>
  [
    f.min ? "от " + format(+f.min, f.currency) : "",
    f.max ? "до " + format(+f.max, f.currency) : "",
  ]
    .filter(Boolean)
    .join(" ") || "Любая цена";
function matches(h: Row, f: Filters) {
  return (
    (!f.city || h.city === f.city) &&
    (!f.kind || f.kind === h.type) &&
    (!f.min || h.price >= +f.min) &&
    (!f.max || h.price <= +f.max) &&
    (!f.beds || (f.beds === "4+" ? h.beds >= 4 : h.beds === +f.beds)) &&
    h.size >= +f.size &&
    (!f.sea || h.features.includes("Sea View")) &&
    (!f.pool || h.features.includes("Private Pool")) &&
    (!f.now || h.now) &&
    (!f.phone || h.phone) &&
    (!f.source || h.source === f.source) &&
    `${h.area} ${h.name}`.toLowerCase().includes(f.area.trim().toLowerCase())
  );
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function Gallery({ h, large = false }: { h: Row; large?: boolean }) {
  const [idx, set] = useState(0);
  const pics = h.photos;
  const move = (n: number) => set((idx + n + pics.length) % pics.length);
  return (
    <div className={"photo " + (large ? "large" : "")}>
      <img
        key={idx}
        src={(!idx && h.cover) || pics[idx]}
        alt={h.name}
        onError={(e) => {
          const i = e.currentTarget;
          if (i.getAttribute("src") !== h.cover && h.cover) i.src = h.cover;
          else {
            i.style.visibility = "hidden";
            i.parentElement?.setAttribute("data-error", "Фото недоступно");
          }
        }}
      />
      <span className="tag">
        {h.type}
        {h.now && <strong>Свободно сейчас</strong>}
      </span>
      {pics.length > 1 && (
        <>
          <button
            className="prev"
            aria-label="Предыдущее фото"
            onClick={(e) => {
              e.stopPropagation();
              move(-1);
            }}
          >
            <ChevronLeft />
          </button>
          <button
            className="next"
            aria-label="Следующее фото"
            onClick={(e) => {
              e.stopPropagation();
              move(1);
            }}
          >
            <ChevronRight />
          </button>
          <div className="dots">
            {pics.slice(0, 5).map((p, i) => (
              <i key={i} className={i === idx % 5 ? "lit" : ""} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export default function App({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial),
    [fav, setFav] = useState<Row[]>([]),
    [history, setHistory] = useState<Filters[]>([]);
  const [f, F] = useState(blank),
    [active, A] = useState(blank),
    [tab, T] = useState(0),
    [sort, S] = useState("Рекомендуемые"),
    [list, L] = useState(false),
    [limit, N] = useState(12);
  const [modal, M] = useState(""),
    [home, H] = useState<Row>(),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [origin, O] = useState(""),
    [copy, C] = useState(false),
    [android, D] = useState(false);
  const [range, R] = useState(["", ""]);
  const [extra, U] = useState(blank);
  useEffect(() => {
    O(location.origin);
    D(navigator.userAgent.includes("VietNestAndroid"));
    try {
      setFav(JSON.parse(localStorage.fav || "[]"));
      setHistory(JSON.parse(localStorage.searches || "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    if (!initial.some((h) => Date.now() - h.at > 600000)) return;
    const controller = new AbortController();
    B(true);
    fetch("/api/search", { method: "POST", signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!data.rows) throw Error();
        setRows(data.rows);
        if (data.failed)
          E("Часть источников не ответила. Проверьте дату сбора в карточке.");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          E("Не удалось обновить объявления. Показываем сохранённую выборку.");
      })
      .finally(() => {
        if (!controller.signal.aborted) B(false);
      });
    return () => controller.abort();
  }, [initial]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") M("");
    };
    window.addEventListener("keydown", esc);
    document.body.style.overflow = modal ? "hidden" : "";
    return () => window.removeEventListener("keydown", esc);
  }, [modal]);
  function heart(h: Row) {
    const saved = fav.some((x) => x.url === h.url);
    return (
      <button
        className={"heart " + (saved ? "saved" : "")}
        aria-label={saved ? "Убрать из избранного" : "В избранное"}
        onClick={(e) => {
          e.stopPropagation();
          const next = saved ? fav.filter((x) => x.url !== h.url) : [h, ...fav];
          setFav(next);
          write("fav", next);
        }}
      >
        <Heart fill={saved ? "currentColor" : "none"} />
      </button>
    );
  }
  async function run(query = f) {
    if (busy) return;
    A(query);
    F(query);
    B(true);
    E("");
    T(0);
    N(12);
    M("");
    const recent = [
      query,
      ...history.filter((x) => JSON.stringify(x) !== JSON.stringify(query)),
    ].slice(0, 20);
    setHistory(recent);
    write("searches", recent);
    try {
      const r = await fetch(
        "/api/search?city=" + encodeURIComponent(query.city),
        { method: "POST" },
      );
      if (!r.ok) throw Error();
      const data = await r.json();
      setRows(data.rows);
      if (data.failed)
        E(
          "Часть источников не ответила. Показаны последние сохранённые данные.",
        );
    } catch {
      E("Нет соединения с сервером. Показываем сохранённые объявления.");
    } finally {
      B(false);
    }
  }
  const results =
    tab === 1
      ? fav.map((x) => rows.find((y) => y.url === x.url) || x)
      : rows.filter((h) => matches(h, active));
  if (sort === "Сначала дешевле") results.sort((a, b) => a.price - b.price);
  if (sort === "Сначала дороже") results.sort((a, b) => b.price - a.price);
  if (sort === "Сначала новые") results.sort((a, b) => b.listed - a.listed);
  if (sort === "Сначала свободные") results.sort((a, b) => +b.now - +a.now);
  const money = (h: Row) => format(h.price, f.currency);
  function specs(h: Row) {
    return (
      <>
        <div className="price">
          {money(h)} <small>/ мес.</small>
        </div>
        <div className="place">
          <MapPin />
          {h.city}
          {h.area ? ", " + h.area : ""}
        </div>
        <div className="facts">
          <span>
            <BedDouble />
            {h.beds
              ? h.beds +
                (h.beds === 1
                  ? " спальня"
                  : h.beds < 5
                    ? " спальни"
                    : " спален")
              : "Студия"}
          </span>
          <span>
            <Bath />
            {h.baths || "—"}{" "}
            {h.baths === 1 ? "ванная" : h.baths < 5 ? "ванные" : "ванных"}
          </span>
          <span>
            <Maximize />
            {h.size} м²
          </span>
        </div>
      </>
    );
  }
  const date = (t: number) =>
    new Date(t).toLocaleString("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Ho_Chi_Minh",
    });
  const field = (
    key: "city" | "kind" | "beds",
    label: string,
    Icon: typeof House,
    opts: string[],
  ) => (
    <label className="field">
      <Icon />
      <span>
        {label}
        <b>
          {f[key]
            ? key === "beds" && f.beds === "0"
              ? "Студия"
              : f[key]
            : opts[0]}
        </b>
      </span>
      <ChevronDown />
      <select
        aria-label={label}
        value={f[key]}
        onChange={(e) => F({ ...f, [key]: e.target.value })}
      >
        {opts.map((x, i) => (
          <option
            key={x}
            value={!i ? "" : x === "Студия" && key === "beds" ? "0" : x}
          >
            {x}
          </option>
        ))}
      </select>
    </label>
  );
  const count = [
    f.area,
    f.size,
    f.now,
    f.phone,
    f.sea,
    f.pool,
    f.source,
  ].filter(Boolean).length;
  const rate = f.currency === "USD" ? 26000 : 1;
  const change = (n: number) => {
    T(n);
    N(12);
    window.scrollTo(0, 0);
  };
  const filtered =
    JSON.stringify({ ...active, currency: "USD" }) !== JSON.stringify(blank);
  return (
    <>
      <header>
        <div className="wrap bar">
          <button
            className="logo"
            onClick={() => {
              F(blank);
              A(blank);
              change(0);
            }}
          >
            <img src="/icon.svg" alt="" />
            Viet<span>Nest</span>
          </button>
          <nav>
            {[Search, Heart, History].map((Icon, i) => (
              <button
                key={i}
                className={tab === i ? "on" : ""}
                onClick={() => change(i)}
              >
                <Icon />
                {nav[i]}
                {i === 1 && fav.length > 0 && <sup>{fav.length}</sup>}
              </button>
            ))}
          </nav>
          <div className="tools">
            <label className="currency">
              <Globe />
              {f.currency}
              <ChevronDown />
              <select
                aria-label="Валюта"
                value={f.currency}
                onChange={(e) => F({ ...f, currency: e.target.value })}
              >
                <option>USD</option>
                <option>VND</option>
              </select>
            </label>
            {!android && (
              <button
                className="apk"
                onClick={() => {
                  M("apk");
                  C(false);
                }}
              >
                <Smartphone />
                Скачать APK
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {tab === 0 && (
          <section className="hero">
            <h1>
              Аренда жилья <em>во Вьетнаме</em>
            </h1>
            <p>Квартиры, дома и виллы из открытых источников</p>
            <div className="filters">
              {field("city", "Локация", MapPin, options)}
              {field("kind", "Тип жилья", House, types)}
              <button
                className="field"
                onClick={() => {
                  R(
                    [f.min, f.max].map((v) =>
                      v ? String(Math.round(+v / rate)) : "",
                    ),
                  );
                  M("price");
                }}
              >
                <Wallet />
                <span>
                  Цена в месяц<b>{budget(f)}</b>
                </span>
                <ChevronDown />
              </button>
              {field("beds", "Спальни", BedDouble, [
                "Любое кол-во",
                "Студия",
                "1",
                "2",
                "3",
                "4+",
              ])}
              <button
                className={"tune " + (count ? "marked" : "")}
                aria-label="Все фильтры"
                title="Все фильтры"
                onClick={() => {
                  U(f);
                  M("more");
                }}
              >
                <SlidersHorizontal />
                {!!count && <sup>{count}</sup>}
              </button>
              <button
                className="primary find"
                disabled={busy}
                onClick={() => run()}
              >
                {busy ? <LoaderCircle className="spin" /> : <Search />}
                {busy ? "Поиск…" : "Найти жильё"}
              </button>
            </div>
          </section>
        )}
        <div className="results">
          <h2>
            {tab ? nav[tab] : "Объявления"}{" "}
            <span>{tab === 2 ? history.length : results.length}</span>
          </h2>
          {!tab && (
            <div className="update" suppressHydrationWarning>
              <i />
              {busy
                ? "Проверяем источники…"
                : "Обновлено " +
                  date(
                    Math.min(
                      ...rows
                        .filter((h) => !active.city || active.city === h.city)
                        .map((h) => h.at),
                    ),
                  )}
            </div>
          )}
          {tab !== 2 ? (
            <div className="switch">
              <label className="sort">
                <ArrowDownUp />
                {sort}
                <ChevronDown />
                <select
                  aria-label="Сортировка"
                  value={sort}
                  onChange={(e) => S(e.target.value)}
                >
                  {[
                    "Рекомендуемые",
                    "Сначала новые",
                    "Сначала дешевле",
                    "Сначала дороже",
                    "Сначала свободные",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <div className="views">
                <button
                  aria-label="Сетка"
                  className={!list ? "on" : ""}
                  onClick={() => L(false)}
                >
                  <LayoutGrid />
                </button>
                <button
                  aria-label="Список"
                  className={list ? "on" : ""}
                  onClick={() => L(true)}
                >
                  <List />
                </button>
              </div>
            </div>
          ) : (
            history.length > 0 && (
              <button
                className="clear"
                onClick={() => {
                  setHistory([]);
                  write("searches", []);
                }}
              >
                <Trash2 />
                Очистить
              </button>
            )
          )}
        </div>
        {!tab && error && <p role="alert">{error}</p>}
        {!tab && filtered && (
          <button
            className="reset"
            onClick={() => {
              F({ ...blank, currency: f.currency });
              A(blank);
            }}
          >
            Сбросить фильтры <X />
          </button>
        )}
        {tab === 2 ? (
          history.map((q, i) => (
            <button className="recent" key={i} onClick={() => run(q)}>
              <History />
              <span>
                {[
                  q.city || "Все города",
                  q.kind || "Любой тип",
                  budget(q),
                  q.area,
                  q.beds && "Спальни: " + q.beds,
                  q.now && "Свободно сейчас",
                  q.size && "от " + q.size + " м²",
                  q.phone && "С телефоном",
                  q.sea && "Вид на море",
                  q.pool && "Частный бассейн",
                  q.source,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <RefreshCw />
            </button>
          ))
        ) : (
          <div className={"cards " + (list ? "list" : "")}>
            {results.slice(0, limit).map((h) => (
              <article
                tabIndex={0}
                key={h.url}
                onClick={() => {
                  H(h);
                  M("details");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target === e.currentTarget) {
                    H(h);
                    M("details");
                  }
                }}
              >
                <div className="cover">
                  <Gallery h={h} />
                  {heart(h)}
                </div>
                <div className="body">
                  {specs(h)}
                  <div className="bottom">
                    <span>
                      <Building2 />
                      {h.source}
                    </span>
                    <button>
                      Контакты <ArrowUpRight />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!(tab === 2 ? history.length : results.length) && (
          <div className="empty">
            {tab === 2
              ? "Здесь появятся ваши поисковые запросы"
              : tab === 1
                ? "Нажмите на сердечко, чтобы сохранить жильё"
                : "По этим параметрам ничего не найдено"}
            <button
              className="primary"
              onClick={() => {
                change(0);
                F(blank);
                A(blank);
              }}
            >
              Все объявления
            </button>
          </div>
        )}
        {tab !== 2 && results.length > limit && (
          <button className="more" onClick={() => N(limit + 12)}>
            Показать ещё <ChevronDown />
          </button>
        )}
        <footer>
          Цены пересчитаны ориентировочно: $1 ≈ 26 000 ₫. Время указано по
          Вьетнаму. Наличие и условия уточняйте у арендодателя.
        </footer>
      </main>
      {modal && (
        <div className="shade" onClick={() => M("")}>
          <section
            role="dialog"
            aria-modal="true"
            className={"modal " + modal}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Закрыть"
              onClick={() => M("")}
            >
              <X />
            </button>
            {modal === "apk" && (
              <>
                <h2>VietNest для Android</h2>
                <p>
                  1. Скопируйте адрес сервера. Для подключения нужен доступный
                  телефону HTTPS-адрес.
                </p>
                <button
                  className="copy"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(origin);
                      C(true);
                    } catch {
                      window.prompt("Скопируйте адрес", origin);
                    }
                  }}
                >
                  {copy ? <Check /> : <Copy />}
                  {copy ? "Скопировано" : origin}
                </button>
                <p>
                  2. Скачайте и установите APK на Android 7 или новее. При
                  первом запуске вставьте адрес сервера и нажмите
                  «Подключиться».
                </p>
                <a className="primary" href="/VietNest.apk" download>
                  <Download />
                  Скачать APK
                </a>
              </>
            )}
            {modal === "price" && (
              <>
                <h2>Цена в месяц, {f.currency}</h2>
                <div className="range">
                  {["От", "До"].map((s, i) => (
                    <input
                      key={s}
                      type="number"
                      min={0}
                      placeholder={s}
                      aria-label={s}
                      value={range[i]}
                      onChange={(e) =>
                        R(range.map((v, j) => (i === j ? e.target.value : v)))
                      }
                    />
                  ))}
                </div>
                <button
                  className="primary"
                  disabled={
                    range.some((x) => +x < 0) ||
                    (!!range[1] && +range[1] < +range[0])
                  }
                  onClick={() => {
                    F({
                      ...f,
                      min: range[0] ? String(+range[0] * rate) : "",
                      max: range[1] ? String(+range[1] * rate) : "",
                    });
                    M("");
                  }}
                >
                  Применить
                </button>
              </>
            )}
            {modal === "more" && (
              <>
                <h2>Дополнительные фильтры</h2>
                <input
                  placeholder="Район или название комплекса"
                  value={extra.area}
                  onChange={(e) => U({ ...extra, area: e.target.value })}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Площадь от, м²"
                  value={extra.size}
                  onChange={(e) => U({ ...extra, size: e.target.value })}
                />
                <select
                  value={extra.source}
                  onChange={(e) => U({ ...extra, source: e.target.value })}
                >
                  <option value="">Все источники</option>
                  <option>FazWaz</option>
                  <option>Vietlong Housing</option>
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={extra.now}
                    onChange={(e) => U({ ...extra, now: e.target.checked })}
                  />
                  Только с отметкой «Свободно сейчас»
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={extra.phone}
                    onChange={(e) => U({ ...extra, phone: e.target.checked })}
                  />
                  С открытым телефоном
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={extra.pool}
                    onChange={(e) => U({ ...extra, pool: e.target.checked })}
                  />
                  Частный бассейн
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={extra.sea}
                    onChange={(e) => U({ ...extra, sea: e.target.checked })}
                  />
                  Вид на море
                </label>
                <button className="primary" onClick={() => run(extra)}>
                  Найти жильё
                </button>
              </>
            )}
            {modal === "details" && home && (
              <>
                <Gallery h={home} large />
                <div className="info">
                  {heart(home)}
                  {specs(home)}
                  <h3>{home.name}</h3>
                  <p>
                    {home.now
                      ? "Свободно сейчас по данным источника"
                      : "Доступность нужно уточнить"}
                    {home.term && " · " + home.term}
                  </p>
                  {home.features && (
                    <p>
                      {home.features
                        .split(" · ")
                        .map((x) => labels[x] || x)
                        .join(" · ")}
                    </p>
                  )}
                  <small>
                    Источник: {home.source} · Сбор: {date(home.at)}
                  </small>
                  <a
                    className="map"
                    href={
                      "https://www.google.com/maps/search/?api=1&query=" +
                      encodeURIComponent(
                        home.area + ", " + home.city + ", Vietnam",
                      )
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPinned />
                    Район на карте
                  </a>
                  {home.phone && (
                    <a className="map" href={"tel:" + home.phone}>
                      <Phone />
                      Агентство: {home.phone}
                    </a>
                  )}
                  <a
                    href={home.url}
                    target="_blank"
                    rel="noreferrer"
                    className="primary"
                  >
                    Связаться на {home.source}
                    <ArrowUpRight />
                  </a>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
