"""Exercise the static rehearsal on loopback with a controlled monotonic clock."""
import functools
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

class Browser(unittest.TestCase):
    def setUp(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(
            Handler, directory=str(Path(__file__).resolve().parents[2])))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        driver = sync_playwright().start()
        self.addCleanup(driver.stop)
        browser = driver.chromium.launch(executable_path="/usr/bin/chromium")
        self.addCleanup(browser.close)
        self.page = p = browser.new_context().new_page()
        self.errors = []
        base = f"http://127.0.0.1:{server.server_port}/"
        p.on("pageerror", lambda e: self.errors.append(str(e)))
        p.on("request", lambda r: None if r.url.startswith(base) else self.errors.append(r.url))
        p.add_init_script("window.ms=0; performance.now=()=>window.ms")
        p.goto(base+"campaign/B1/")
        p.locator("a[href='rehearsal.html']").click()
        p.click("#begin")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def fill(self):
        self.page.select_option("select[name=disposition]", "clarify")
        for field in ["answer","source_references","rationale","clarification_question"]:
            self.page.fill(f"[name={field}]", "<b>practice</b>")

    def test_lock(self):
        p = self.page
        self.assertFalse(p.is_visible("#recall"))
        p.click("form button")
        self.assertTrue(p.is_visible("form"))
        self.fill()
        p.click("#toggle")
        p.evaluate("ms=480000")
        p.click("#toggle")
        p.evaluate("ms=600000")
        p.click("form button")
        self.assertIn("locked", p.inner_text("#result"))
        self.assertIn("Active 480000 ms", p.inner_text("#summary"))
        self.assertTrue(p.is_disabled("[name=answer]"))
        self.assertTrue(p.is_visible("#recall"))
        self.assertEqual(p.evaluate("localStorage.length+sessionStorage.length"), 0)
        p.click("#reset")
        p.click("#begin")
        self.assertEqual(p.input_value("[name=answer]"), "")

    def test_timeout(self):
        self.page.evaluate("ms=600001")
        self.page.wait_for_selector("#finished")
        self.assertIn("expired", self.page.inner_text("#result"))
        self.assertFalse(self.page.is_visible("#workspace"))

    def test_layout(self):
        p = self.page
        for width in (320, 390, 768, 1280):
            p.set_viewport_size({"width":width,"height":800})
            self.assertTrue(p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        p.keyboard.press("Tab")
        self.assertEqual(p.evaluate("document.activeElement.name"), "disposition")
        self.assertTrue(p.pdf(format="A4").startswith(b"%PDF"))

if __name__ == "__main__":
    unittest.main()
