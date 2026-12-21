// Turns our settings into what each kie.ai model expects.
function buildTask({ model = "studio", quality, prompt, ratio, duration, images = [], videos = [], audios = [], previousVideo = null }) {
  if (model === "pro") {
    // HappyWan names references "Image1", not "@Image1"
    const input = { prompt: prompt.replace(/@(Image|Video|Audio)(\d+)/g, "$1$2"), resolution: quality.toUpperCase(), aspect_ratio: ratio === "auto" ? "adaptive" : ratio, duration, audio: true, output_format: "mp4", nsfw_checker: false };
    if (images.length) input.reference_image_urls = images;
    if (videos.length) input.reference_video_urls = videos;
    if (audios.length) input.reference_audio_urls = audios;
    if (images.length || videos.length || audios.length) input.reference_task_type = "reference"; // never "edit": its length (and price) can't be set
    return { model: "happywan/video", input };
  }
  if (model === "picture") {
    const input = { prompt: prompt.replace(/@Image(\d+)/g, "image $1"), aspect_ratio: ratio, size: quality, output_format: "png", background: "auto", nsfw_checker: false };
    if (images.length) input.image_urls = images;
    return { model: images.length ? "seedream/5-5-image-to-image" : "seedream/5-5-text-to-image", input };
  }
  if (model === "veo") {
    // Veo 3.1 Lite (the only tier kie.ai still runs). 1 image = first frame, 2 = first and last frame.
    const input = { model: "veo3_lite", prompt: prompt.replace(/@Image(\d+)/g, "image $1"), aspect_ratio: ratio === "auto" ? "Auto" : ratio, resolution: quality, duration, generation_type: images.length ? "FIRST_AND_LAST_FRAMES_2_VIDEO" : "TEXT_2_VIDEO" };
    if (images.length) input.image_urls = images.slice(0, 2);
    return { model: "veo-3-1", input };
  }
  if (model === "grok") {
    // Grok Imagine Video 1.5: one image is required; it is named @image1 in the prompt.
    const input = { prompt: prompt.replace(/@Image(\d+)/g, "@image$1"), image_urls: images.slice(0, 1), aspect_ratio: ratio, resolution: quality, duration, enable_audio: true, nsfw_checker: false };
    return { model: "grok-imagine-video-1-5-preview", input };
  }
  const input = { prompt, ratio, duration, resolution: "720p", nsfw_checker: false };
  if (images.length) input.reference_images = images;
  if (videos.length) input.reference_videos = videos;
  if (audios.length) input.reference_audios = audios;
  if (previousVideo) input.previous_video = previousVideo;
  return { model: "muse/video-2-0", input };
}

module.exports = { buildTask };
