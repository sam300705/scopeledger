# Local Chromium layout checks

Run `CHROMIUM_PATH=/usr/bin/chromium node --test tests/responsive-browser.cjs` with the local fictional demo on localhost port 5173. Set SCREENSHOT_DIR to an existing private directory for captures.

At 768 CSS pixels, Change requests originally stretched to 871 pixels and Team access to 868. At 320 pixels some currency totals were clipped even when the page width looked correct. Compact tables required horizontal scrolling and navigation stayed open after mobile selection.

After 6de2423, all eight top-level agency views fit at 320, 375, 390, 768, 1024, 1366, 1440 and 1920 pixels wide by 900 high. The test checks document width and overflow in visible stat values, request and member tables and request tabs. Mobile selection dismissed navigation. Selected screenshots were also inspected. The signed-out page passed the same eight document width checks. Its fictional calculator changed from $340 to $425 with one extra hour, showed no charge for an included edit and withheld a price for translation. The browser observed only GET requests.

Coverage excludes exhaustive dialogs, physical devices, assistive technology and a full contrast audit. Agency checks use reduced motion.
