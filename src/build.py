"""Builds ../index.html (the website) from template.html and the JS sources in this folder."""
import os
H = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(H, 'template.html')).read()
code = "\n".join(open(os.path.join(H, x)).read() for x in ['astro.js', 'numer.js', 'data.js', 'dream.js', 'today.js', 'app.js', 'feedback.js'])
head = open(os.path.join(H, 'web-head.html')).read()
web = t.replace('<title>Skyscrapp · Floor by Floor</title>', '<title>Skyscrapp · Floor by Floor</title>\n' + head, 1)
web = web.replace('/*__CODE__*/', code).replace('<script>', '<script>window.SKY_WEB=true;\n', 1)
open(os.path.join(H, '..', 'index.html'), 'w').write(web)
print('built index.html')

# ----- English build: ../en/index.html -----
import sys, json
sys.path.insert(0, os.path.join(H, 'i18n'))
from en_build import build_en
D = json.load(open(os.path.join(H, 'i18n', 'en.json')))
files = [(x, open(os.path.join(H, x)).read()) for x in ['astro.js', 'numer.js', 'data.js', 'dream.js', 'today.js', 'app.js', 'feedback.js']]
en, missing = build_en(t, files, D)
en_head = (head.replace('content="Skyscrapp · Floor by Floor: אסטרולוגיה ונומרולוגיה שהופכות חלום לתוכנית, קומה אחר קומה."', 'content="Skyscrapp · Floor by Floor: astrology and numerology that turn a dream into a plan, floor by floor."')
           .replace('content="אסטרולוגיה ונומרולוגיה שהופכות חלום לתוכנית, קומה אחר קומה."', 'content="Astrology and numerology that turn a dream into a plan, floor by floor."')
           .replace('https://skyscrapp.vercel.app/">', 'https://skyscrapp.vercel.app/en/">'))
en = en.replace('<title>Skyscrapp · Floor by Floor</title>', '<title>Skyscrapp · Floor by Floor</title>\n' + en_head, 1)
en = en.replace('<script>', '<script>window.SKY_WEB=true;window.SKY_EN=true;\n', 1)
os.makedirs(os.path.join(H, '..', 'en'), exist_ok=True)
open(os.path.join(H, '..', 'en', 'index.html'), 'w').write(en)
print('built en/index.html', '(untranslated: %d)' % len(missing) if missing else '')
