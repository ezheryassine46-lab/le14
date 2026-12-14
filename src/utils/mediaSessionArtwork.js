let cachedArtworkUrl = null;

function generateGoldLogoDataUrl() {
  if (cachedArtworkUrl) return cachedArtworkUrl;
  if (typeof document === "undefined") return "";

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Obsidian luxury background
    const bgGrad = ctx.createRadialGradient(256, 210, 40, 256, 256, 320);
    bgGrad.addColorStop(0, "#231810");
    bgGrad.addColorStop(1, "#09090A");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle gold border ring
    ctx.strokeStyle = "rgba(215, 179, 99, 0.45)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();

    // Gold gradient
    const gold = ctx.createLinearGradient(140, 130, 370, 380);
    gold.addColorStop(0, "#F5DC9B");
    gold.addColorStop(0.5, "#D7B363");
    gold.addColorStop(1, "#A87C2D");

    // Steam curves
    ctx.strokeStyle = gold;
    ctx.lineCap = "round";
    ctx.lineWidth = 11;
    [220, 256, 292].forEach((sx, i) => {
      ctx.beginPath();
      ctx.moveTo(sx, 185);
      ctx.bezierCurveTo(sx - 12, 160, sx + 12, 140, sx, 118 - i * 4);
      ctx.stroke();
    });

    // Espresso cup silhouette
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(165, 210);
    ctx.lineTo(347, 210);
    ctx.quadraticCurveTo(342, 315, 256, 322);
    ctx.quadraticCurveTo(170, 315, 165, 210);
    ctx.closePath();
    ctx.fill();

    // Cup handle
    ctx.strokeStyle = gold;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(348, 255, 30, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Saucer plate
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.ellipse(256, 342, 118, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brand typography
    ctx.fillStyle = "#F5E2B8";
    ctx.font = "bold 36px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("CAFÉ LE 14", 256, 408);

    cachedArtworkUrl = canvas.toDataURL("image/png");
    return cachedArtworkUrl;
  } catch {
    return "";
  }
}

export function syncLockScreenMediaSession({
  liveOrder = null,
  displayTable = "",
  lang = "ar"
}) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

  try {
    const artworkSrc = generateGoldLogoDataUrl();
    let title = "Café Le 14 • Salon de Thé & Lounge";
    let artist = displayTable || "Salon de Thé • Lounge";

    if (liveOrder?.status === "pending") {
      title =
        lang === "ar"
          ? "⏳ طلبك قيد الانتظار..."
          : lang === "fr"
          ? "⏳ Commande en attente..."
          : "⏳ Order awaiting barman...";
      artist = `${displayTable} • Café Le 14`;
    } else if (liveOrder?.status === "confirmed") {
      title =
        lang === "ar"
          ? "✅ تم قبول طلبك! جاري التحضير"
          : lang === "fr"
          ? "✅ Commande acceptée ! En préparation"
          : "✅ Order accepted! Preparing now";
      artist = `${displayTable} • Café Le 14`;
    }

    navigator.mediaSession.metadata = new window.MediaMetadata({
      title,
      artist,
      album: "Café Le 14",
      artwork: artworkSrc
        ? [
            { src: artworkSrc, sizes: "512x512", type: "image/png" },
            { src: artworkSrc, sizes: "192x192", type: "image/png" }
          ]
        : []
    });
  } catch {}
}
