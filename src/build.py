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
