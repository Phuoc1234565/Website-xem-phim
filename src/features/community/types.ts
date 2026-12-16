export type CommentRow = {
  id: string;
  item: string;
  body: string;
  spoiler: boolean;
  mine: boolean;
  createdAt: string;
  reports?: number;
};

export type CommentPage = {
  items: CommentRow[];
  next: string | null;
  canPost: boolean;
  watched: string[];
};

export type CommunityAction =
  | { action: "list"; slug: string; before?: string }
  | { action: "queue"; before?: string }
  | { action: "create"; item: string; body: string; spoiler: boolean }
  | { action: "edit"; id: string; body: string }
  | { action: "delete" | "report" | "hide"; id: string };
