import json
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser

class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
    def handle_data(self, data):
        self.parts.append(data)

def excerpt(value):
    parser = PlainText()
    parser.feed(value or '')
    text = ' '.join(' '.join(parser.parts).split())
    return text[:200].rsplit(' ', 1)[0] + '…' if len(text) > 200 else text

from urllib.parse import urlparse

# Try multiple feeds so one unavailable provider does not block the site.
feeds = [
    "https://news.google.com/rss/search?q=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&hl=ru&gl=RU&ceid=RU:ru",
    "https://news.google.com/rss/search?q=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&hl=ru&gl=US&ceid=US:ru",
    "https://www.espn.com/espn/rss/soccer/news",
]
items = []
for url in feeds:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 FootballGameNews/1.0"})
        with urllib.request.urlopen(req, timeout=30) as response:
            root = ET.fromstring(response.read())
        for item in root.findall("./channel/item")[:12]:
            title = item.findtext("title", "").strip()
            link = item.findtext("link", "").strip()
            source = item.findtext("source", "").strip() or urlparse(link).netloc
            if title and urlparse(link).scheme == "https":
                items.append({"title": title, "url": link, "source": source, "date": item.findtext("pubDate", ""), "summary": excerpt(item.findtext("description", ""))})
        if items:
            break
    except Exception as exc:
        print("Feed unavailable:", url, exc)
if not items:
    raise RuntimeError("No news available; keeping previous feed")
Path("news-feed.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
# Embed the same feed in the page so it works even if JSON loading fails.
page = Path("index.html")
html = page.read_text(encoding="utf-8")
import re
payload = json.dumps(items, ensure_ascii=False).replace("<", "\\u003c")
html = re.sub(r'(<script id="embeddedNews" type="application/json">).*?(</script>)', lambda m: m.group(1) + payload + m.group(2), html, flags=re.S)
page.write_text(html, encoding="utf-8")
