#!/usr/bin/env python3
"""Jalankan setelah mengubah seo.json atau menambah artikel di blog/:  python seo.py"""
import glob, json, os, re, html
os.chdir(os.path.dirname(os.path.abspath(__file__)))
C = json.load(open("seo.json"))
BASE = C["url"].rstrip("/")

def url(f):
    p = f.replace(os.sep, "/")
    if p.endswith("index.html"): p = p[:-10]
    elif C["clean_urls"]: p = p[:-5]
    return f"{BASE}/{p}"

def get(pattern, s): return html.unescape(re.search(pattern, s, re.S).group(1))
def read(f): return open(f, encoding="utf-8").read()
def write(f, s): open(f, "w", encoding="utf-8").write(s)
files = sorted(f for f in glob.glob("**/*.html", recursive=True) if 'content="noindex' not in read(f))

posts = "".join(f'<article><h2><a href="{os.path.basename(f)}">{get("<h1[^>]*>(.*?)</h1>", read(f))}</a></h2><p>{get(chr(60)+"meta name=.description. content=.([^" + chr(34) + "]*)", read(f))}</p></article>'
                for f in files if f.startswith("blog") and not f.endswith("index.html"))
s = read("blog/index.html")
write("blog/index.html", re.sub(r"<!--posts-->.*?<!--/posts-->", lambda m: f"<!--posts-->{posts}<!--/posts-->", s, flags=re.S))

for f in files:
    s = re.sub(r"<!--seo-->.*?<!--/seo-->", "", read(f), flags=re.S)
    t, d, u = get("<title>(.*?)</title>", s), get('<meta name="description" content="([^"]*)"', s), url(f)
    esc = lambda v: html.escape(v, quote=True)
    tags = [f'<link rel="canonical" href="{u}">',  f'<link rel="apple-touch-icon" href="{BASE}/assets/apple-touch-icon.png">', f'<link rel="icon" href="{BASE}/assets/favicon.svg" type="image/svg+xml">']
    for k, v in {"type": "website", "locale": "id_ID", "site_name": "Tora Converter", "title": t, "description": d, "url": u, "image": f"{BASE}/assets/og.png"}.items():
        tags.append(f'<meta property="og:{k}" content="{esc(v)}">')
    tags.append('<meta name="twitter:card" content="summary_large_image">')
    ld = None
    crumbs = re.search(r'<nav class="crumbs".*?</nav>', s, re.S)
    if crumbs:
        items = re.findall(r'<(?:a href="([^"]*)"|span)>([^<]*)</', crumbs.group(0))
        ld = {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i, "name": n, "item": url(os.path.normpath(os.path.join(os.path.dirname(f), h.split("#")[0]))) if h else u}
            for i, (h, n) in enumerate(items, 1)]}
    elif f == "index.html":
        ld = {"@type": "WebSite", "name": "Tora Converter", "url": u}
    if f.startswith("tools") :
        tags.append('<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "WebApplication", "name": t, "description": d, "url": u, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "IDR"}}) + "</script>")
    if ld:
        tags.append('<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **ld}) + "</script>")
    if C["google_site_verification"] and f == "index.html":
        tags.append(f'<meta name="google-site-verification" content="{esc(C["google_site_verification"])}">')
    if C["ga_id"]:
        g = esc(C["ga_id"])
        tags.append(f"<script async src=\"https://www.googletagmanager.com/gtag/js?id={g}\"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag('js',new Date());gtag('config','{g}')</script>")
    write(f, s.replace("</head>", "<!--seo-->" + "".join(tags) + "<!--/seo--></head>"))

write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{url(f)}</loc></url>\n" for f in files) + "</urlset>\n")
write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")
print(len(files), "halaman diperbarui untuk", BASE)
