# 릴리스 본문에서 바뀐 점만 뽑아 src/i18n/updates.json 에 넣음. 없는 언어는 먼저 손으로 채운 글 유지
# 사용: python tools/add_update.py ../byeolji/installer/release-notes/vX.Y.Z.md YYYY-MM-DD
import html
import json
import re
import sys
from pathlib import Path

OUT = Path(__file__).parent.parent / 'src/i18n/updates.json'
NAMES = {'English': 'en', '한국어': 'ko', '日本語': 'ja', '中文': 'zh', '简体中文': 'zh', '中文 (简体)': 'zh', '繁體中文': 'zh-tw',
         'Português': 'pt', 'Русский': 'ru', 'Bahasa Indonesia': 'id', 'Español': 'es'}


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2">\1</a>', s)
    s = re.sub(r'`(.+?)`', r'<code>\1</code>', s)
    return re.sub(r'(?<!["\w>])(https?://[^\s<]+)', r'<a href="\1">\1</a>', s)


def changes(block):
    """[[묶음 제목, [바뀐 점]]]. 목록 없는 제목은 버리고, 목록 뒤 일반 문장이 나오면 끝"""
    lines = [x.strip() for x in block.split('\n') if x.strip()]
    out, head = [], ''
    for i, x in enumerate(lines):
        if x.startswith('- '):
            if not out or out[-1][0] != head:
                out.append([head, []])
            out[-1][1].append(inline(x[2:]))
        elif x.startswith('**'):
            more = lines[i + 1:i + 2]
            if out and not (more and more[0].startswith('- ')):
                break
            # "1.0.5에서 바뀐 것"처럼 번호만 있는 제목은 안 씀
            head = '' if re.search(r'\d\.\d\.\d', x) or not (more and more[0].startswith('- ')) else inline(re.sub(r'\*\*', '', x))
        elif out:
            break
    return out


def main(md, day):
    src = Path(md).read_text(encoding='utf-8')
    data = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    ver = data.setdefault(Path(md).stem.lstrip('v'), {'date': day, 'text': {}})
    for name, block in re.findall(r'<summary><b>(.*?)</b></summary>(.*?)</details>', src, re.S):
        lang = NAMES[name]
        if lang != 'ko':
            # 번역문에 딸려 온 한글 낱자(ㅠ)는 외국인이 못 읽음
            block = re.sub(r'\s*ㅠ+(\s*\))', r'\1', block)
            block = re.sub(r'\s*ㅠ+\s*', '。' if lang in ('ja', 'zh', 'zh-tw') else '. ', block)
        ver['text'][lang] = changes(block)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


main(sys.argv[1], sys.argv[2])
