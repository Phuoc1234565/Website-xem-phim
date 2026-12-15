export type Draft = {
  title: string;
  name: string;
  genre: string;
  quarter: string;
  year: number;
  description: string;
  language: string;
  cut: string;
  asset: string;
  captions: "none" | "burned-in" | "webvtt";
  rights: "" | "licensed" | "project";
  evidence: string;
  expires: string;
  scheduledAt: string;
  checked: boolean;
};
export type Asset = {
  id: string;
  label: string;
  owner_id: string | null;
  burned: boolean;
  enabled: boolean;
  video: string;
  poster: string;
  vtt: string | null;
};
export type Release = {
  rev: number;
  body: Draft;
  released: string;
  valid: boolean;
};
export type Item = {
  id: string;
  slug: string;
  season: number;
  episode: number;
  version: number;
  state: "draft" | "review" | "idle";
  live: number | null;
  draft: Draft | null;
  feedback: string | null;
  history: Release[];
};
export const actions = {
  save: "Lưu nháp",
  submit: "Gửi duyệt",
  publish: "Phát hành",
  return: "Trả về",
  hide: "Ẩn tập",
  rollback: "Quay lui",
};
export const reasons = {
  quality: "Chất lượng bản dựng",
  rights: "Quyền phát hành",
  metadata: "Sai thông tin",
  correction: "Khôi phục bản đã kiểm tra",
};
export type Desk = {
  actor: string;
  role: "editor" | "admin";
  items: Item[];
  assets: Asset[];
  events: {
    seq: number;
    item: string;
    actor: string;
    action: keyof typeof actions;
    happened_at: string;
    before_rev: number | null;
    after_rev: number | null;
    reason: keyof typeof reasons | null;
    version: number;
  }[];
};
export type Published = Pick<Item, "id" | "slug" | "season" | "episode"> &
  Omit<
    Draft,
    "asset" | "evidence" | "checked" | "expires" | "cut" | "rights"
  > & { rev: number; rights: "project" | "licensed" };
export const current = (item: Item) =>
  item.history.find((r) => r.rev === item.live);
export const content = (item: Item) =>
  item.draft ?? current(item)?.body ?? item.history[0].body;
