export type TrendLabel = { name: string; posts: number; authors: number };
export type TrendGif = { id: string; uses: number; authors: number };
export type DiscoverySnapshot = {
  categories: TrendLabel[];
  hashtags: TrendLabel[];
  gifs: TrendGif[];
  from: string;
  until: string;
};
export type CategoryPage = { items: TrendLabel[]; nextOffset: number | null };
export function categoryName(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("und")
    .replace(/[\s-]+/gu, "-");
}
