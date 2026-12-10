#!/usr/bin/env python3
"""Turn the static CovXess pages into WordPress theme templates.

Every piece of visible text, every photo and every number on a page becomes an
editable field. The markup itself is copied byte for byte, so the WordPress
site looks exactly like the static one. Defaults come from the HTML, so a fresh
install shows the current content until someone edits it.

Usage: python3 wp-theme/tools/convert.py <repo root> <theme out dir>
"""
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()

PAGES = ['index', 'about', 'history', 'advantages', 'methodology', 'partners', 'chairman', 'group', 'consulting', 'technologies', 'kodex3',
         'foundation', 'farms', 'services', 'services-technology', 'services-business', 'services-consulting', 'services-capacity', 'services-agriculture', 'services-health', 'services-social', 'industries', 'work', 'contact']

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
INLINE_OK = {'em', 'b', 'strong', 'br', 'a', 'small', 'sup', 'sub', 'i'}
NO_FIELD = {'svg', 'script', 'style', 'select', 'textarea', 'option', 'template'}
STRUCT = {'section', 'main', 'ul', 'ol', 'nav', 'form', 'article', 'header', 'footer', 'figure', 'aside', 'dl', 'table', 'tbody', 'thead', 'tr'}
TAG_NAMES = {'h1': 'Main heading', 'h2': 'Heading', 'h3': 'Sub-heading', 'h4': 'Small heading', 'p': 'Paragraph',
             'li': 'List item', 'blockquote': 'Quote', 'figcaption': 'Caption', 'span': 'Text', 'a': 'Link text',
             'b': 'Bold text', 'small': 'Small text', 'label': 'Form label', 'button': 'Button text', 'i': 'Text',
             'div': 'Text', 'strong': 'Bold text', 'dt': 'Term', 'dd': 'Description', 'cite': 'Citation'}


class Node:
    __slots__ = ('tag', 'attrs', 'start', 'start_end', 'inner_end', 'end', 'children', 'parent', 'text')

    def __init__(self, tag, attrs, start, start_end, parent):
        self.tag, self.attrs, self.start, self.start_end, self.parent = tag, dict(attrs), start, start_end, parent
        self.inner_end = self.end = start_end
        self.children, self.text = [], []

    def cls(self):
        return (self.attrs.get('class') or '').split()


class Tree(HTMLParser):
    """HTML parser that remembers where every element starts and ends in the source."""

    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.lines = [0]
        for m in re.finditer('\n', src):
            self.lines.append(m.end())
        self.root = Node('#root', [], 0, 0, None)
        self.stack = [self.root]
        self.feed(src)
        self.close()
        self.root.inner_end = self.root.end = len(src)

    def off(self):
        ln, col = self.getpos()
        return self.lines[ln - 1] + col

    def handle_starttag(self, tag, attrs):
        s = self.off()
        e = s + len(self.get_starttag_text())
        n = Node(tag, attrs, s, e, self.stack[-1])
        self.stack[-1].children.append(n)
        if tag not in VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        s = self.off()
        n = Node(tag, attrs, s, s + len(self.get_starttag_text()), self.stack[-1])
        self.stack[-1].children.append(n)

    def handle_endtag(self, tag):
        s = self.off()
        e = self.src.index('>', s) + 1
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                for n in self.stack[i:]:
                    n.inner_end, n.end = s, e
                del self.stack[i:]
                return

    def handle_data(self, data):
        if data.strip():
            self.stack[-1].text.append(data)


def walk(n):
    yield n
    for c in n.children:
        yield from walk(c)


def text_of(src, n):
    t = re.sub(r'<[^>]+>', ' ', src[n.start_end:n.inner_end])
    return re.sub(r'\s+', ' ', html.unescape(t)).strip()


def inline_only(n):
    for c in n.children:
        if c.tag not in INLINE_OK or (c.tag == 'i' and c.attrs.get('class')):
            return False
        if not inline_only(c):
            return False
    return True


def hidden(n):
    while n:
        if n.attrs.get('aria-hidden') == 'true' or n.tag in NO_FIELD:
            return True
        n = n.parent
    return False


def slug(s, k=4):
    w = re.findall(r'[a-z0-9]+', s.lower())
    return '_'.join(w[:k]) or 'x'


def label_for(n, txt):
    name = TAG_NAMES.get(n.tag, 'Text')
    c = n.cls()
    if 'lead' in c or 'phero-lede' in c or 'hero-lede' in c:
        name = 'Intro paragraph'
    if 'label' in c or 'kicker' in c:
        name = 'Small label'
    short = txt if len(txt) <= 60 else txt[:57].rsplit(' ', 1)[0] + '…'
    return f'{name}: {short}'


HREF_RE = re.compile(r'href="(index|' + '|'.join(PAGES) + r')\.html(#[\w-]+)?"')


def php_links(s):
    """Internal .html links become WordPress permalinks."""
    return HREF_RE.sub(lambda m: f'href="<?php echo esc_url( cx_url( \'{m.group(1)}\', \'{m.group(2) or ""}\' ) ); ?>"', s)


def php_marks(s):
    return re.sub(r'\{\{MARK:([\w -]+)\}\}', lambda m: f"<?php cx_mark( '{m.group(1).strip()}' ); ?>", s)


class Converter:
    def __init__(self, scope):
        self.scope = scope
        self.keys = set()
        self.by_text = {}

    def key(self, base):
        k, i = base, 2
        while k in self.keys:
            k, i = f'{base}_{i}', i + 1
        self.keys.add(k)
        return k

    def convert(self, src, sections, skip=()):
        """Return (template source, groups). sections = list of (Node, group id, group label)."""
        tree_src = src
        reps = []
        groups = []
        skip_ranges = [(n.start, n.end) for n in skip]
        for sec, gid, glabel in sections:
            fields = []
            groups.append({'id': gid, 'label': glabel, 'fields': fields})
            self._fields(tree_src, sec, gid, fields, reps, skip_ranges)
        reps.sort(key=lambda r: r[0], reverse=True)
        out = tree_src
        last = len(out) + 1
        for s, e, new in reps:
            assert e <= last, (s, e, last)
            out = out[:s] + new + out[e:]
            last = s
        return out, groups

    def _fields(self, src, sec, gid, fields, reps, skip_ranges):
        def skipped(n):
            return any(a <= n.start and n.end <= b for a, b in skip_ranges)

        def visit(n):
            if skipped(n):
                return
            c = n.cls()
            if n.tag in NO_FIELD:
                return
            # client and practice tickers: one "one item per line" list
            if 'logo-track' in c or 'marquee-track' in c:
                spans = [x for x in n.children if x.tag == 'span' and x.attrs.get('aria-hidden') != 'true']
                items = []
                for x in spans:
                    t = html.unescape(src[x.start_end:x.inner_end]).strip()
                    if t not in items:
                        items.append(t)
                kind = 'logo' if 'logo-track' in c else 'marquee'
                k = self.key(f'{gid}_{kind}s')
                fields.append({'key': k, 'type': 'list', 'label': 'Ticker items (one per line)' if kind == 'marquee' else 'Client names (one per line)', 'default': '\n'.join(items), 'format': kind})
                reps.append((n.start_end, n.inner_end, f"<?php cx_list( '{k}', '{kind}' ); ?>"))
                return
            # animated numbers
            if 'count' in c and 'data-to' in n.attrs:
                val = f"{int(n.attrs['data-to']):,}".replace(',', '') + (n.attrs.get('data-suffix') or '')
                k = self.key(f'{gid}_stat_{slug(val, 2)}')
                fields.append({'key': k, 'type': 'stat', 'label': 'Number (e.g. 120+)', 'default': val})
                reps.append((n.start, n.end, f"<?php cx_stat( '{k}', '{n.tag}', '{' '.join(c)}' ); ?>"))
                return
            # background photos behind the illustrated scenes
            if 'data-photo' in n.attrs:
                st = src[n.start:n.start_end]
                m = re.search(r'data-photo="([^"]*)"', st)
                k = self.key(f'{gid}_photo_{slug(n.attrs.get("data-alt") or n.attrs.get("data-scene", ""), 3)}')
                fields.append({'key': k, 'type': 'photo', 'label': f'Background photo: {n.attrs.get("data-alt") or n.attrs.get("data-scene")}', 'default': m.group(1)})
                a = n.start + m.start(1)
                reps.append((a, a + len(m.group(1)), f"<?php cx_attr( '{k}' ); ?>"))
            if n.tag == 'img' and not n.attrs.get('src', '').startswith('http'):
                st = src[n.start:n.start_end]
                m = re.search(r'src="([^"]*)"', st)
                k = self.key(f'{gid}_img_{slug(n.attrs.get("alt", ""), 3)}')
                fields.append({'key': k, 'type': 'image', 'label': f'Photo: {n.attrs.get("alt", "")[:60]}', 'default': m.group(1)})
                a = n.start + m.start(1)
                reps.append((a, a + len(m.group(1)), f"<?php cx_img( '{k}' ); ?>"))
                return
            if n.tag not in STRUCT and n is not sec and not hidden(n) and inline_only(n):
                txt = text_of(src, n)
                if txt and re.search(r'[A-Za-z0-9]', txt):
                    inner = src[n.start_end:n.inner_end].strip()
                    dup = self.by_text.get((gid, inner))
                    if dup:
                        k = dup
                    else:
                        k = self.key(f'{gid}_{n.tag}_{slug(txt)}')
                        self.by_text[(gid, inner)] = k
                        f = {'key': k, 'type': 'text', 'label': label_for(n, txt), 'default': inner}
                        href = n.attrs.get('href', '')
                        if n.tag == 'a' and re.match(r'(mailto:|tel:|https?:)', href):
                            f['type'] = 'link'
                            f['url'] = href
                            st = src[n.start:n.start_end]
                            m = re.search(r'href="([^"]*)"', st)
                            a = n.start + m.start(1)
                            reps.append((a, a + len(m.group(1)), f"<?php cx_href( '{k}' ); ?>"))
                        fields.append(f)
                    reps.append((n.start_end, n.inner_end, f"<?php cx_e( '{k}' ); ?>"))
                    return
            for ch in n.children:
                visit(ch)

        visit(sec)


def section_label(src, sec, i):
    for n in walk(sec):
        if 'label' in n.cls() and n.tag == 'p':
            return text_of(src, n)
    for n in walk(sec):
        if n.tag in ('h1', 'h2'):
            return text_of(src, n)
    return (sec.attrs.get('aria-label') or (sec.cls()[0] if sec.cls() else 'Section')).capitalize() + f' {i}'


def page(name):
    raw = (ROOT / f'{name}.html').read_text()
    raw = raw.replace('<!--@include logos-->', (ROOT / 'partials/logos.html').read_text())
    title = re.search(r'<title>(.*?)</title>', raw).group(1)
    desc = re.search(r'<meta name="description" content="([^"]*)"', raw)
    body = re.search(r'<body([^>]*)>', raw).group(1)
    pg = re.search(r'data-page="([^"]*)"', body).group(1)
    parent = (re.search(r'data-parent="([^"]*)"', body) or [None, ''])[1]
    m = re.search(r'<main id="main">(.*)</main>', raw, re.S)
    inner = m.group(1)
    tree = Tree(inner)
    secs = []
    i = 0
    for n in tree.root.children:
        if n.tag in ('section', 'div', 'article'):
            i += 1
            lab = section_label(inner, n, i)
            secs.append((n, f's{i}', lab))
    conv = Converter('page')
    tpl, groups = conv.convert(inner, secs)
    for g, (n, _, _) in zip(groups, secs):
        g['toggle'] = True
    # wrap each section so it can be hidden from the admin
    for g, (n, gid, _) in sorted(zip(groups, secs), key=lambda x: -x[1][0].start):
        pass
    tpl = wrap_sections(inner, tpl, secs)
    tpl = php_marks(php_links(tpl))
    nice = re.sub(r'\s*\|\s*CovXess Group$', '', html.unescape(title))
    if name == 'index':
        nice = 'Home'
    php = (f"<?php\n/**\n * {nice} (generated from {name}.html by wp-theme/tools/convert.py; edit the HTML, then rebuild).\n */\n"
           f"cx_page_context( '{pg}', '{parent}', '{name}' );\nget_header();\n?>\n<main id=\"main\">{tpl}</main>\n<?php get_footer();\n")
    fname = 'front-page.php' if name == 'index' else f'page-{name}.php'
    (OUT / fname).write_text(php)
    seo = {'id': 'seo', 'label': 'Search engines (SEO)', 'toggle': False, 'fields': [
        {'key': 'seo_description', 'type': 'textarea', 'label': 'Google description (about 155 characters)', 'default': html.unescape(desc.group(1)) if desc else ''}]}
    return {'title': nice, 'slug': 'home' if name == 'index' else name, 'groups': groups + [seo]}


def wrap_sections(orig, tpl, secs):
    """Put <?php if ( cx_on('s3') ) : ?> ... <?php endif; ?> around each top-level section.
    Sections are found again in the converted template by their opening tag order."""
    out, pos = [], 0
    starts = [orig[n.start:n.start_end] for n, _, _ in secs]
    for (n, gid, _), st in zip(secs, starts):
        a = tpl.index(st, pos)
        # find the matching close: count nesting of the same tag
        tag = n.tag
        depth, j = 0, a
        rx = re.compile(rf'<{tag}\b|</{tag}>')
        for m in rx.finditer(tpl, a):
            depth += 1 if not m.group(0).startswith('</') else -1
            if depth == 0:
                j = m.end()
                break
        out.append(tpl[pos:a])
        out.append(f"<?php if ( cx_on( '{gid}' ) ) : ?>{tpl[a:j]}<?php endif; ?>")
        pos = j
    out.append(tpl[pos:])
    return ''.join(out)


def site_parts():
    """header.php and footer.php, with site-wide text editable under Appearance > CovXess Site."""
    header = (ROOT / 'partials/header.html').read_text()
    footer = (ROOT / 'partials/footer.html').read_text()
    conv = Converter('site')

    # header: menus replace the hard-coded nav links
    header = re.sub(r'(<nav class="links" aria-label="Main">).*?(</nav>)', r"\1<?php cx_menu( 'primary', 'desktop' ); ?>\2", header, flags=re.S)
    header = re.sub(r'(<nav aria-label="Mobile">).*?(</nav>)', r"\1<?php cx_menu( 'primary', 'mobile' ); ?>\2", header, flags=re.S)
    t = Tree(header)
    secs = [(n, 'header', 'Header') for n in t.root.children if n.tag in ('header', 'div') and ('menu' in n.cls() or n.tag == 'header')]
    h_tpl, h_groups = conv.convert(header, secs)

    footer = footer.replace('<script type="module" src="./src/main.js"></script>', '')
    footer = re.sub(r'<div><h4>The Group</h4>.*?</div>', "<div><h4><?php cx_menu_title( 'footer_group', 'The Group' ); ?></h4><?php cx_menu( 'footer_group', 'flat' ); ?></div>", footer, flags=re.S)
    footer = re.sub(r'<div><h4>Explore</h4>.*?</div>', "<div><h4><?php cx_menu_title( 'footer_explore', 'Explore' ); ?></h4><?php cx_menu( 'footer_explore', 'flat' ); ?></div>", footer, flags=re.S)
    t = Tree(footer)
    secs = []
    for n in t.root.children:
        if n.tag == 'section':
            secs.append((n, 'cta', 'Call-to-action band (bottom of every page)'))
        elif n.tag == 'footer':
            secs.append((n, 'footer', 'Footer'))
        elif n.tag == 'nav':
            secs.append((n, 'tabbar', 'Phone tab bar'))
    f_tpl, f_groups = conv.convert(footer, secs)
    for g in h_groups + f_groups:
        g['toggle'] = False
    # the footer year is filled in by script; keep it out of the fields
    head = (ROOT / 'partials/head.html').read_text()
    head = head.replace('href="manifest.webmanifest"', 'href="<?php echo esc_url( home_url( \'/manifest.webmanifest\' ) ); ?>"')
    head = re.sub(r'href="(icons/[^"]+)"', lambda m: f'href="<?php echo esc_url( cx_asset( \'{m.group(1)}\' ) ); ?>"', head)
    head = head.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
    hp = ("<?php\n/** Site header (generated from partials/head.html + header.html). */\n?><!doctype html>\n<html <?php language_attributes(); ?>>\n<head>\n"
          + head + "<?php cx_meta_description(); ?>\n<?php wp_head(); ?>\n</head>\n<body <?php cx_body_attrs(); ?>>\n<?php wp_body_open(); ?>\n"
          + php_marks(php_links(h_tpl)))
    fp = ("<?php\n/** Site footer (generated from partials/footer.html). */\n?>\n" + php_marks(php_links(f_tpl)) + "\n<?php wp_footer(); ?>\n</body>\n</html>\n")
    (OUT / 'header.php').write_text(hp)
    (OUT / 'footer.php').write_text(fp)
    return h_groups + f_groups


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    schema = {'site': site_parts(), 'pages': {}}
    for p in PAGES:
        schema['pages'][p] = page(p)
    (OUT / 'inc').mkdir(exist_ok=True)
    (OUT / 'inc/schema.json').write_text(json.dumps(schema, ensure_ascii=False, indent=1))
    n = sum(len(g['fields']) for p in schema['pages'].values() for g in p['groups']) + sum(len(g['fields']) for g in schema['site'])
    print(f'converted {len(PAGES)} pages, {n} editable fields')


main()
