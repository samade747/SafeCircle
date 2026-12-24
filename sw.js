self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("SafeCircle", {
      body: "Open SafeCircle to review a circle alert.",
      tag: "circle-alert",
      renotify: true,
      requireInteraction: true,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => list[0]?.focus() || clients.openWindow("/")),
  );
});
