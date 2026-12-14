let swRegistration = null;

function buildGoldNotificationIcon() {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.fillStyle = "#0B0908";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "#D7B363";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#E8C574";
    ctx.font = "bold 76px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("14", 128, 134);

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

export async function registerCafeServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  if (!window.isSecureContext) return null;
  try {
    swRegistration = await navigator.serviceWorker.register("/sw.js");
    return swRegistration;
  } catch {
    return null;
  }
}

export async function requestOrderNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (!window.isSecureContext) return "insecure";

  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";

  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export async function sendOrderConfirmedNotification({
  displayTable = "",
  total = 0,
  currency = "DH",
  lang = "ar"
}) {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (!window.isSecureContext || Notification.permission !== "granted") return false;

  const copy = {
    ar: {
      title: "✅ تم قبول طلبك — Café Le 14",
      body: `${displayTable} • المجموع ${total} ${currency} • جاري التحضير الآن`
    },
    fr: {
      title: "✅ Commande acceptée — Café Le 14",
      body: `${displayTable} • Total ${total} ${currency} • En cours de préparation`
    },
    en: {
      title: "✅ Order Accepted — Café Le 14",
      body: `${displayTable} • Total ${total} ${currency} • Preparing your order`
    },
    it: {
      title: "✅ Ordine accettato — Café Le 14",
      body: `${displayTable} • Totale ${total} ${currency} • In preparazione`
    }
  }[lang] || {
    title: "✅ تم قبول طلبك — Café Le 14",
    body: `${displayTable} • ${total} ${currency}`
  };

  const icon = buildGoldNotificationIcon();
  const options = {
    body: copy.body,
    icon: icon || undefined,
    badge: icon || undefined,
    tag: "le14-order-confirmed",
    renotify: true,
    vibrate: [220, 100, 220, 100, 300],
    requireInteraction: false
  };

  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration());
    if (reg && "showNotification" in reg) {
      await reg.showNotification(copy.title, options);
      return true;
    }
  } catch {}

  try {
    new Notification(copy.title, options);
    return true;
  } catch {
    return false;
  }
}
