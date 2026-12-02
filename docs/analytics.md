# Google Tag Manager

The page initializes `dataLayer` and queues the GTM startup event in the HTML. It records the initial URL, referrer, and timestamp even while the container download is pending.

The existing container (`GTM-MLSQLMRK`) loads once, on the first pointer, touch, keyboard, or scroll event, or 3.5 seconds after the window load event. The startup event remains in the queue for the container's existing page view configuration. The site does not send a second page view. WhatsApp and form events use the same queue before and after the container loads.

Use GTM Preview or GA DebugView to check delivery when changing container settings. If the initial tag needs to report the landing URL after early client navigation, configure it to read the queued `page_location` and `page_referrer` values. A visit that ends before the container loads cannot be recorded by this client-side configuration.
