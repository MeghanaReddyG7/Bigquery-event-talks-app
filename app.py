import os
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

class ReleaseNotesHTMLParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.updates = []
        self.current_type = None
        self.current_content = []
        self.in_h3 = False
        self.current_h3_text = []

    def handle_starttag(self, tag, attrs):
        if tag == 'h3':
            self.save_current_update()
            self.in_h3 = True
            self.current_h3_text = []
        else:
            attr_str = "".join([f' {k}="{v}"' for k, v in attrs])
            # Ensure links open in a new tab for convenience
            if tag == 'a':
                if not any(k == 'target' for k, v in attrs):
                    attr_str += ' target="_blank" rel="noopener noreferrer"'
            self.current_content.append(f"<{tag}{attr_str}>")

    def handle_endtag(self, tag):
        if tag == 'h3':
            self.in_h3 = False
            self.current_type = "".join(self.current_h3_text).strip()
        else:
            self.current_content.append(f"</{tag}>")

    def handle_data(self, data):
        if self.in_h3:
            self.current_h3_text.append(data)
        else:
            self.current_content.append(data)

    def save_current_update(self):
        content_str = "".join(self.current_content).strip()
        if self.current_type and content_str:
            self.updates.append({
                "type": self.current_type,
                "content": content_str
            })
        self.current_content = []

    def parse_html(self, html_content):
        self.feed(html_content)
        self.save_current_update()
        return self.updates

# Simple in-memory cache to avoid rate-limiting and improve load speeds
_cache = {
    "data": None,
    "last_fetched": None
}

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'})
    
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()

    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    all_updates = []
    
    # We will generate a unique ID for each update using the entry id and index to help select/identify them.
    for entry_idx, entry in enumerate(root.findall('atom:entry', ns)):
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        link_elem = entry.find('atom:link', ns)
        link = link_elem.get('href') if link_elem is not None else ""
        content_elem = entry.find('atom:content', ns)
        entry_id = entry.find('atom:id', ns).text
        
        if content_elem is not None and content_elem.text:
            parser = ReleaseNotesHTMLParser()
            individual_updates = parser.parse_html(content_elem.text)
            
            for update_idx, update in enumerate(individual_updates):
                # Unique ID for tracking
                update_id = f"bq-{entry_idx}-{update_idx}"
                all_updates.append({
                    "id": update_id,
                    "date": date_str,
                    "updated": updated_str,
                    "link": link,
                    "type": update["type"],
                    "content": update["content"]
                })
                
    return all_updates

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    try:
        # Load from cache unless client requests a force refresh
        # (Though we can also force-refresh on API call if requested)
        import time
        from flask import request
        
        force_refresh = request.args.get('refresh', 'false').lower() == 'true'
        
        if force_refresh or not _cache["data"] or (time.time() - _cache["last_fetched"] > 3600):
            updates = fetch_and_parse_feed()
            _cache["data"] = updates
            _cache["last_fetched"] = time.time()
            source = "network"
        else:
            updates = _cache["data"]
            source = "cache"
            
        return jsonify({
            "status": "success",
            "source": source,
            "count": len(updates),
            "releases": updates
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
