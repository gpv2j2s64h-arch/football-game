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
import re

def clean_title(value):
    """Remove a source URL accidentally appended to an RSS headline."""
    return re.sub(r"\s+[-–—]\s+https?://[^\s]+\s*$", "", value or "").strip()

def title_key(value):
    """Normalize a headline so feed variants do not create duplicate cards."""
    return re.sub(r"[^\w]+", " ", value.lower().replace("ё", "е")).strip()

def image_url(item):
    candidates = []
    for tag in (
        "{http://search.yahoo.com/mrss/}thumbnail",
        "{http://search.yahoo.com/mrss/}content",
        "enclosure",
    ):
        node = item.find(tag)
        if node is not None:
            candidates.append(node.attrib.get("url", ""))
    # Some feeds put the image directly inside the HTML description.
    class ImageFinder(HTMLParser):
        def __init__(self):
            super().__init__()
            self.urls = []
        def handle_starttag(self, tag, attrs):
            if tag == "img":
                self.urls.extend(v for k, v in attrs if k == "src")
    finder = ImageFinder()
    finder.feed(item.findtext("description", "") or "")
    candidates.extend(finder.urls)
    for candidate in candidates:
        try:
            parsed = urlparse(candidate)
            if parsed.scheme == "https" and parsed.netloc:
                return candidate
        except Exception:
            pass
    return ""

def clean_summary(description, title, source):
    value = excerpt(description)
    norm = lambda x: re.sub(r"[^\w]+", " ", x.lower().replace("ё", "е")).strip()
    t, v, src = norm(title), norm(value), norm(source)
    if src and t.endswith(" " + src): t = t[:-(len(src)+1)].strip()
    if src and v.endswith(" " + src): v = v[:-(len(src)+1)].strip()
    return value if v and v != t and not v.startswith(t + " ") else ""

# Try multiple feeds so one unavailable provider does not block the site.
feeds = [
    "https://news.google.com/rss/search?q=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&hl=ru&gl=RU&ceid=RU:ru",
    "https://news.google.com/rss/search?q=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&hl=ru&gl=US&ceid=US:ru",
    "https://www.espn.com/espn/rss/soccer/news",
]
items = []
seen_titles = set()
for url in feeds:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 FootballGameNews/1.0"})
        with urllib.request.urlopen(req, timeout=30) as response:
            root = ET.fromstring(response.read())
        for item in root.findall("./channel/item")[:12]:
            title = clean_title(item.findtext("title", "").strip())
            link = item.findtext("link", "").strip()
            source = item.findtext("source", "").strip() or urlparse(link).netloc
            key = title_key(title)
            if title and key not in seen_titles and urlparse(link).scheme == "https":
                seen_titles.add(key)
                items.append({"title": title, "url": link, "source": source, "date": item.findtext("pubDate", ""), "summary": clean_summary(item.findtext("description", ""), title, source), "image": image_url(item)})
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
