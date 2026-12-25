// Extra BeatAPI models (added 2026-12-25), made by scratchpad/gen-extra.js from BeatAPI's own model pages.
// SERVER ONLY: holds the real model names and our costs. Customers only ever get the id ("x01"…), the
// name and price the owner set, and only after the owner priced the model and switched it on.
// Ids are permanent (saved generations keep them): add new models at the end, never renumber.
// usd = BeatAPI's list price for "per" units (8 = per 8 seconds, 1 = per video/image/song, 1000 = per 1,000 characters);
// the live price is read from BeatAPI while the server runs, this is only the fallback.
module.exports = [
 {
  "id": "x01",
  "name": "Veo 3.1",
  "about": "8-second videos with sound",
  "score": 9,
  "api": "veo-3.1",
  "kind": "video",
  "unit": "video",
  "promptMax": 5000,
  "q": [ { "id": "Lite 720p", "tier": "veo-3.1-lite-720p", "usd": 0.15, "per": 1, "send": { "quality": "lite", "resolution": "720p" } }, { "id": "Lite 1080p", "tier": "veo-3.1-lite-1080p", "usd": 0.25, "per": 1, "send": { "quality": "lite", "resolution": "1080p" } }, { "id": "Lite 4K", "tier": "veo-3.1-lite-4k", "usd": 0.75, "per": 1, "send": { "quality": "lite", "resolution": "4K" } }, { "id": "Fast 720p", "tier": "veo-3.1-fast-720p", "usd": 0.3, "per": 1, "send": { "quality": "fast", "resolution": "720p" } }, { "id": "Fast 1080p", "tier": "veo-3.1-fast-1080p", "usd": 0.4, "per": 1, "send": { "quality": "fast", "resolution": "1080p" } }, { "id": "Fast 4K", "tier": "veo-3.1-fast-4k", "usd": 0.9, "per": 1, "send": { "quality": "fast", "resolution": "4K" } }, { "id": "Quality 720p", "tier": "veo-3.1-quality-720p", "usd": 1.85, "per": 1, "send": { "quality": "quality", "resolution": "720p" } }, { "id": "Quality 1080p", "tier": "veo-3.1-quality-1080p", "usd": 1.9, "per": 1, "send": { "quality": "quality", "resolution": "1080p" } }, { "id": "Quality 4K", "tier": "veo-3.1-quality-4k", "usd": 2.5, "per": 1, "send": { "quality": "quality", "resolution": "4K" } }
  ],
  "ratios": [ "16:9", "9:16", "auto"
  ],
  "img": { "field": "reference_images", "max": 3, "mention": "spaced"
  },
  "audio": true,
  "flat": true,
  "dur": { "min": 8, "max": 8, "default": 8, "fixed": true
  }
 },
 {
  "id": "x02",
  "name": "Kling V4",
  "about": "With sound, reference images",
  "score": 9,
  "api": "kling-v4",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "720p", "tier": "kling-v4-720p", "usd": 1.2, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "kling-v4-1080p", "usd": 1.84, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "21:9"
  ],
  "dur": { "min": 3, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "reference_images", "max": 10, "mention": "kling"
  },
  "audio": true
 },
 {
  "id": "x03",
  "name": "Kling V4 Flash",
  "about": "Fast, with sound, 720p",
  "score": 7,
  "api": "kling-v4-flash",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "720p", "tier": "kling-v4-flash-720p", "usd": 0.6392, "per": 8, "send": { "resolution": "720p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "21:9"
  ],
  "dur": { "min": 3, "max": 20, "default": 10, "presets": [ 5, 10, 15, 20 ]
  },
  "img": { "field": "images", "max": 1, "frames": true, "mention": "plain"
  },
  "audio": true,
  "noRatioWithImages": true
 },
 {
  "id": "x04",
  "name": "Kling V4.5 Preview",
  "about": "1080p with sound, first and last frame",
  "score": 9,
  "api": "kling-v4.5-preview",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "1080p", "tier": "kling-v4.5-preview-1080p", "usd": 1.2608, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 4, "max": 45, "default": 10, "presets": [ 5, 10, 15, 30, 45 ]
  },
  "img": { "field": "images", "max": 2, "frames": true, "mention": "plain"
  },
  "audio": true,
  "fixed": { "generate_audio": true
  }
 },
 {
  "id": "x05",
  "name": "Kling V3",
  "about": "First and last frame",
  "score": 7,
  "api": "kling-v3",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "720p", "tier": "kling-v3-720p", "usd": 0.88, "per": 8, "send": { "resolution": "std" } }, { "id": "1080p", "tier": "kling-v3-1080p", "usd": 1.04, "per": 8, "send": { "resolution": "pro" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1"
  ],
  "dur": { "min": 3, "max": 15, "default": 10, "presets": [ 5, 10, 15 ]
  },
  "img": { "field": "images", "max": 2, "frames": true, "mention": "plain"
  },
  "audio": true,
  "fixed": { "sound": true
  }
 },
 {
  "id": "x06",
  "name": "MAGI-2",
  "about": "1080p with sound, up to 30 seconds",
  "score": 8,
  "api": "magi-2",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "1080p", "tier": "magi-2-1080p", "usd": 0.64, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 4, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "reference_images", "max": 10, "mention": "spaced"
  },
  "audio": true,
  "fixed": { "generate_audio": true
  },
  "noRatioWithImages": false
 },
 {
  "id": "x07",
  "name": "HappyWan Prime",
  "about": "With sound, up to 45 seconds",
  "score": 8,
  "api": "happywan-prime",
  "kind": "video",
  "unit": "second",
  "promptMax": 20000,
  "q": [ { "id": "480p", "tier": "happywan-prime-480p", "usd": 0.4232, "per": 8, "send": { "resolution": "480p" } }, { "id": "720p", "tier": "happywan-prime-720p", "usd": 0.8472, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "happywan-prime-1080p", "usd": 1.6944, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 4, "max": 45, "default": 10, "presets": [ 5, 10, 15, 30, 45 ]
  },
  "img": { "field": "reference_images", "max": 20, "mention": "spaced"
  },
  "audio": true,
  "fixed": { "generate_audio": true
  },
  "taskTypeReference": true
 },
 {
  "id": "x08",
  "name": "HappyWan Fixed",
  "about": "With sound, one price for any length",
  "score": 8,
  "api": "happywan-beta",
  "kind": "video",
  "unit": "video",
  "promptMax": 20000,
  "q": [ { "id": "480p", "tier": "happywan-beta-call-480p", "usd": 0.95, "per": 1, "send": { "resolution": "480p" } }, { "id": "720p", "tier": "happywan-beta-call-720p", "usd": 1.95, "per": 1, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "happywan-beta-call-1080p", "usd": 3.5, "per": 1, "send": { "resolution": "1080p" } }
  ],
  "flat": true,
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 4, "max": 45, "default": 10, "presets": [ 5, 10, 15, 30, 45 ]
  },
  "img": { "field": "reference_images", "max": 20, "mention": "spaced"
  },
  "audio": true,
  "fixed": { "generate_audio": true
  }
 },
 {
  "id": "x09",
  "name": "Wan 3.0",
  "about": "Up to 30 seconds",
  "score": 7,
  "api": "wan-3.0",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "wan-3.0-480p", "usd": 0.292, "per": 8, "send": { "resolution": "480p" } }, { "id": "720p", "tier": "wan-3.0-720p", "usd": 0.584, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "wan-3.0-1080p", "usd": 1.168, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4"
  ],
  "dur": { "min": 2, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "audio": false
 },
 {
  "id": "x10",
  "name": "Wan 3.0 Prime",
  "about": "Higher quality, up to 30 seconds",
  "score": 8,
  "api": "wan-3.0-prime",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "wan-3.0-prime-480p", "usd": 0.4352, "per": 8, "send": { "resolution": "480p" } }, { "id": "720p", "tier": "wan-3.0-prime-720p", "usd": 0.896, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "wan-3.0-prime-1080p", "usd": 1.792, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4"
  ],
  "dur": { "min": 4, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "audio": false
 },
 {
  "id": "x11",
  "name": "PixVerse V7",
  "about": "Needs a reference image, with sound",
  "score": 7,
  "api": "pixverse-v7",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "pixverse-v7-480p", "usd": 0.27, "per": 8, "send": { "resolution": "480p" } }, { "id": "720p", "tier": "pixverse-v7-720p", "usd": 0.5399, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "pixverse-v7-1080p", "usd": 1.0798, "per": 8, "send": { "resolution": "1080p" } }, { "id": "2K", "tier": "pixverse-v7-2k", "usd": 2.0246, "per": 8, "send": { "resolution": "2K" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "3:2", "2:3"
  ],
  "dur": { "min": 4, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "reference_images", "max": 20, "mention": "spaced", "need": true
  },
  "audio": true,
  "fixed": { "generate_audio": true
  }
 },
 {
  "id": "x12",
  "name": "Gemini Omni 1.2 Flash",
  "about": "Up to 4K, first and last frame",
  "score": 8,
  "api": "gemini-omni-1.2-flash",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "720p", "tier": "gemini-omni-1.2-flash-720p", "usd": 0.392, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "gemini-omni-1.2-flash-1080p", "usd": 0.5824, "per": 8, "send": { "resolution": "1080p" } }, { "id": "4K", "tier": "gemini-omni-1.2-flash-4k", "usd": 1.1704, "per": 8, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "16:9", "9:16"
  ],
  "dur": { "min": 3, "max": 15, "default": 10, "presets": [ 5, 10, 15 ]
  },
  "img": { "field": "reference_images", "max": 10, "mention": "spaced"
  },
  "audio": true
 },
 {
  "id": "x13",
  "name": "Gemini Omni 1.1 Flash",
  "about": "Up to 4K, first and last frame",
  "score": 7,
  "api": "gemini-omni-1.1-flash",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "720p", "tier": "gemini-omni-1.1-flash-720p", "usd": 0.48, "per": 8, "send": { "resolution": "720p" } }, { "id": "1080p", "tier": "gemini-omni-1.1-flash-1080p", "usd": 0.72, "per": 8, "send": { "resolution": "1080p" } }, { "id": "4K", "tier": "gemini-omni-1.1-flash-4k", "usd": 1.44, "per": 8, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "16:9", "9:16"
  ],
  "dur": { "min": 3, "max": 10, "default": 10, "presets": [ 5, 10 ]
  },
  "img": { "field": "reference_images", "max": 10, "mention": "spaced"
  },
  "audio": true
 },
 {
  "id": "x14",
  "name": "MiniMax H3 Fast",
  "about": "Faster MiniMax, over 15 seconds costs double",
  "score": 7,
  "api": "minimax-h3-fast",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "minimax-h3-fast-480p", "usd": 0.32, "per": 8, "send": { "resolution": "480p" } }, { "id": "768p", "tier": "minimax-h3-fast-768p", "usd": 0.48, "per": 8, "send": { "resolution": "768p" } }, { "id": "1080p", "tier": "minimax-h3-fast-1080p", "usd": 0.752, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"
  ],
  "dur": { "min": 4, "max": 30, "default": 10, "longFrom": 16, "longTimes": 2, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "reference_images", "max": 9, "mention": "spaced"
  },
  "audio": false
 },
 {
  "id": "x15",
  "name": "MiniMax H3 Normal",
  "about": "Lower price, slower, with sound",
  "score": 6,
  "api": "minimax-h3-normal",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "minimax-h3-normal-480p", "usd": 0.14, "per": 8, "send": { "resolution": "480p" } }, { "id": "768p", "tier": "minimax-h3-normal-768p", "usd": 0.16, "per": 8, "send": { "resolution": "768p" } }, { "id": "1080p", "tier": "minimax-h3-normal-1080p", "usd": 0.2, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 5, "max": 15, "default": 10, "presets": [ 5, 10, 15 ]
  },
  "img": { "field": "reference_images", "max": 4, "mention": "spaced"
  },
  "audio": true
 },
 {
  "id": "x16",
  "name": "MiniMax H3 Max",
  "about": "Best MiniMax quality, up to 15 seconds",
  "score": 8,
  "api": "minimax-h3-max",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "minimax-h3-max-480p", "usd": 0.4, "per": 8, "send": { "resolution": "480p" } }, { "id": "768p", "tier": "minimax-h3-max-768p", "usd": 0.64, "per": 8, "send": { "resolution": "768p" } }, { "id": "1080p", "tier": "minimax-h3-max-1080p", "usd": 1.28, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [],
  "dur": { "min": 5, "max": 15, "default": 10, "presets": [ 5, 10, 15 ]
  },
  "img": { "field": "images", "max": 2, "frames": true, "mention": "plain"
  },
  "audio": false
 },
 {
  "id": "x17",
  "name": "MiniMax H3 Max Turbo",
  "about": "Faster MiniMax Max, up to 15 seconds",
  "score": 7,
  "api": "minimax-h3-max-turbo",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "q": [ { "id": "480p", "tier": "minimax-h3-max-turbo-480p", "usd": 0.2, "per": 8, "send": { "resolution": "480p" } }, { "id": "768p", "tier": "minimax-h3-max-turbo-768p", "usd": 0.32, "per": 8, "send": { "resolution": "768p" } }, { "id": "1080p", "tier": "minimax-h3-max-turbo-1080p", "usd": 0.64, "per": 8, "send": { "resolution": "1080p" } }
  ],
  "ratios": [],
  "dur": { "min": 5, "max": 15, "default": 10, "presets": [ 5, 10, 15 ]
  },
  "img": { "field": "images", "max": 2, "frames": true, "mention": "plain"
  },
  "audio": false
 },
 {
  "id": "x18",
  "name": "Nano Banana 3",
  "about": "Images and image editing",
  "score": 10,
  "api": "nano-banana-3",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-3-1k", "usd": 0.0228, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-3-2k", "usd": 0.0343, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-3-4k", "usd": 0.0771, "per": 1, "send": { "resolution": "4K" } }, { "id": "8K", "tier": "nano-banana-3-8k", "usd": 0.2313, "per": 1, "send": { "resolution": "8K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x19",
  "name": "Nano Banana 3 Fixed",
  "about": "Images and image editing",
  "score": 10,
  "api": "nano-banana-3-beta",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-3-beta-1k", "usd": 0.02, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-3-beta-2k", "usd": 0.02, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-3-beta-4k", "usd": 0.028, "per": 1, "send": { "resolution": "4K" } }, { "id": "8K", "tier": "nano-banana-3-beta-8k", "usd": 0.036, "per": 1, "send": { "resolution": "8K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x20",
  "name": "Nano Banana 2.1",
  "about": "Images and image editing",
  "score": 9,
  "api": "nano-banana-2.1",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2.1-1k", "usd": 0.016, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-2.1-2k", "usd": 0.016, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-2.1-4k", "usd": 0.024, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x21",
  "name": "Nano Banana 2.1 Official",
  "about": "Images and image editing",
  "score": 9,
  "api": "nano-banana-2.1-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2.1-std-1k", "usd": 0.0228, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-2.1-std-2k", "usd": 0.0343, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-2.1-std-4k", "usd": 0.0771, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x22",
  "name": "Nano Banana 2",
  "about": "Images and image editing",
  "score": 8,
  "api": "nano-banana-2",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2-1k", "usd": 0.015, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-2-2k", "usd": 0.015, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-2-4k", "usd": 0.022, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x23",
  "name": "Nano Banana 2 Official",
  "about": "Images and image editing",
  "score": 8,
  "api": "nano-banana-2-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2-std-1k", "usd": 0.037, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-2-std-2k", "usd": 0.0554, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-2-std-4k", "usd": 0.0832, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x24",
  "name": "Nano Banana 2 Lite",
  "about": "Images and image editing",
  "score": 7,
  "api": "nano-banana-2-lite",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2-lite-1k", "usd": 0.013, "per": 1, "send": { "resolution": "1K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x25",
  "name": "Nano Banana 2 Lite Official",
  "about": "Images and image editing",
  "score": 7,
  "api": "nano-banana-2-lite-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-2-lite-std-1k", "usd": 0.0185, "per": 1, "send": { "resolution": "1K" } }
  ],
  "ratios": [ "1:1", "1:4", "1:8", "2:3", "3:2", "3:4", "4:1", "4:3", "4:5", "5:4", "8:1", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x26",
  "name": "Nano Banana",
  "about": "Images and image editing",
  "score": 6,
  "api": "nano-banana",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-1k", "usd": 0.012, "per": 1, "send": { "resolution": "1K" } }
  ],
  "ratios": [ "1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 3, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x27",
  "name": "Nano Banana Pro Official",
  "about": "Images and image editing",
  "score": 9,
  "api": "nano-banana-pro-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "nano-banana-pro-std-1k", "usd": 0.0739, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "nano-banana-pro-std-2k", "usd": 0.0739, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "nano-banana-pro-std-4k", "usd": 0.132, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9", "auto"
  ],
  "img": { "field": "images", "max": 14, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x28",
  "name": "GPT Image 2.6 Flare",
  "about": "Images and image editing",
  "score": 9,
  "api": "gpt-image-2.6-flare",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.6-flare-1k", "usd": 0.0338, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.6-flare-2k", "usd": 0.0687, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.6-flare-4k", "usd": 0.1142, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x29",
  "name": "GPT Image 2.6 Sunburst",
  "about": "Images and image editing",
  "score": 9,
  "api": "gpt-image-2.6-sunburst",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.6-sunburst-1k", "usd": 0.0338, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.6-sunburst-2k", "usd": 0.0687, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.6-sunburst-4k", "usd": 0.1142, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x30",
  "name": "GPT Image 2.6 Flare Fixed",
  "about": "Images and image editing",
  "score": 9,
  "api": "gpt-image-2.6-flare-beta",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.6-flare-beta-1k", "usd": 0.005, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.6-flare-beta-2k", "usd": 0.04, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.6-flare-beta-4k", "usd": 0.04, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "5:4", "4:5", "4:3", "3:4", "3:2", "2:3", "16:9", "9:16", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x31",
  "name": "GPT Image 2.6 Sunburst Fixed",
  "about": "Images and image editing",
  "score": 9,
  "api": "gpt-image-2.6-sunburst-beta",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.6-sunburst-beta-1k", "usd": 0.005, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.6-sunburst-beta-2k", "usd": 0.045, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.6-sunburst-beta-4k", "usd": 0.045, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "1:1", "5:4", "4:5", "4:3", "3:4", "3:2", "2:3", "16:9", "9:16", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x32",
  "name": "GPT Image 2 Official",
  "about": "Images and image editing",
  "score": 8,
  "api": "gpt-image-2-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2-std-1k", "usd": 0.0421, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2-std-2k", "usd": 0.0856, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2-std-4k", "usd": 0.1423, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "estimate": true
 },
 {
  "id": "x33",
  "name": "GPT Image 2.5 Flare Official",
  "about": "Images and image editing",
  "score": 8,
  "api": "gpt-image-2.5-flare-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.5-flare-std-1k", "usd": 0.0105, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.5-flare-std-2k", "usd": 0.0214, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.5-flare-std-4k", "usd": 0.0356, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "estimate": true
 },
 {
  "id": "x34",
  "name": "GPT Image 2.5 Sunburst Official",
  "about": "Images and image editing",
  "score": 8,
  "api": "gpt-image-2.5-sunburst-std",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "gpt-image-2.5-sunburst-std-1k", "usd": 0.0105, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "gpt-image-2.5-sunburst-std-2k", "usd": 0.0214, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "gpt-image-2.5-sunburst-std-4k", "usd": 0.0356, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "estimate": true
 },
 {
  "id": "x35",
  "name": "FLUX 3.1",
  "about": "Images and image editing",
  "score": 8,
  "api": "flux-3.1-image",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "Fast 1K", "tier": "flux-3.1-image-fast-1k", "usd": 0.015, "per": 1, "send": { "resolution": "1K", "quality": "fast" } }, { "id": "Fast 2K", "tier": "flux-3.1-image-fast-2k", "usd": 0.04, "per": 1, "send": { "resolution": "2K", "quality": "fast" } }, { "id": "Fast 4K", "tier": "flux-3.1-image-fast-4k", "usd": 0.11, "per": 1, "send": { "resolution": "4K", "quality": "fast" } }, { "id": "Quality 1K", "tier": "flux-3.1-image-quality-1k", "usd": 0.03, "per": 1, "send": { "resolution": "1K", "quality": "quality" } }, { "id": "Quality 2K", "tier": "flux-3.1-image-quality-2k", "usd": 0.06, "per": 1, "send": { "resolution": "2K", "quality": "quality" } }, { "id": "Quality 4K", "tier": "flux-3.1-image-quality-4k", "usd": 0.28, "per": 1, "send": { "resolution": "4K", "quality": "quality" } }
  ],
  "ratios": [ "21:9", "2:1", "16:9", "3:2", "7:5", "4:3", "5:4", "1:1", "4:5", "3:4", "5:7", "2:3", "9:16", "1:2"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x36",
  "name": "Qwen Image 2.1",
  "about": "Images and image editing",
  "score": 7,
  "api": "qwen-image-2.1",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "qwen-image-2.1-1k", "usd": 0.01, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "qwen-image-2.1-2k", "usd": 0.048, "per": 1, "send": { "resolution": "2K" } }
  ],
  "ratios": [ "auto", "1:1", "4:3", "3:4", "3:2", "2:3", "16:9", "9:16", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x37",
  "name": "Seedream 5 Pro",
  "about": "Images and image editing",
  "score": 8,
  "api": "seedream-5-pro",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "seedream-5-pro-1k", "usd": 0.0344, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "seedream-5-pro-2k", "usd": 0.0688, "per": 1, "send": { "resolution": "2K" } }
  ],
  "ratios": [ "auto", "1:1", "4:3", "3:4", "16:9", "9:16", "3:2", "2:3", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  }
 },
 {
  "id": "x38",
  "name": "Seedream 5 Lite",
  "about": "Images and image editing",
  "score": 7,
  "api": "seedream-5-lite",
  "refUsd": 0.002,
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "2K", "tier": "seedream-5-lite-2k", "usd": 0.0252, "per": 1, "send": { "resolution": "2K" } }
  ],
  "ratios": [ "auto", "1:1", "4:3", "3:4", "16:9", "9:16", "3:2", "2:3"
  ],
  "img": { "field": "images", "max": 6, "mention": "plain"
  }
 },
 {
  "id": "x39",
  "name": "Seedream 5.5 Fixed",
  "about": "Images and image editing",
  "score": 8,
  "api": "seedream-5.5-beta",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "seedream-5.5-beta-1k", "usd": 0.017, "per": 1, "send": { "resolution": "1K" } }, { "id": "1.5K", "tier": "seedream-5.5-beta-1.5k", "usd": 0.025, "per": 1, "send": { "resolution": "1.5K" } }, { "id": "2K", "tier": "seedream-5.5-beta-2k", "usd": 0.025, "per": 1, "send": { "resolution": "2K" } }, { "id": "3K", "tier": "seedream-5.5-beta-3k", "usd": 0.06, "per": 1, "send": { "resolution": "3K" } }
  ],
  "ratios": [ "auto", "1:1", "4:3", "3:4", "16:9", "9:16", "2:3", "3:2", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  }
 },
 {
  "id": "x40",
  "name": "Kling Image V4",
  "about": "Images and image editing",
  "score": 8,
  "api": "kling-image-v4",
  "refUsd": 0.0026,
  "kind": "image",
  "unit": "image",
  "promptMax": 20000,
  "q": [ { "id": "2K", "tier": "kling-image-v4-2k", "usd": 0.0593, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "kling-image-v4-4k", "usd": 0.0893, "per": 1, "send": { "resolution": "4K" } }, { "id": "8K", "tier": "kling-image-v4-8k", "usd": 0.1486, "per": 1, "send": { "resolution": "8K" } }
  ],
  "ratios": [ "auto", "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "kling"
  },
  "perInputImage": true,
  "fixed": { "n": 1
  }
 },
 {
  "id": "x41",
  "name": "MiniMax H3 Image",
  "about": "Images and image editing",
  "score": 7,
  "api": "minimax-h3-image",
  "refUsd": 0.00215,
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "minimax-h3-image-1k", "usd": 0.0157, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "minimax-h3-image-2k", "usd": 0.0157, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "minimax-h3-image-4k", "usd": 0.0484, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x42",
  "name": "MiniMax H3 Image Fast",
  "about": "Images and image editing",
  "score": 7,
  "api": "minimax-h3-image-highspeed",
  "refUsd": 0.004301,
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "minimax-h3-image-highspeed-1k", "usd": 0.0266, "per": 1, "send": { "resolution": "1K" } }, { "id": "2K", "tier": "minimax-h3-image-highspeed-2k", "usd": 0.0266, "per": 1, "send": { "resolution": "2K" } }, { "id": "4K", "tier": "minimax-h3-image-highspeed-4k", "usd": 0.092, "per": 1, "send": { "resolution": "4K" } }
  ],
  "ratios": [ "auto", "1:1", "3:2", "2:3", "4:3", "3:4", "5:4", "4:5", "16:9", "9:16", "2:1", "1:2", "3:1", "1:3", "21:9", "9:21"
  ],
  "img": { "field": "images", "max": 16, "mention": "plain"
  },
  "fixed": { "output_format": "png"
  },
  "estimate": true
 },
 {
  "id": "x43",
  "name": "Grok Imagine Image 2.0",
  "about": "Images and image editing",
  "score": 7,
  "api": "grok-imagine-image-2.0",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "1K", "tier": "grok-imagine-image-2.0-1k", "usd": 0.026, "per": 1, "send": {} }
  ],
  "ratios": [ "auto", "1:1", "2:3", "3:2", "16:9", "9:16"
  ],
  "img": { "field": "images", "max": 5, "mention": "plain"
  }
 },
 {
  "id": "x44",
  "name": "Image Lite",
  "about": "Images and image editing",
  "score": 6,
  "api": "muse-image",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "Standard", "tier": "muse-image-base", "usd": 0.009, "per": 1, "send": {} }
  ],
  "ratios": [ "auto", "1:1", "16:9", "9:16", "4:3", "3:4", "2:3", "4:5", "21:9"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  }
 },
 {
  "id": "x45",
  "name": "Image Lite 2",
  "about": "Images and image editing",
  "score": 7,
  "api": "muse-image-2",
  "kind": "image",
  "unit": "image",
  "promptMax": 5000,
  "q": [ { "id": "Standard", "tier": "muse-image-2-image", "usd": 0.008, "per": 1, "send": {} }
  ],
  "ratios": [ "auto", "1:1", "16:9", "9:16", "4:3", "3:4"
  ],
  "img": { "field": "images", "max": 10, "mention": "plain"
  }
 },
 {
  "id": "x46",
  "name": "Suno V6",
  "about": "Full songs with vocals",
  "score": 9,
  "kind": "audio",
  "unit": "song",
  "promptMax": 3000,
  "fixed": { "action": "generate", "instrumental": false
  },
  "q": [ { "id": "Song", "tier": "suno-v6-generate", "per": 1, "usd": 0.1, "send": {} }
  ],
  "api": "suno-v6",
  "ratios": []
 },
 {
  "id": "x47",
  "name": "Suno V6 Wild",
  "about": "Songs, more experimental",
  "score": 8,
  "kind": "audio",
  "unit": "song",
  "promptMax": 3000,
  "fixed": { "action": "generate", "instrumental": false
  },
  "q": [ { "id": "Song", "tier": "suno-v6-wild-generate", "per": 1, "usd": 0.1, "send": {} }
  ],
  "api": "suno-v6-wild",
  "ratios": []
 },
 {
  "id": "x48",
  "name": "Suno V6 Mini",
  "about": "Songs, quick",
  "score": 7,
  "kind": "audio",
  "unit": "song",
  "promptMax": 3000,
  "fixed": { "action": "generate", "instrumental": false
  },
  "q": [ { "id": "Song", "tier": "suno-v6-mini-generate", "per": 1, "usd": 0.1, "send": {} }
  ],
  "api": "suno-v6-mini",
  "ratios": []
 },
 {
  "id": "x49",
  "name": "Lyria 4",
  "about": "Full songs with vocals",
  "score": 9,
  "kind": "audio",
  "unit": "song",
  "promptMax": 5000,
  "fixed": { "action": "generate"
  },
  "q": [ { "id": "Song", "tier": "lyria-4-generate", "per": 1, "usd": 0.08, "send": {} }
  ],
  "api": "lyria-4",
  "ratios": []
 },
 {
  "id": "x50",
  "name": "Lyria 3.5",
  "about": "Songs and music",
  "score": 8,
  "kind": "audio",
  "unit": "song",
  "promptMax": 5000,
  "fixed": { "action": "generate"
  },
  "q": [ { "id": "Song", "tier": "lyria-3.5-generate", "per": 1, "usd": 0.07, "send": {} }
  ],
  "api": "lyria-3.5",
  "ratios": []
 },
 {
  "id": "x51",
  "name": "Lyria 3 Pro",
  "about": "Songs and music",
  "score": 8,
  "kind": "audio",
  "unit": "song",
  "promptMax": 5000,
  "fixed": { "action": "generate"
  },
  "q": [ { "id": "Song", "tier": "lyria-3-pro-generate", "per": 1, "usd": 0.07, "send": {} }
  ],
  "api": "lyria-3-pro",
  "ratios": []
 },
 {
  "id": "x52",
  "name": "Voice (text to speech)",
  "about": "Reads your text aloud",
  "score": 8,
  "kind": "audio",
  "unit": "1k",
  "promptMax": 10000,
  "q": [ { "id": "Voice", "tier": "seed-tts-3.0-other", "per": 1, "usd": 0.02096, "send": {} }
  ],
  "api": "seed-tts-3.0",
  "ratios": []
 },
 {
  "id": "x53",
  "name": "Video Lite",
  "about": "720p videos with sound",
  "score": 6,
  "api": "muse-video-2",
  "kind": "video",
  "unit": "second",
  "promptMax": 5000,
  "fractional": true,
  "q": [ { "id": "720p", "tier": "muse-video-2-720p", "usd": 0.08, "per": 8, "send": { "resolution": "720p", "generate_audio": true } }
  ],
  "ratios": [ "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"
  ],
  "dur": { "min": 4, "max": 30, "default": 10, "presets": [ 5, 10, 15, 30 ]
  },
  "img": { "field": "reference_images", "max": 20, "mention": "keep"
  },
  "audio": true
 }
];
