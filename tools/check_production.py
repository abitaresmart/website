"""Check the published routes and the legacy redirects emitted by Jekyll."""

import re
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ORIGIN = "https://abitaresmart.com"


def fetch(route):
    # The host refuses Python's default "Python-urllib" user agent (403), so name the client.
    request = Request(ORIGIN + route, headers={"User-Agent": "abitaresmart-production-check"})
    with urlopen(request, timeout=15) as response:
        return response.geturl(), response.read().decode("utf-8")


sitemap = ElementTree.fromstring(fetch("/sitemap.xml")[1])
indexed = {entry.text for entry in sitemap.findall(".//{*}loc")}
routes = {
    "/": "it", "/en/": "en", "/contatti/": "it", "/en/contact/": "en",
    "/blog/": "it", "/en/journal/": "en", "/chi-siamo/": "it", "/en/about/": "en",
    "/soluzioni/casa-esistente/": "it", "/en/services/existing-home/": "en",
    "/soluzioni/ristrutturazione/": "it", "/en/services/renovation/": "en",
    "/privacy/": "it", "/en/privacy/": "en", "/termini/": "it", "/en/terms/": "en",
    "/progetti/": "it", "/en/projects/": "en",
    "/progetti/quadro-giornata-di-casa/": "it", "/en/projects/a-frame-for-the-family-day/": "en",
}
for route, language in routes.items():
    _, html = fetch(route)
    assert re.search(rf'<html\s[^>]*\blang=["\']?{language}(?=["\'\s>])', html), route
    assert ORIGIN + route in indexed, f"Missing from sitemap: {route}"

for file in sorted(Path("_pages/legacy").rglob("*.html")):
    legacy, target = re.search(
        r"^permalink: (.+)\nredirect_to: (.+)$", file.read_text(), re.M
    ).groups()
    final, html = fetch(legacy)
    assert final == ORIGIN + target or re.search(
        r'url=\s*' + re.escape(target) + r'(?=["\'\s>])', html
    ), f"Missing redirect from {legacy} to {target}"
    assert ORIGIN + legacy not in indexed, f"Legacy URL listed in sitemap: {legacy}"

print("Production routes, sitemap and legacy redirects passed.")
