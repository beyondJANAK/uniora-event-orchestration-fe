const FA_MAP: Record<string, string> = {
  "fa-music": "music", "fa-screwdriver-wrench": "wrench", "fa-user-group": "users",
  "fa-laptop-code": "laptop", "fa-calendar-days": "calendar", "fa-handshake": "handshake",
  "fa-users": "users", "fa-video": "video", "fa-graduation-cap": "graduation-cap",
  "fa-store": "store", "fa-image": "image", "fa-microchip": "cpu", "fa-futbol": "activity",
  "fa-heart-pulse": "activity", "fa-briefcase": "briefcase", "fa-utensils": "utensils",
  "fa-palette": "palette", "fa-hand-holding-heart": "heart", "fa-face-laugh": "smile",
  "fa-mountain": "mountain",
};

export function resolveIconName(name: string | null | undefined): string {
  if (!name) return "";
  return FA_MAP[name] ?? (name.startsWith("fa-") ? name.slice(3) : name);
}

export const ICON_OPTIONS = [
  "music", "wrench", "laptop", "video", "graduation-cap", "briefcase",
  "cpu", "activity", "heart", "utensils", "palette", "smile", "mountain",
  "store", "handshake", "calendar", "users", "star", "ticket", "tag",
  "globe", "image", "map-pin", "clock", "trending-up", "zap", "sparkles",
  "bar-chart", "link", "filter", "folder", "file-text", "dollar", "shield",
  "bell", "user", "user-plus", "edit", "eye", "send", "mail", "lock",
];
