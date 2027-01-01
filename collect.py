"""Refresh the public headline snapshot. Never reads local browser data."""
import json,re,datetime,email.utils,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
def read(source):
    kind,platform,url=source
    try:
        with urllib.request.urlopen(url,timeout=20) as r:
            root=ET.fromstring(r.read(3000000))
    except Exception as error:
        print(platform,error)
        return []
    result=[]
    for item in root.findall('.//item'):
        title=item.findtext('title') or ''
        link=item.findtext('link') or ''
        if not re.search('花蓮|秀林|太魯閣|壽豐|吉安鄉|玉里|富里|東華大學|鳳林|豐濱|光復鄉|萬榮|瑞穗|卓溪|新城鄉',title): continue
        if not re.search('教|校|學|幼兒園|棒球|師生|少棒|霸凌',title): continue
        if not link.startswith('https://'): continue
        try: date=email.utils.parsedate_to_datetime(item.findtext('pubDate')).astimezone(datetime.timezone.utc).isoformat()
        except (ValueError,TypeError,AttributeError): continue
        result.append(dict(Title=title[:240],Url=link,PublishedAt=date,SourceType=kind,Platform=platform))
    return result
if __name__=='__main__':
    target=Path('news.json')
    data={row['Title']:row for row in json.loads(target.read_text())}
    with ThreadPoolExecutor(4) as pool:
        for group in pool.map(read,json.loads(Path('sources.json').read_text())):
            for row in group: data[row['Title']]=row
    if not data: print('No matching feeds. Keeping prior snapshot.')
    else: target.write_text(json.dumps(sorted(data.values(),key=lambda x:x['PublishedAt'],reverse=True)[:160],ensure_ascii=False))
    print(len(data),'headlines before truncation')
