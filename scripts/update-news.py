import json, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
url = "https://news.google.com/rss/search?q=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&hl=ru&gl=RU&ceid=RU:ru"
req = urllib.request.Request(url, headers={"User-Agent": "FootballGameNews/1.0"})
with urllib.request.urlopen(req, timeout=30) as response:
    root = ET.fromstring(response.read())
items = []
for item in root.findall("./channel/item")[:12]:
    title = item.findtext("title", "").strip()
    link = item.findtext("link", "").strip()
    source = item.findtext("source", "").strip()
    if title and urlparse(link).scheme == "https":
        items.append({"title": title, "url": link, "source": source, "date": item.findtext("pubDate", "")})
if not items:
    raise RuntimeError("Empty feed; keeping previous news")
Path("news-feed.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
