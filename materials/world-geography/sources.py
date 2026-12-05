"""Visual evidence and source notes shared by the geography workbook."""
from html import escape

asset = "../../../assets/world-geography/"
cities = {
    "A": ([16.4,17.4,18.4,18.6,18.8,17.4,16.1,16.1,16.5,16.5,16.0,15.4], [15.2,24.7,55.4,71.3,110.6,136.0,240.4,267.3,151.9,49.4,17.7,7.0]),
    "B": ([27.6,28.7,29.8,30.8,30.5,29.8,29.3,29.1,28.7,28.5,28.4,27.4], [24.2,19.4,53.6,92.7,215.4,209.9,182.9,212.0,343.6,304.0,46.5,13.5]),
    "X": ([7.7,8.3,10.9,13.8,18.0,22.4,25.2,25.6,21.3,17.2,12.6,8.7], []),
    "Y": ([24.9,23.8,22.1,18.2,15.0,12.2,11.2,13.3,14.8,17.8,20.8,23.4], []),
    "ローマ": ([], [66.9,73.3,57.8,80.5,52.8,34.0,19.2,36.8,73.3,113.3,115.4,81.0])
}
photos = {
    "coffee": ("枝に実ったアラビカコーヒーの果実", "Coffee berries.jpg", "Cornellier", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"),
    "olives": ("イタリアで育つオリーブの木", "Olive trees in Italy.jpg", "Storeye（掲載元の表記）", "Public domain", ""),
    "tortillas": ("メキシコの市場で鉄板に並べて焼くトルティーヤ", "Tortillas en comal.jpg", "Artemisa Martínez", "CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "polder": ("オランダ・フレヴォラントの干拓地を宇宙から見た衛星写真", "Satellite image of Flevopolder, Netherlands (5.48E 52.43N).png", "NASA World Wind", "Public domain", ""),
    "plant": ("サウジアラビア・ジュベイルの石油化学工場", "Jubail petrochem-industrial plants.jpg", "J RAWLS", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/"),
    "platinum": ("自然白金の標本。米国とシエラレオネ産、ロンドン自然史博物館所蔵", "Platinum nuggets.jpg", "Aram Dulyan", "Public domain", "")
}
def pic(k, caption):
    return f'<figure class="photo"><img src="{asset}{k}.webp" alt="{photos[k][0]}"><figcaption>{caption}</figcaption></figure>'

def table(head, rows):
    th = ''.join(f'<th scope="col">{h}</th>' for h in head)
    body = ''.join('<tr>'+''.join(f'<th scope="row">{v}</th>' if i==0 else f'<td>{v}</td>' for i,v in enumerate(row))+'</tr>' for row in rows)
    return f'<table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>'

def chart(city):
    temp,rain = cities[city]
    # Identical scales across the two cities being compared.
    max_rain = 150 if not temp else 400
    ticks = [0,50,100,150] if not temp else [0,10,20,30,40]
    def y(v, cap): return 154 - 124*v/cap
    def x(i): return 43 + 20*i
    marks=[]
    for v in ticks:
        yy = y(v,40 if temp else max_rain)
        marks.append(f'<path d="M32 {yy}H274" stroke="#d7e1dc"/><text x="27" y="{yy+4}" text-anchor="end">{v}</text>')
        if temp and rain: marks.append(f'<text x="278" y="{yy+4}" fill="#17627b">{v*10}</text>')
    for i,v in enumerate(rain):
        top=y(v,max_rain); marks.append(f'<rect class="rain-mark" x="{x(i)-6.2}" y="{top:.2f}" width="12.4" height="{154-top:.2f}" fill="#63a4b5"/>')
    if temp:
        coords=' '.join(f'{x(i)},{y(v,40):.2f}' for i,v in enumerate(temp))
        marks.append(f'<polyline class="temp-mark" points="{coords}" fill="none" stroke="#a94529" stroke-width="2.8" stroke-linejoin="round"/>')
        marks.extend(f'<circle class="temp-mark" cx="{x(i)}" cy="{y(v,40):.2f}" r="2.4" fill="#a94529"/>' for i,v in enumerate(temp))
    for i in (0,2,4,6,8,11): marks.append(f'<text x="{x(i)}" y="174" text-anchor="middle">{i+1}月</text>')
    marks.append('<rect class="month-window" x="34" y="27" width="18" height="127" rx="3" stroke="#435d4b" fill="none" stroke-dasharray="3 3" visibility="hidden"/>')
    unit="℃" if temp else "mm"
    other='<text x="277" y="18" fill="#17627b">mm</text>' if temp and rain else ''
    return f'<div class="plot" data-city="{city}" data-temp="{",".join(map(str,temp))}" data-rain="{",".join(map(str,rain))}"><strong>{city}</strong><svg viewBox="0 0 303 183" role="img" aria-label="{city}の月別グラフ。数値は下の表で確認できます"><g fill="#465855" font-size="11.2"><text x="18" y="18" fill="#6d4b39">{unit}</text>{other}{"".join(marks)}</g></svg><output></output></div>'

def charts(labels, period):
    has_temp = bool(cities[labels[0]][0]); has_rain = bool(cities[labels[0]][1])
    header=['月']+[f'{c}・{u}' for c in labels for u,values in zip(['℃','mm'],cities[c]) if values]
    rows=[[str(i+1)]+[f'{values[i]:.1f}' for c in labels for values in cities[c] if values] for i in range(12)]
    legend=(' <span class="key-temp">━ 気温</span>' if has_temp else '')+(' <span class="key-rain">▮ 降水量</span>' if has_rain else '')
    controls = ('<div class="layers js-only" role="group" aria-label="雨温図に表示する項目">'
                '<button type="button" data-layer="both" aria-pressed="true">両方</button>'
                '<button type="button" data-layer="temp" aria-pressed="false">気温だけ</button>'
                '<button type="button" data-layer="rain" aria-pressed="false">降水量だけ</button></div>') if has_temp and has_rain else ''
    return f'<div class="chartset">{controls}<p class="legend">{legend} <small>{period}</small></p><div class="plots">{"".join(chart(c) for c in labels)}</div><label class="month-tools js-only">月を動かす <input type="range" min="1" max="12" value="1" aria-label="グラフで読み取る月"><b>1月</b></label><details class="data-table"><summary>月ごとの数値表</summary>{table(header,rows)}</details></div>'

def mapimg(name,alt):
    return f'<a class="map-link" href="{asset}{name}.svg" target="_blank" rel="noopener" aria-label="地図を拡大（新しいタブ）"><img src="{asset}{name}.svg" alt="{alt}"></a><small class="map-note">地図をタップで拡大 · 国境と海岸線は簡略化</small>'

def two(a,b):
    return f'<div class="evidence-pair"><div>{a}</div><div>{b}</div></div>'

def band():
    return '<div class="value-band"><b>工場の生産額　120億円</b><div><span style="flex:7">材料など<br>70億円</span><span style="flex:5">工場で加えた<br>価値 ？</span></div></div>'

def emissions_comparison():
    return ('<details class="compare js-only"><summary>2023年の2か国を棒で比べる</summary>'
            '<label>比べる量 <select><option value="total">総排出量（百万t）</option><option value="person">一人当たり（t／人）</option></select></label>'
            '<div class="emission-rows"></div><p class="note">各表示の最も大きい国を基準に棒を描いている。数値の単位も確かめよう。</p></details>')

def sources():
    capitals=mapimg("capitals","アは南米南東部、イはヨーロッパ南部、ウはアフリカ東部、エは東南アジア。赤道は破線。")
    ag=table(['国','米','小麦','とうもろこし'],[['甲','25','324','2,723'],['乙','149','674','628'],['丙','5,459','102','357']])
    trade=table(['品物の行き先','2001年','2019年'],[['オランダ → 日本<br><small>日本の輸入額・億円</small>','2,265','3,432'],['オランダ → 世界<br><small>世界向け輸出額・億ドル</small>','1,695','5,768']])
    sectors=[('イギリス',4001,'北海油田、航空機エンジンや医薬品'),('ベトナム',1326,'国外の企業が生産拠点を設け、電子部品の生産が拡大'),('ナイジェリア',868,'原油や天然ガスの輸出、大きな国内市場'),('ベネズエラ',671,'豊富な原油埋蔵量、石油関連の工業')]
    bars='<div class="industry-bars">'+''.join(f'<div><span>{c}</span><i style="width:{v/4001*100:.2f}%"></i><b>{v:,}</b></div>' for c,v,_ in sectors)+'</div>'
    # Unit of each row is explicit; separate country tables fit a narrow screen.
    stat_rows=[['人口（千人）','52,344','63,212'],['国民総所得（億ドル）','4,092','3,726'],['一人当たり所得（ドル）','7,818','5,895'],['CO₂排出量（百万t）','460','365']]
    mexico=[['人口（千人）','113,624','129,740'],['国民総所得（億ドル）','10,932','17,495'],['一人当たり所得（ドル）','9,622','13,485'],['CO₂排出量（百万t）','443','436']]
    return {
      "首都の照合": capitals + charts(['A','B'],'月別平年値・1991～2020年'),
      "貿易表の照合": two('<p class="measure">日本の輸入額 · 億円</p>'+table(['行','2001年','2019年','2019年の主な農産輸入品の例'],[['甲','2,265','3,432','チーズ等'],['乙','15,613','19,263','パーム油']]),'<p class="measure">各国の世界向け輸出額 · 億ドル</p>'+table(['行','2001年','2019年','2019年の輸出先上位3か国（順位順）'],[['α','1,695','5,768','ドイツ、ベルギー、フランス'],['β','880','2,402','中国、シンガポール、米国']]))+'<p class="note">候補はオランダとマレーシア。額は各単位に丸めた概数。農産輸入品は日本が買った品物。</p>',
      "人口と資源の照合": two(mapimg('population','北アメリカ南部とアフリカ南部で候補国をそれぞれ強調表示。'),pic('platinum','自然白金の標本。写真の標本は米国・シエラレオネ産。'))+table(['行・年','人口<br>（百万人）','一人当たり所得<br>（ドル）','CO₂総量<br>（百万t）'],[['M・2010','52.34','7,818','460'],['M・2023','63.21','5,895','365'],['N・2010','113.62','9,622','443'],['N・2023','129.74','13,485','436']])+'<p class="note">人口は小数第2位に丸めた。白金の標本写真は鉱物の見本。</p>',
      "気候A・B": charts(['A','B'],'月別平年値・1991～2020年'),
      "世界の4地点": capitals,
      "標高と気温": two(pic('coffee','アラビカコーヒーの果実（植物の参考写真）'),table(['観測点','北緯','標高','1月'],[['アディスアベバ','9°','2,354 m','16.4℃'],['バンコク','14°','3 m','27.6℃']]))+'<p class="note">緯度は整数に丸めた。標高は観測点の値。</p>',
      "気温X・Y": charts(['X','Y'],'月平均気温・1991～2020年'),
      "ローマの雨": two(charts(['ローマ'],'月降水量・1971～2000年'), pic('olives','イタリアのオリーブの木。細い葉と幹の周りの地面を見てみよう。')),
      "食卓と生産量": two(pic('tortillas','メキシコの市場。丸くのばした生地を鉄板で焼く。'),'<p class="measure">穀物の生産量 · 2019年 · 万t</p>'+ag+'<p class="note">候補はメキシコ・イタリア・バングラデシュ。甲・乙・丙はそれぞれ別の国。</p>'),
      "島の畑": '<p class="measure">フィジーの生産量 · 2019年 · 万t</p>'+table(['米','小麦','とうもろこし'],[['0.6','―','0.1']])+'<p class="note">注　― は生産量が不明。</p><div class="field-note"><b>島の料理メモ</b><p>タロいもを葉で包んで蒸し焼きにする。畑ではタロいも、沿岸の平野ではさとうきびなども育てる。</p></div>',
      "干拓地の写真": two(pic('polder','水面と陸の境目、色の違う細長い区画を探そう。'),'<figure class="polder"><svg viewBox="0 0 300 165" role="img" aria-label="湖と低い農地を堤防で隔て、排水路の水をポンプで湖へ戻す断面模式図"><rect width="300" height="165" rx="9" fill="#eff4e9"/><path d="M0 72H106V147H0Z" fill="#77b7c4"/><path d="M0 142 L71 142 120 41 137 41 171 109 210 109 218 125 226 109 300 109 V165H0Z" fill="#b9ae88"/><path d="M211 114h14l-7 12Z" fill="#498c9c"/><path d="M218 112V30H66v25" fill="none" stroke="#245854" stroke-width="3"/><path d="m59 50 7 10 7-10" fill="#245854"/><g font-size="14" fill="#173f3a"><text x="12" y="93">湖</text><text x="112" y="76">堤防</text><text x="226" y="101">農地</text><text x="188" y="148">排水路</text><text x="77" y="22">ポンプで排水</text></g></svg><figcaption>水面より低い農地の断面模式図</figcaption></figure>'),
      "二つの貿易額": '<p class="measure">起点はどちらもオランダ</p>'+trade+'<p class="note">元の統計から億円・億ドル単位に丸めた概数。矢印は品物の流れる向き。</p>',
      "欧州の相手国": two(mapimg('europe','オランダの東にドイツ、南にベルギー、その南西にフランス本土がある。'),'<p class="measure">オランダの輸出先 · 2019年</p>'+table(['順位','国'],[['1','ドイツ'],['2','ベルギー'],['3','フランス']])+'<p class="note">地図の4か国は2019年にEUに加盟していた。</p>'),
      "工場の内訳": two(pic('plant','石油を原料に使う化学工場の例。写真はサウジアラビアのジュベイル。'),band()+'<p class="note">計算用の架空の工場。金額は写真の工場の実績と無関係。</p>'),
      "4か国の産業": '<p class="measure">鉱工業の付加価値額 · 2023年 · 億ドル</p>'+bars+'<details open class="memos"><summary>4か国の産業メモ</summary>'+''.join(f'<p><b>{c}</b>　{memo}</p>' for c,_,memo in sectors)+'</details>',
      "産油国の地図": mapimg('industry','Pは南米北部、Qは西アフリカ、Rは東南アジア、Sはヨーロッパ北西部。')+'<p class="note">点は国のおよその位置。候補はイギリス・ナイジェリア・ベネズエラ・ベトナム。</p>',
      "2か国の統計":two('<h3>南アフリカ共和国</h3>'+table(['指標','2010年','2023年'],stat_rows),'<h3>メキシコ</h3>'+table(['指標','2010年','2023年'],mexico))+'<p class="note">国民総所得（GNI）は、その国の居住者などが国内外で得た所得の合計。表の一人当たり所得は一人当たり国民総所得。</p>'+emissions_comparison(),
      "所得の模型": table(['架空の国','はじめ','変化した後'],[['総所得（万円）','100','110'],['人口（人）','10','12']])+'<div class="model js-only"><label>人口だけを変えて試す <input type="range" min="8" max="16" value="10"></label><output></output><small>総所得を110万円に固定した実験</small></div>'
    }
