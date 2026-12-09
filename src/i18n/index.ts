import tr from "./tr.json";
import en from "./en.json";
import type { L, Lang } from "../data/stations";

export const DICTS: Record<Lang, Record<string, string>> = { tr, en };
export type Key = keyof typeof tr;

const KEY = "gearsgears.lang";

function initial(): Lang {
  if (typeof location === "undefined" || typeof localStorage === "undefined") return "tr";
  const param = new URLSearchParams(location.search).get("lang");
  if (param === "tr" || param === "en") return param;
  const saved = localStorage.getItem(KEY);
  if (saved === "tr" || saved === "en") return saved;
  return navigator.language?.toLowerCase().startsWith("tr") ? "tr" : (navigator.language ? "en" : "tr");
}

let lang: Lang = initial();

export const getLang = () => lang;
export function setLang(next: Lang) {
  lang = next;
  if (typeof localStorage !== "undefined") localStorage.setItem(KEY, next);
  if (typeof document !== "undefined") document.documentElement.lang = next;
}
export const t = (key: Key) => DICTS[lang][key] ?? key;
export const pick = (value: L) => value[lang];
