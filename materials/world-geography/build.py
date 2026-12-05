"""Build with python3 materials/world-geography/build.py from any directory."""
from pathlib import Path
from html import escape
from urllib.parse import quote
from questions import chapters
from sources import sources, photos

root = Path(__file__).resolve().parents[2]
out = root / "study/social/world-geography"
out.mkdir(parents=True, exist_ok=True)
title = "世界地理の資料室"
def layout(heading, content, parent=False):
    up = "../../" if parent else "../../../"
    back = "index.html" if parent else "../index.html"
    return f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#244f47">
<title>{heading} | 家族のまなび帳</title><link rel="icon" href="{up}assets/icon.svg"><link rel="stylesheet" href="{up}assets/family/style.css"><link rel="stylesheet" href="{up}assets/family/navigation.css"><link rel="stylesheet" href="{up}assets/world-geography/style.css"><script defer src="{up}assets/world-geography/app.js"></script></head>
<body class="geo has-site-navigation"><a class="skip" href="#main">本文へスキップ</a><nav class="site-return-nav" aria-label="サイト内の移動"><a class="site-home-link" href="{up}index.html">サイトのトップ</a><a href="{back}">社会の教材一覧</a></nav>
<header class="masthead"><a class="brand" href="{up}index.html"><span class="brand-icon">f.</span>家族のまなび帳</a><nav aria-label="教科"><a href="{up}study/index.html">勉強</a><a href="{up}questions/index.html">日々の疑問</a></nav></header>
<main class="wrap" id="main">{content}</main>
<footer class="footer"><span>家族のまなび帳　/　社会</span><span><a href="{up}index.html">ホーム</a>　·　<a href="{back}">社会の教材一覧</a></span></footer></body></html>'''

def credit():
    lines=[]
    for k,(alt,file,author,license,url) in photos.items():
        page='https://commons.wikimedia.org/wiki/File:'+quote(file.replace(' ','_'))
        lic=f'<a href="{url}">{license}</a>' if url else license
        lines.append(f'<li><a href="{page}">{alt}</a>　{author} · {lic}</li>')
    return f'''<details class="credits" id="sources"><summary>資料の出典・写真クレジット</summary><h3>図・統計</h3>
<ul><li>雨温図と気温の線は<a href="https://www.data.jma.go.jp/tcc/tcc/products/climate/mainstn/nrmlist.php">気象庁・世界の月別平年値</a>と<a href="https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=16239&amp;m=1">ClimatView（ローマ・チャンピーノ）</a>から作図。1991～2020年の平年値。Aはアディスアベバ・ボレ、Bはバンコク、Xはローマ近郊、Yはブエノスアイレス。</li>
<li>ローマの月降水量は<a href="https://worldweather.wmo.int/en/city.html?cityId=201">WMO・World Weather Information Service</a>の1971～2000年平均。気温の図と期間が異なる。</li>
<li>穀物は『データブック オブ・ザ・ワールド』2022年版など、貿易は財務省『貿易統計』と国連『貿易統計年鑑』2020など。提供資料「東京都 ’24年 社会」の該当年の値を抜粋し、配列・問い・図を再構成。貿易額は表示単位に丸めた。</li>
<li>2023年の鉱工業、2010・2023年の人口・所得・排出量は、提供された模擬問題掲載の『世界国勢図会』2025/26年版・『データブック オブ・ザ・ワールド』2026年版などに基づく値。各表に使用年を表示。工場と所得の模型は計算練習のための架空値。</li>
<li>地図は<a href="https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/">Natural Earth 1:110m</a>（Public domain）の国境・海岸線を簡略化。背景の地図は地域の位置を比べるための略図。</li>
<li><a href="https://eur-lex.europa.eu/EN/legal-content/glossary/member-states.html">EU加盟国</a>、<a href="https://www.usgs.gov/centers/national-minerals-information-center/south-africa">USGS・南アフリカの鉱物資源</a>。</li></ul>
<h3>写真・衛星画像</h3><p>Wikimedia Commonsの原画像を縮小してWebPに変換。一覧では一部をトリミング。各画像には下記のライセンスを適用。</p><ul>{''.join(lines)}</ul></details>'''

def hero(prefix, start):
    return f'''<section class="atlas-cover"><div class="cover-text"><p class="kicker">中3社会　/　世界地理</p><h1>{title}</h1><p>一枚の写真、一つの数字。<br>どこまで読めば、国を見分けられるだろう。</p><a class="cta" href="{start}">最初の6問を解く <span aria-hidden="true">→</span></a></div><figure><img src="{prefix}polder.webp" alt="{photos['polder'][0]}"><figcaption>オランダ　/　湖に囲まれた干拓地</figcaption></figure></section>'''

def thumb(k):
    return f'<img src="../../../assets/world-geography/{k}.webp" alt="" loading="lazy">'

cards=[]
for slug,section,lead,desc,photo,qs in chapters:
    cards.append(f'<a class="case-card" href="{slug}.html" data-case="{slug}">{thumb(photo)}<div><p class="section-label">{section} <span>· 6問</span></p><h3>{lead}</h3><p>{desc}</p><span class="case-action">問題を開く →</span></div></a>')
(out/'index.html').write_text(layout(title,f'''<div class="crumbs"><a href="../index.html">社会</a> / 世界地理</div>{hero('../../../assets/world-geography/','highlands.html')}
<section class="case-list"><div class="case-list-head"><h2>資料を選んで解く</h2><span>6テーマ＋総合問題 · 42問</span></div>
<p class="intro">各テーマは選択5問と一文記述1問。最後に、地図と統計を組み合わせる入試形式の総合6問に挑戦。迷ったら、図の下のヒントを一つずつ開こう。</p><div class="case-grid">{''.join(cards)}</div></section>{credit()}'''),encoding='utf-8')
(out.parent/'index.html').write_text(layout('社会',f'''<div class="crumbs"><a href="../index.html">勉強</a> / 社会</div><header class="subject-intro"><p class="kicker">教科別の教材</p><h1>社会</h1></header><a class="subject-feature" href="world-geography/index.html"><img src="../../assets/world-geography/polder.webp" alt="オランダ・フレヴォラントの干拓地の衛星写真"><div><p class="kicker">中3 · 地理 · 42問</p><h2>{title}</h2><p>気候、食文化、貿易、資源、人口。地図とグラフを重ねて、世界の国を読み解く。</p><span class="case-action">テーマを選ぶ →</span></div></a>''',True),encoding='utf-8')

evidence=sources()
def task(index, q):
    ref,prompt,choices,h1,h2,why=q
    right = next((i for i,c in enumerate(choices) if c.startswith('*')), -1)
    answer=choices[right][1:] if choices else ""
    opts=''.join(f'<label class="choice"><input type="radio" name="q{index}" value="{i}"><span>{escape(c.lstrip("*"))}</span></label>' for i,c in enumerate(choices))
    response=(f'<fieldset><legend>答えを一つ選ぶ</legend>{opts}</fieldset><button type="button" class="check js-only">答えを確かめる</button>' if choices else f'<label class="writing-label" for="write{index}">自分の説明</label><textarea id="write{index}" rows="3" placeholder="資料の数値や言葉を使って、一文で書こう。"></textarea>')
    why=escape(why).replace('｜','</p><p>')
    explanation=(f'<p class="answer-key">答え　{escape(answer)}</p>' if choices else '')+f'<p>{why}</p>'
    selfcheck='' if choices else '<button class="selfcheck js-only" type="button">自分の説明と照合した</button>'
    return f'''<section class="task" id="q{index}" data-ref="{ref}" data-right="{right}">
<p class="step-label">問 {index} / 6　·　{"選択" if choices else "一文記述"}</p><h2 tabindex="-1">{escape(prompt)}</h2><p class="source-tag">使う資料　{ref}</p><div class="slot"></div>
{response}<p class="feedback" role="status"></p><div class="helps"><details><summary>ヒント 1</summary><p>{h1}</p></details><details><summary>ヒント 2</summary><p>{h2}</p></details></div>
<details class="answer"><summary>{"解答と考え方" if choices else "解答例とチェックポイント"}</summary>{explanation}{selfcheck}</details>
</section>'''
for j,(slug,section,lead,desc,photo,qs) in enumerate(chapters):
    tabs=''.join(f'<a href="#q{i}" aria-label="問{i}">{i}</a>' for i in range(1,len(qs)+1))
    src=''.join(f'<div class="source-box" data-source="{k}"><h3 class="only-static">{k}</h3>{evidence[k]}</div>' for k in dict.fromkeys(q[0] for q in qs))
    nxt=chapters[j+1] if j+1<len(chapters) else None
    end=(f'<a href="{nxt[0]}.html">次のテーマ「{nxt[1]}」へ →</a>' if nxt else '<a href="index.html">テーマ一覧へ戻る →</a>')
    content=f'''<div class="crumbs"><a href="../index.html">社会</a> / <a href="index.html">{title}</a> / {section}</div>
<div class="lesson" data-lesson="{slug}"><header class="lesson-head"><p class="kicker">世界地理の資料室</p><h1>{section}</h1><nav class="task-tabs" aria-label="問題を選ぶ">{tabs}</nav></header>
<div class="evidence-bank">{src}</div>{''.join(task(i,q) for i,q in enumerate(qs,1))}
<nav class="step-nav js-only" aria-label="問題の移動"><a class="prev" href="#q1">← 前の問題</a><a class="next cta" href="#q2">次の問題 →</a></nav>
<div class="chapter-exit"><a href="index.html">テーマ一覧</a>{end}</div></div><p class="source-link"><a href="index.html#sources">図・統計の出典と写真クレジット</a></p>'''
    (out/(slug+'.html')).write_text(layout(section,content),encoding='utf-8')
