import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSubtitle, formatTodayLabel, type Post } from "./feed";

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: "post-1",
    kind: "meal",
    body: "Almuerzo",
    roomId: "room-1",
    authorId: "user-1",
    childIds: [],
    photos: [],
    givenNames: [],
    time: "14:20",
    authorName: "Ana Pérez",
    roomName: "Soles",
    audience: "toda la sala",
    likes: 0,
    likedByMe: false,
    commentsCount: 0,
    comments: [],
    ...overrides,
  };
}

describe("buildSubtitle", () => {
  it("joins time, author and room", () => {
    expect(buildSubtitle(makePost())).toBe("14:20 · Ana Pérez · Soles");
  });

  it("omits the room when the post has none", () => {
    expect(buildSubtitle(makePost({ roomName: "" }))).toBe(
      "14:20 · Ana Pérez",
    );
  });

  it("omits the author when it is hidden", () => {
    expect(buildSubtitle(makePost({ authorName: "" }))).toBe("14:20 · Soles");
  });
});

describe("formatTodayLabel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 7 dic 2026 12:00 UTC = 09:00 en Argentina (lunes).
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats today in the daycare timezone, without commas or dots", () => {
    expect(formatTodayLabel()).toBe("lunes 7 dic");
  });
});
