import type { AspectRatio } from "../types/video";

export type VideoFormatSpec = {
  aspectRatio: AspectRatio;
  compositionId: string;
  width: number;
  height: number;
  fps: number;
  label: string;
  platforms: string;
};

export const VIDEO_FORMATS: Record<AspectRatio, VideoFormatSpec> = {
  "9:16": {
    aspectRatio: "9:16",
    compositionId: "MainVideo",
    width: 1080,
    height: 1920,
    fps: 30,
    label: "Vertical 9:16 (1080×1920)",
    platforms: "TikTok, Reels, YouTube Shorts",
  },
  "16:9": {
    aspectRatio: "16:9",
    compositionId: "MainVideoLandscape",
    width: 1920,
    height: 1080,
    fps: 30,
    label: "Horizontal 16:9 (1920×1080)",
    platforms: "YouTube",
  },
  "1:1": {
    aspectRatio: "1:1",
    compositionId: "MainVideoSquare",
    width: 1080,
    height: 1080,
    fps: 30,
    label: "Cuadrado 1:1 (1080×1080)",
    platforms: "Feed social cuadrado",
  },
};

export function getFormatSpec(aspectRatio?: AspectRatio | string | null): VideoFormatSpec {
  if (aspectRatio === "16:9") return VIDEO_FORMATS["16:9"];
  if (aspectRatio === "1:1") return VIDEO_FORMATS["1:1"];
  return VIDEO_FORMATS["9:16"];
}

export type LayoutMetrics = {
  isLandscape: boolean;
  isSquare: boolean;
  bannerTop: number;
  bannerMaxWidth: number;
  bannerFontSize: number;
  bannerFontSizeLong: number;
  captionBottom: number;
  captionFontSize: number;
  captionMaxWidth: number;
  characterScaleMultiplier: number;
  bubbleMaxWidth: number;
  bubbleOffsetY: number;
  bubbleMinTop: number;
  calloutTop: number;
};

export function getLayoutMetrics(width: number, height: number): LayoutMetrics {
  const isLandscape = width > height;
  const isSquare = Math.abs(width - height) < 10;

  if (isLandscape) {
    return {
      isLandscape: true,
      isSquare: false,
      bannerTop: 52,
      bannerMaxWidth: 1120,
      bannerFontSize: 40,
      bannerFontSizeLong: 32,
      captionBottom: 68,
      captionFontSize: 52,
      captionMaxWidth: 1460,
      characterScaleMultiplier: 1.15,
      bubbleMaxWidth: 540,
      bubbleOffsetY: 340,
      bubbleMinTop: 190,
      calloutTop: 170,
    };
  }

  if (isSquare) {
    return {
      isLandscape: false,
      isSquare: true,
      bannerTop: 54,
      bannerMaxWidth: 920,
      bannerFontSize: 38,
      bannerFontSizeLong: 31,
      captionBottom: 74,
      captionFontSize: 48,
      captionMaxWidth: 940,
      characterScaleMultiplier: 1.1,
      bubbleMaxWidth: 480,
      bubbleOffsetY: 320,
      bubbleMinTop: 200,
      calloutTop: 178,
    };
  }

  return {
    isLandscape: false,
    isSquare: false,
    bannerTop: 130,
    bannerMaxWidth: 940,
    bannerFontSize: 46,
    bannerFontSizeLong: 38,
    captionBottom: 240,
    captionFontSize: 64,
    captionMaxWidth: 960,
    characterScaleMultiplier: 1.72,
    bubbleMaxWidth: 620,
    bubbleOffsetY: 540,
    bubbleMinTop: 390,
    calloutTop: 318,
  };
}
