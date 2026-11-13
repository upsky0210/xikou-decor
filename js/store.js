// 瀏覽器存檔的讀取與打包：純函式，不碰 localStorage，方便用 node 測試。
import { parseLayout } from './rules.js';

export const LIMIT = 10;   // 一台裝置最多幾份作品（讀不出來的舊作品也算）

/**
 * 把 localStorage 裡的字串讀成作品清單。
 * - 一份讀不出來，不影響其他份：讀不出來的原樣放進 broken，之後存檔時照樣寫回去，不會遺失。
 * - 只檢查格式，不檢查擺放規則：規則之後可能調整，舊作品仍要打得開（畫面會把違規的家具標紅）。
 * - 整包不是合法的存檔時 corrupt 為 true，由呼叫的人先備份再決定要不要覆寫。
 */
export function readSaves(raw) {
  const out = { saves: [], broken: [], active: null, corrupt: false };
  if (!raw) return out;
  let saved = null;
  try { saved = JSON.parse(raw); } catch { /* 下面一起當成整包損壞 */ }
  if (!saved || !Array.isArray(saved.saves)) { out.corrupt = true; return out; }
  for (const s of saved.saves) {
    try { out.saves.push({ id: String(s.id), data: parseLayout(s.data, { rules: false }) }); }
    catch { out.broken.push(s); }
  }
  out.active = out.saves.some(s => s.id === saved.active) ? saved.active : out.saves[0]?.id ?? null;
  return out;
}

/** 要寫回 localStorage 的字串；讀不出來的舊作品原樣帶著。 */
export function packSaves(active, saves, broken = []) {
  return JSON.stringify({ active, saves: [...saves, ...broken] });
}
