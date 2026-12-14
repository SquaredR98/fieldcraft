import type { VideoConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { safeUrl } from "../../utils/safe-url";

// What the YouTube and Vimeo players need, and no more: an embed cannot
// navigate the page it sits in.
const EMBED_SANDBOX =
  "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox";

/** The embed URL with its player options as a proper query string. */
function embedSrc(base: string, options: Record<string, boolean | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, on] of Object.entries(options)) {
    if (on) query.set(key, "1");
  }
  const qs = query.toString();
  return qs ? `${base}?${qs}` : base;
}

/**
 * Extract YouTube video ID from various URL formats
 */
function extractYouTubeId(url: string): string {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&?/]+)/
  );
  return match?.[1] ?? url;
}

/**
 * Extract Vimeo video ID from URL
 */
function extractVimeoId(url: string): string {
  const match = url.match(/vimeo\.com\/(\d+)/);
  return match?.[1] ?? url;
}

export function VideoField({ field, value: _value, error: _error, touched: _touched, disabled: _disabled, readonly: _readonly, onChange: _onChange, onBlur: _onBlur, onFocus: _onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as VideoConfig | undefined;

  if (!config?.src || !config?.provider) return null;

  const widthStyle = config.width ? { maxWidth: config.width } : {};

  // Render YouTube embed
  if (config.provider === "youtube") {
    const videoId = extractYouTubeId(config.src);
    const embedUrl = embedSrc(`https://www.youtube.com/embed/${videoId}`, {
      autoplay: config.autoplay,
      mute: config.muted,
    });

    return (
      <div className="fc-video" style={widthStyle}>
        <div className="fc-video__aspect">
          <iframe
            src={embedUrl}
            title={field.label || t("video.youtube")}
            className="fc-video__iframe"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            sandbox={EMBED_SANDBOX}
          />
        </div>
      </div>
    );
  }

  // Render Vimeo embed
  if (config.provider === "vimeo") {
    const videoId = extractVimeoId(config.src);
    const embedUrl = embedSrc(`https://player.vimeo.com/video/${videoId}`, {
      autoplay: config.autoplay,
      muted: config.muted,
    });

    return (
      <div className="fc-video" style={widthStyle}>
        <div className="fc-video__aspect">
          <iframe
            src={embedUrl}
            title={field.label || t("video.vimeo")}
            className="fc-video__iframe"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            sandbox={EMBED_SANDBOX}
          />
        </div>
      </div>
    );
  }

  // Render native HTML5 video for direct URLs
  if (config.provider === "url") {
    return (
      <div className="fc-video" style={widthStyle}>
        <video
          src={safeUrl(config.src, "media")}
          poster={safeUrl(config.poster, "media")}
          controls
          autoPlay={config.autoplay}
          muted={config.muted}
          className="fc-video__native"
          style={config.height ? { height: config.height } : undefined}
        >
          {t("video.unsupported")}
        </video>
      </div>
    );
  }

  return null;
}
