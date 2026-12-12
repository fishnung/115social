export const concepts = {
  terrain: "地形條件", adapt: "因地調整", change: "土地用途轉型",
  coast: "海岸特徵", use: "海岸利用", hazard: "開發與災害風險",
  water: "水資源使用", tradeoff: "方案取捨",
} as const;

export type Concept = keyof typeof concepts;
export type Choice = {
  id: string; concept: Concept; text: string; options: string[];
  answer: number; why: string; hint?: string; clue?: string;
};
export type Clue = { id: string; title: string; facts: string[]; art?: string; caption?: string; extra?: boolean; concept?: Concept };
export type Tool = {
  id: string; concept: Concept; title: string; instruction: string;
  kind: "chain" | "group" | "compare";
  cards: { id: string; text: string; slot: string; clue: string; art?: string }[];
  slots: { id: string; label: string; count: number }[];
  hint: string;
};

export type Station = {
  id: string; title: string; question: string; curriculum: string; clues: Clue[];
  tools: Tool[]; checks: Choice[]; pre: Choice; post: Choice;
};
const q = (id: string, concept: Concept, text: string, options: string[], answer: number, why: string, hint?: string, clue?: string): Choice =>
  ({ id, concept, text, options, answer, why, hint, clue });

export const warmups = [
  q("W1", "terrain", "哪一種地形四周較高、中間平坦？", ["台地", "盆地", "丘陵"], 1, "盆地四周較高，中間低而平坦。台地的平坦面比周圍高。", "想像一個碗，碗邊比碗底高。哪一種地形的高低像這樣？"),
  q("W2", "water", "早期居民可以利用哪一種設施取得地下水？", ["水井", "港口", "堤防"], 0, "水井向下挖到地下有水的地方，可以取用地下水。", "地下水在地面下。哪一種設施能往下取得水？"),
  q("W3", "use", "哪一種活動主要利用海洋資源？", ["種植茶樹", "開採礦石", "捕撈魚類"], 2, "捕撈海中的魚類，直接利用了海洋的生物資源。", "想一想這三項活動取得的資源，哪一項主要來自海裡？"),
];

export const shores = [
  {
    id: "sand", title: "西部｜七股一帶", art: "sand", name: "沙岸",
    groupLabel: "找長沙帶與兩側水域",
    feature: "一條長長的沙洲，把外海和內側的淺水區隔開",
    hint: "找找看，圖中有沒有一條長沙帶？它的兩側是不是都有水？",
    contrast: "西部看沙洲有沒有隔開兩側水域；北部看岸線有沒有一凸一凹。",
    use: "部分沙洲內側的水域較避風浪，符合水質等條件時可以養蚵。",
  },
  {
    id: "bay", title: "北部｜深澳一帶", art: "bay", name: "岬灣",
    groupLabel: "找一凸一凹的岸線",
    feature: "有岩岬向海突出，也有海灣向陸地凹入",
    hint: "沿著岸線看：哪裡向外突出？哪裡往內凹？找同時有這兩種形狀的圖。",
    contrast: "北部看岸線的一凸一凹；西部看長沙洲兩側的水，東部則看岩壁有多陡。",
    use: "凹入的海灣有時能受岬角遮蔽，人們可以在適當的位置停船。",
  },
  {
    id: "cliff", title: "東部｜清水斷崖一帶", art: "cliff", name: "斷層海岸",
    groupLabel: "找貼著海面的高陡岩壁",
    feature: "高而陡的岩壁緊靠海面，山與海之間的平地很窄",
    hint: "看岩壁和海面交接的地方。哪張圖的山壁幾乎直直落到海邊？",
    contrast: "東部這張圖要看山壁有多陡；北部岬灣圖要看岸線向外凸、向內凹的形狀。",
    use: "東部海岸有些地方很陡，有些地方有較平坦的海岸階地。清水斷崖讓我們看見陡壁；花蓮豐濱新社的居民則在部分較平坦的階地上開闢梯田。",
  },
  {
    id: "reef", title: "南部｜墾丁一帶", art: "reef", name: "珊瑚礁海岸",
    groupLabel: "找靠近海面的礁岩",
    feature: "靠近海邊，有珊瑚礁形成的岩礁",
    hint: "看看近岸的淺水區，哪張圖能看到成片的礁岩？",
    contrast: "南部這張圖的礁岩在淺水邊展開，和東部高而陡的山壁不同。",
    use: "可以規劃礁岸觀察，並限制踩踏以保護生態。",
  },
] as const;

export const stations: Station[] = [
  {
    id: "land", title: "土地使用調查員", question: "同一塊土地，為什麼以前和現在的用法不同？", curriculum: "Ab-Ⅲ-3、Ca-Ⅲ-2",
    clues: [
      { id: "profile", title: "沿著河流看地形", art: "profile", caption: "地形概念示意，位置與距離未按比例", facts: ["板塊長期擠壓使臺灣山脈隆起，河水也會侵蝕和搬運泥沙。", "許多河流從山地向海流；盆地中央低平，平原廣闊，台地頂部較平坦但高於周圍。"] },
      { id: "pond", title: "桃園台地｜埤塘的前後變化", art: "pond", facts: ["早期田地多在較高而平坦的台地上，取用河水不容易。居民挖埤塘收集雨水。", "後來增加工業與住宅用地；部分埤塘填平，部分保留為生態公園。"] },
      { id: "forest", title: "太平山｜從林場到森林遊樂區", facts: ["以前這裡有伐木、運送木材的工作。", "保育觀念改變後，天然林禁伐，昔日林場轉型發展森林遊憩。"] },
      { id: "tea", title: "北埔丘陵｜茶園與體驗", extra: true, concept: "adapt", facts: ["緩坡排水良好，人們利用丘陵種茶。", "在地茶文化也成為休閒農業與觀光體驗的一部分。"] },
      { id: "city", title: "臺北盆地｜河運、市街與捷運", extra: true, concept: "change", facts: ["淡水河曾是航運與交易路線，沿岸有市街。", "人口與車流增加後，興建大眾運輸改善壅塞。"] },
      { id: "plain", title: "屏東平原｜從甘蔗到熱帶水果", extra: true, concept: "change", facts: ["地勢平坦、水源充足，早期種稻米及甘蔗。", "製糖業沒落後，利用溫暖氣候發展蓮霧等熱帶水果。"] },
    ],
    tools: [
      { id: "L-map", concept: "adapt", title: "因果關係導圖", instruction: "用三張詞卡解釋：桃園台地的田怎麼取得灌溉用水？", kind: "chain", hint: "想一想哪個是原本的困難，哪個是居民採取的做法。",
        slots: [{ id: "a", label: "原有條件", count: 1 }, { id: "b", label: "居民做法", count: 1 }, { id: "c", label: "直接影響", count: 1 }],
        cards: [{ id: "3", text: "農田有蓄存的雨水可用", slot: "c", clue: "pond" }, { id: "1", text: "地勢較高，取河水不易", slot: "a", clue: "pond" }, { id: "2", text: "挖埤塘收集雨水", slot: "b", clue: "pond" }, { id: "4", text: "工業及住宅用地增加", slot: "", clue: "pond" }] },
      { id: "L-compare", concept: "change", title: "比較案例｜轉型動力", instruction: "哪一張詞卡最能解釋各地的用途為什麼改變？", kind: "compare", hint: "回查是哪一種需求或觀念改變。",
        slots: [{ id: "a", label: "部分桃園埤塘被填平", count: 1 }, { id: "b", label: "太平山不再以伐木為主", count: 1 }],
        cards: [{ id: "2", text: "森林保育觀念與政策改變", slot: "b", clue: "forest" }, { id: "1", text: "工業和住宅需要更多用地", slot: "a", clue: "pond" }, { id: "3", text: "糖業轉型改種熱帶水果", slot: "", clue: "plain" }] },
    ],
    checks: [
      q("L1", "terrain", "圖上哪個線索有助於判斷地形是台地？", ["平坦面低於四周地勢", "平坦面高於周圍地面", "地面由小山連續起伏"], 1, "台地頂部較平坦，並高於周圍。", "同樣看到平坦面時，再比較它和周圍的高低。", "profile"),
      q("L2", "adapt", "桃園台地早期挖埤塘，最直接解決什麼問題？", ["田地坡度太陡", "耕地面積太小", "灌溉取水不易"], 2, "埤塘能收集雨水，提供灌溉用水。", "先想埤塘裡存的是什麼。", "pond"),
      q("L3", "change", "哪個變化最能解釋太平山轉型？", ["保育受到重視，開發重點改為遊憩", "茶園擴大，林地逐步改成種茶用地", "取水需求增加，林地逐步改為埤塘"], 0, "保育觀念與政策改變後，原林場轉向森林遊憩。", "比較兩個時期如何看待森林的用途。", "forest"),
    ],
    pre: q("LP", "adapt", "學校在高處種菜，附近河流位置低。若想利用雨水澆灌，哪項設施最有幫助？", ["把菜畦墊高以加快排水", "設集雨槽保存屋頂雨水", "挖排水溝把雨水引出園區"], 1, "集雨槽能留下雨水，供缺水時使用。", "哪個做法能把雨水存到需要時再用？", "pond"),
    post: q("LA", "change", "一個丘陵茶鄉想保留茶園生產，又增加居民收入。哪個做法最符合這兩項要求？", ["將多數茶園改為旅宿用地", "保留茶園並減少遊客活動", "保留茶園並提供採茶體驗"], 2, "採茶體驗能保留生產，也增加農戶的收入來源。", "檢查選項是否同時保留生產並增加收入。", "tea"),
  },
  {
    id: "coast", title: "海岸發展規劃員", question: "看見什麼海岸特徵，可以判斷這裡適合哪些活動？", curriculum: "Bb-Ⅲ-1、Ab-Ⅲ-3",
    clues: shores.map((shore) => ({ id: shore.id, title: shore.title, art: shore.art, caption: "海岸教學示意", facts: [shore.feature + "。", shore.hint] })),
    tools: [
      { id: "C-group", concept: "coast", title: "分類—描述—命名", instruction: "先看各組要找的地形。每組放一張圖卡和一張描述卡，配對後再選海岸名稱。", kind: "group", hint: "先看岸線的形狀、坡度和水域的位置。",
        slots: shores.map((s) => ({ id: s.id, label: s.groupLabel, count: 2 })),
        cards: [...shores.slice().reverse().map(s => ({ id: s.id + "-photo", text: s.title, slot: s.id, clue: s.id, art: s.art })), ...[shores[2], shores[0], shores[3], shores[1]].map(s => ({ id: s.id + "-desc", text: s.feature, slot: s.id, clue: s.id }))] },
    ],
    checks: [
      q("C1", "coast", "哪一組地形線索最能辨認北部岬灣？", ["岸邊有陡壁，山坡貼近海面", "有岩岸向外突出，也有灣向內凹", "有狹長沙地，和海隔出淺水區"], 1, "向外突出的是岬角，向內凹的是海灣。", "找出同時有向外突出和向內凹的線索。", "bay"),
      q("C2", "use", "海灣內的位置為什麼常比突出岸角適合停船？", ["較能遮蔽外海的風浪", "較容易維持筆直的航道", "較容易形成廣大的沙灘"], 0, "部分海灣受岬角遮蔽，灣內比外側更避風。", "比較哪一側比較直接面向外海。", "bay"),
    ],
    pre: q("CP", "use", "如果要找一小塊較平坦的土地耕作，你會先看哪裡？哪個圖中線索支持你的選擇？", ["陡壁，因為山壁從高處延伸到海邊", "海岸階地，因為位置比較靠近海水", "海岸階地，因為可見較平坦的階面"], 2, "海岸階地有較平坦的階面，可以先找其中適合耕作的地段。豐濱新社的梯田就是一個例子。", "比較兩張圖的地面坡度。哪一張圖留有一塊較平的地面？", "cliff"),
    post: q("CA", "use", "一處海岸有沙洲把淺水灣和外海隔開。若要利用受遮蔽水域做小規模養殖調查，要先選哪處觀察？", ["沙洲內側的淺水灣", "沙洲外側的迎浪處", "沙洲頂部的乾沙地"], 0, "沙洲內側的淺水灣較受遮蔽。實際養殖仍須確認水質等條件。", "想一想沙洲替哪一側擋住外海風浪。", "sand"),
  },
  {
    id: "sustain", title: "永續土地決策員", question: "當開發帶來好處也改變環境，我們怎麼選？", curriculum: "Ca-Ⅲ-1、Ce-Ⅲ-2、Da-Ⅲ-1",
    clues: [
      { id: "slope", title: "廬山｜風險從哪裡來？", art: "slope", facts: ["河谷兩側曾有許多溫泉旅館。辛樂克颱風帶來強降雨，溪水暴漲，溫泉區受重創。", "後續調查也發現地層滑動。縣政府輔導業者移到埔里福興農場一帶重建。"] },
      { id: "ground", title: "西南沿海｜用水與下陷", art: "ground", facts: ["部分地區的農漁業仰賴地下水。抽取速度長期超過補充，可能讓含水地層壓密。", "同一種產業可有不同用水做法，例如減少抽取、改用合適替代水源。"] },
      { id: "river", title: "愛河｜以前與整治後", facts: ["人口和工廠增加，一些家庭、工廠廢水排進愛河。", "汙水下水道系統將廢水截流並送去處理。河岸也重新規劃為親水空間。"] },
      { id: "care", title: "海岸保育｜兩種行動", concept: "tradeoff", facts: ["岸邊的垃圾會進入海中。淨灘能移除已在岸上的垃圾。", "可重複使用的物品有助減少一次性垃圾；規劃是否開放或如何使用時，也要考慮棲地。"] },
      { id: "houses", title: "延伸｜花宅與魯凱族好茶舊社", extra: true, concept: "tradeoff", facts: ["澎湖花宅居民用在地材料建石牆，菜宅矮牆讓作物避風。", "魯凱族好茶舊社運用在地石板與建築知識，讓房屋適應當地環境。"] },
    ],
    tools: [
      { id: "S-map", concept: "water", title: "因果關係導圖", instruction: "用詞卡連出用水和地面變化的關係。", kind: "chain", hint: "先找人的取水行為，再找地層發生的變化。",
        slots: [{ id: "a", label: "使用需求", count: 1 }, { id: "b", label: "取水行為", count: 1 }, { id: "c", label: "可能後果", count: 1 }],
        cards: [{ id: "3", text: "地層壓密，地面可能下陷", slot: "c", clue: "ground" }, { id: "1", text: "養殖用水需求上升", slot: "a", clue: "ground" }, { id: "4", text: "河水因強降雨暴漲", slot: "", clue: "slope" }, { id: "2", text: "抽取地下水長期超過補充", slot: "b", clue: "ground" }] },
      { id: "S-compare", concept: "tradeoff", title: "多元觀點與比較分析", instruction: "在這個模擬案例中，三方各提供一項觀察。把資料配對到他們主要想確認的事。", kind: "compare", hint: "找出哪張資料能回答這個角色提出的問題。",
        slots: [{ id: "a", label: "居民｜住家和道路安全", count: 1 }, { id: "b", label: "養殖戶｜維持生產", count: 1 }, { id: "c", label: "管理單位｜減少超抽", count: 1 }],
        cards: [{ id: "2", text: "替代水源的水量與養殖成本", slot: "b", clue: "ground" }, { id: "3", text: "抽水量與地下水位長期紀錄", slot: "c", clue: "ground" }, { id: "1", text: "淹水位置與道路受損紀錄", slot: "a", clue: "ground" }] },
    ],
    checks: [
      q("S1", "hazard", "廬山事件之後，要評估原地重建的安全，哪組資料最直接？", ["旅館房價與旅遊淡旺季", "河道洪水紀錄與地層滑動範圍", "溫泉水溫與交通時間"], 1, "洪水與地層滑動資料直接關係到選址安全。", "哪組資料能解釋原址為什麼受災？", "slope"),
      q("S2", "water", "哪項做法最直接降低地下水超抽造成的下陷風險？", ["改用可行替代水源並減少抽取", "加高道路以減輕雨後積水", "集中抽水時間以方便管理"], 0, "降低抽取量，才能針對超抽的成因處理。", "分辨處理下陷的成因和處理已發生的影響。", "ground"),
      q("S3", "tradeoff", "愛河附近想兼顧遊憩與水質，哪一項能直接處理汙染來源？", ["改善步道並集中清除漂流物", "增加河岸照明並設觀景平台", "截流處理廢水並維護親水區"], 2, "處理廢水能從來源減少汙染，維護親水區則照顧遊憩。", "哪項做法能在廢水入河前處理？", "river"),
    ],
    pre: q("SP", "tradeoff", "海邊遊客增加後垃圾變多。管理單位要兼顧遊憩與減少垃圾，哪個方案最合適？", ["維持開放，減少一次性用品並定期清理", "維持開放，增建停車區並集中宣傳", "擴大步道，增加清掃但維持原用量"], 0, "源頭減量配合清理，能兼顧開放及減少垃圾。", "哪個方案同時處理新垃圾和已留下的垃圾？", "care"),
    post: q("SA", "tradeoff", "沿海養殖區要維持生產，並在一年內減少地下水抽取。已有可用替代水源，何者符合兩項條件？", ["保留養殖並加高池岸，抽水量照舊", "分期改用替代水源並監測抽水量", "停用所有水源並停止本區養殖"], 1, "分期改用替代水源能保留生產，也能以紀錄確認抽水量有下降。", "找出同時保留養殖、減少抽水的證據。", "ground"),
  },
];

export const challenge = [
  q("Q1", "terrain", "有個地方的平坦面高於旁邊的河谷。哪個地形最符合這個描述？", ["台地", "盆地", "丘陵"], 0, "平坦面較高是台地的重要線索。", "比較頂部和周圍的高度。", "profile"),
  q("Q2", "adapt", "居民住在排水良好的緩坡，想種茶。哪個做法較能配合地形？", ["將坡地挖成蓄水池再種茶", "在緩坡按地勢配置茶園", "沿溪低處開闢常淹水的茶田"], 1, "善用排水良好的緩坡，能配合茶園對排水的需求。", "想一想哪些地點排水較好。", "tea"),
  q("Q3", "change", "一地原本種甘蔗，製糖業衰退後改種適合高溫的水果。最能說明什麼？", ["用途主要隨地勢高低改變", "交通路線會決定作物種類", "產業需求改變會帶動土地轉型"], 2, "產業需求改變後，農民仍可利用原有環境條件調整作物。", "地形沒變時，有什麼條件先變了？", "plain"),
  q("Q4", "coast", "觀察到狹長沙地的內外兩側都有水，內側水面比較平靜。最像哪一種景觀？", ["珊瑚礁和礁岩平臺", "沙洲和沙洲後方潟湖", "陡崖和狹窄的岩岸"], 1, "沙洲能把潟湖與外海部分隔開。", "找出能解釋兩側水域的地形組合。", "sand"),
  q("Q5", "use", "規劃小船停靠點時，哪項地形線索最直接有利？", ["岸壁很陡，岸上高於海面", "低潮時外露的礁盤範圍廣", "凹入的灣有岬角阻擋外浪"], 2, "灣內受遮蔽，較適合評估避風停船。", "比較船在哪裡較不直接面向外海風浪。", "bay"),
  q("Q6", "hazard", "山區某道路旁有曾滑動的坡地，豪雨後又出現新裂縫。何者最合理？", ["舊滑動與新裂縫都應納入風險評估", "裂縫只代表表土乾燥，可維持原用法", "只要過去修過路，便可沿用原評估"], 0, "舊滑動與豪雨後出現的裂縫都值得評估，才能據以決定是否開放。", "哪個做法同時利用過去和現在的資料？", "slope"),
  q("Q7", "water", "某平原抽取地下水多年，監測顯示地面逐漸降低。哪個做法最直接處理成因？", ["加高路面以降低積水影響", "降低抽水量並監測水位變化", "加深水井以維持原用水量"], 1, "降低抽水才對應地層下陷的用水成因。", "哪個做法改變了抽取量？", "ground"),
  q("Q8", "tradeoff", "可在既有步道看潮間帶，居民也希望降低生物受踩踏。哪個方案同時符合？", ["讓遊客留在步道並安排導覽", "增建便道供遊客分散下到礁區", "將既有步道改為限制通行區"], 0, "留在既有步道便可觀察，並減少走進生物棲地。", "同時檢查能不能觀察，以及是否離開步道。", "care"),
];

export const names = shores.map((shore, i) => q(
  "CN" + (i + 1), "coast", "為這組命名｜" + shore.feature,
  [shores[2].name, shores[0].name, shores[3].name, shores[1].name],
  [1, 3, 0, 2][i], shore.title + "是" + shore.name + "的例子。" + shore.feature + "。", shore.hint, shore.id,
));
