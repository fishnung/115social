export const concepts = {
  norms: "規範與秩序", duties: "權利與義務", government: "政府分工與監督", civic: "民主參與與政策改善",
} as const;

export type Concept = keyof typeof concepts;
export type Card = {
  id: string; title: string; copy: string[]; prompt: string; reference: string;
};
export type Tool = {
  id: string; title: string; kind: "venn" | "flow" | "government";
  words: { id: string; text: string; target?: string; source?: string; hint?: string }[];
  slots: { id: string; label: string; relation?: string }[];
  end?: string;
};
export type Station = {
  id: Concept; title: string; question: string; curriculum: string; situation?: string;
  prompt?: string; cards: Card[]; tools: Tool[]; takeaway: string; extra?: { title: string; text: string };
};

export const stations: Station[] = [
  {
    id: "norms", title: "生活規範調查局", question: "為什麼共同生活需要道德與法律？",
    curriculum: "Aa-Ⅲ-2、Ac-Ⅲ-2",
    situation: "一位駕駛把車停在自己認為符合交通規定的地方。住戶說車子擋到出入口，兩人為此爭執。",
    prompt: "即使還沒確認是否違法，雙方仍需要互相溝通嗎？",
    cards: [
      { id: "order", title: "社會為什麼需要規範？", copy: [
        "每個人的生活習慣、想法與需求不完全相同。如果大家只照自己的意思做事，就可能產生衝突。",
        "社會逐漸形成風俗習慣、宗教信仰、道德與法律等規範，協助人們共同生活。",
      ], prompt: "這些規範雖然不同，為什麼都可能影響我們的行為？",
      reference: "規範會提醒或要求人們怎麼做，幫助大家相處、減少衝突，維持共同生活的秩序。" },
      { id: "moral", title: "道德如何影響我們？", copy: [
        "誠實、守信用、主動幫助有需要的人，都是常見的道德表現。",
        "道德通常透過個人的良心、他人的看法和社會共同重視的價值來引導行為。有些行為沒有違法，但仍可能因不尊重他人而受到批評。",
      ], prompt: "道德主要依靠什麼力量影響人們？", reference: "個人的良心、社會評價與共同重視的價值，都會鼓勵或約束行為。" },
      { id: "law", title: "法律如何保障生活？", copy: [
        "交通法規要求駕駛遵守號誌，保障行人安全。",
        "法律由立法機關制定，透過國家制度執行，具有強制力。違反法律時，依具體規定可能受到處罰或承擔法律責任。",
        "法律約束某些行為，也能保障人們的權益。",
      ], prompt: "法律和道德有什麼不同的約束方式？", reference: "法律具有國家強制力。違反規定時，可能依法受罰或承擔法律責任。" },
    ],
    tools: [{
      id: "norms-venn", title: "道德與法律維恩圖", kind: "venn",
      slots: [{ id: "left", label: "道德" }, { id: "middle", label: "共同點" }, { id: "right", label: "法律" }],
      words: [
        { id: "n1", text: "受到良心與社會評價影響", target: "left", source: "moral", hint: "這張卡談的是內在感受與他人的看法。" },
        { id: "n5", text: "引導個人與群體行為", target: "middle", source: "order", hint: "想想兩種規範是否都會讓人調整做法。" },
        { id: "n3", text: "具有國家強制力", target: "right", source: "law", hint: "找出哪種規範能透過公權力執行。" },
        { id: "n2", text: "鼓勵人們自發行善", target: "left", source: "moral", hint: "想想『自發』和依法要求的差別。" },
        { id: "n4", text: "違反可能受到法定處罰", target: "right", source: "law", hint: "留意『法定』兩字。" },
        { id: "n6", text: "有助於維持社會秩序", target: "middle", source: "order", hint: "分辨這是作用，還是處罰方式。" },
      ],
    }],
    takeaway: "道德和法律的約束方式不同，都能引導行為。共同生活除了遵守法律，也需要相互尊重。",
    extra: { title: "延伸閱讀｜科技改變生活習俗", text: "電子喜帖和線上祭祖讓人們用新的方式參與。傳遞祝福、紀念家人等重視的意義仍可延續。" },
  },
  {
    id: "duties", title: "權利義務探索室", question: "我們享有哪些權利？又需要履行哪些義務？",
    curriculum: "Ac-Ⅲ-1",
    cards: [
      { id: "rights", title: "什麼是權利？", copy: [
        "權利是人民依法受到保障、可以享有或主張的自由與利益。",
        "例如，我們可以接受教育、表達自己的想法，也受到法律平等保障。",
        "憲法是國家的根本大法，規範人民的基本權利，政府也必須依法保障這些權利。",
      ], prompt: "為什麼接受教育、自由表達意見，都可以稱為權利？", reference: "這些都是人民依法受到保障，能夠享有或主張的事。" },
      { id: "obligations", title: "什麼是義務？", copy: [
        "義務是人民依法必須履行的事項。",
        "我國憲法規定的基本義務，包括依法接受國民教育、服兵役及納稅，各有相關法律規範。",
      ], prompt: "義務和自己想不想做，有什麼不同？", reference: "義務是依法應履行的事項，不完全取決於個人喜好。" },
      { id: "services", title: "公共服務從哪裡來？", copy: [
        "興建學校、維護道路、提供公共服務，都需要經費。",
        "人民與企業依法納稅，是政府公共財源的重要來源之一。政府運用公共財源推動建設與服務，讓社會得以正常運作。",
      ], prompt: "生活中的公共服務，背後需要哪些支持？", reference: "需要公共財源，也需要政府依法規劃、建設和維護，大家才能持續使用。" },
    ],
    tools: [
      { id: "rights-venn", title: "權利與義務維恩圖", kind: "venn",
        slots: [{ id: "left", label: "權利" }, { id: "middle", label: "兼具兩者" }, { id: "right", label: "義務" }],
        words: [
          { id: "d1", text: "自由表達意見", target: "left", source: "rights", hint: "這是受到保障的自由，還是法律要求人人去做的事？" },
          { id: "d4", text: "依法服兵役", target: "right", source: "obligations", hint: "觀察『依法』表示的條件和責任。" },
          { id: "d5", text: "接受國民教育", target: "middle", source: "rights", hint: "兩張資料卡都提到教育。比一比各自在說哪一面。" },
          { id: "d2", text: "受到平等保障", target: "left", source: "rights", hint: "看誰受到保障。" },
          { id: "d3", text: "依法繳納稅金", target: "right", source: "obligations", hint: "想想符合規定的人依法需要做什麼。" },
        ] },
      { id: "service-flow", title: "公共服務關係導圖", kind: "flow",
        slots: [
          { id: "duty", label: "人們共同履行的義務", relation: "支持政府取得資源" },
          { id: "fund", label: "政府取得的重要經費資源", relation: "由政府規劃與運用" },
          { id: "service", label: "政府推動的公共事務", relation: "成果供民眾使用" },
        ],
        end: "學校、道路、公園等公共服務",
        words: [
          { id: "tax", text: "依法納稅", target: "duty", source: "services", hint: "哪一項行為是公共經費的來源之一？" },
          { id: "vote", text: "選舉投票", source: "services", hint: "投票是政治參與，和經費來源有什麼差別？" },
          { id: "work", text: "公共建設與服務", target: "service", source: "services", hint: "這是政府運用經費之後推動的事。" },
          { id: "spend", text: "私人消費", source: "services", hint: "這是私人花費，和政府經費要分開看。" },
          { id: "fund", text: "公共財源", target: "fund", source: "services", hint: "想想經費是政府取得的資源，還是活動的成果。" },
          { id: "save", text: "個人儲蓄", source: "services", hint: "先分清這筆錢是自己存下來的，還是政府可運用的。" },
        ] },
    ],
    takeaway: "憲法保障人民的基本權利，也規範基本義務。接受國民教育同時具有兩個面向。共同履行義務有助於支持公共事務與服務。人民本來就享有基本權利；公共服務的提供與使用也有公共目的和適用規定，不能只看個人繳了多少稅。",
  },
  {
    id: "government", title: "政府運作研究室", question: "政府如何分工合作，又由誰監督？",
    curriculum: "Ac-Ⅲ-2、Ac-Ⅲ-3、Ac-Ⅲ-4",
    situation: "學校附近的路口很危險。哪些機關能合作改善路口？誰能監督改善是否落實？",
    cards: [
      { id: "authority", title: "政府也需要遵守規範嗎？", copy: [
        "憲法是國家的根本大法，也規範政府的組織與權力。",
        "職權就是一個機關依法能做、也應負責的事。立法院可以制定法律，行政機關依法推動政策，各機關也透過合作與監督來處理公共事務。",
      ], prompt: "為什麼不能把所有公共事務交給同一個機關決定？", reference: "各機關負責不同工作；分工與監督可以避免權力過度集中，也有助於改善公共事務。" },
      { id: "levels", title: "中央和地方如何合作？", copy: [
        "中央處理全國性事務；地方政府依職權與在地需求推動服務，也會配合中央政策。",
        "行政機關是負責規劃、執行政策的機關。例如行政院協調全國交通安全政策；市政府交通局依路況規劃地方路口改善。",
      ], prompt: "規劃全國性政策和改善地方道路，分別需要哪些機關？", reference: "中央行政機關規劃全國方向，地方行政機關依權責安排在地改善。" },
      { id: "oversight", title: "誰負責立法、監督與審判？", copy: [
        "立法院制定全國性法律，也監督中央行政施政。地方議會可以監督縣市政府，例如詢問地方道路改善的預算和進度。",
        "行政機關負責推動措施。如果發生需要法院審理的具體案件，法院依法律審理。人民也可向政府反映需求、追蹤結果。",
      ], prompt: "執行政策、監督施政和依法審判，有什麼差別？", reference: "行政機關推動措施；立法機關制定法規並監督相應層級的施政；法院依法律審理案件。" },
    ],
    tools: [{
      id: "government-map", title: "政府權責關係導圖", kind: "government",
      slots: [
        { id: "national", label: "中央行政機關｜行政院", relation: "全國交通安全方向" },
        { id: "local", label: "地方行政機關｜市政府交通局", relation: "校門口路口改善" },
        { id: "legislature", label: "立法機關｜立法院／市議會", relation: "同層級的行政機關" },
        { id: "people", label: "人民｜學生與居民", relation: "負責改善的市政府" },
      ],
      words: [
        { id: "a2", text: "執行地方改善", target: "local", source: "levels", hint: "想想誰知道各校路口的實際狀況、能安排工程。" },
        { id: "a4", text: "反映需求與監督", target: "people", source: "oversight", hint: "想想學生和居民如何把觀察帶給政府。" },
        { id: "a1", text: "規劃全國性政策", target: "national", source: "levels", hint: "從『全國』判斷工作範圍。" },
        { id: "a3", text: "立法與監督施政", target: "legislature", source: "oversight", hint: "比較誰做工程、誰追蹤工程有沒有落實。" },
      ],
    }],
    takeaway: "政府透過不同機關依法分工合作。立法機關及人民能監督施政，讓政府權力受到約束。",
  },
  {
    id: "civic", title: "民主參與行動站", question: "人民如何參與公共事務，讓制度持續改善？",
    curriculum: "Cd-Ⅲ-2、Da-Ⅲ-1",
    cards: [
      { id: "film", title: "一部電影引起社會關注", copy: [
        "2013 年，紀錄片《十二夜》呈現流浪犬在收容所中的處境，讓更多人關心流浪動物。",
        "當時部分動物可能因收容期限屆滿而被撲殺，引起社會討論。",
      ], prompt: "哪一個社會問題引起民眾關注？", reference: "大家開始關注流浪動物的收容處境，以及收容期限到了可能被撲殺的問題。" },
      { id: "advocacy", title: "人民的意見如何影響制度？", copy: [
        "動物保護團體和民眾提出改善訴求，民意代表也推動修法。",
        "2015 年立法院通過修法。2017 年起，公立收容所停止因收容期限屆滿而例行撲殺；遇到重病無法治癒等法定情形，仍可依法進行人道處置。",
      ], prompt: "從民眾關注到法律修改，中間有哪些人參與？", reference: "關心議題的民眾、動物保護團體與推動修法的民意代表，都有不同的參與方式。" },
      { id: "followup", title: "政策改變後，問題就結束了嗎？", copy: [
        "收容政策調整後，部分收容所仍面臨動物多、空間不足的問題。",
        "政府與民間團體持續推動認養、飼主教育和寵物登記，希望減少棄養、改善收容管理。政策推動後仍要觀察結果並調整做法。",
      ], prompt: "為什麼法律修改後，還需要繼續關注？", reference: "政策回應了原先的困難，實施後也可能出現新問題，需要根據結果繼續改善。" },
    ],
    tools: [{
      id: "civic-flow", title: "公共問題關係導圖", kind: "flow",
      slots: [
        { id: "issue", label: "社會問題受到關注", relation: "促成公共倡議" },
        { id: "action", label: "公共參與", relation: "推動制度回應" },
        { id: "response", label: "制度回應", relation: "實施後需要持續檢視" },
        { id: "review", label: "檢視與調整" },
      ],
      words: [
        { id: "b3", text: "修訂法規並調整收容政策", target: "response", source: "advocacy", hint: "看這張卡寫的是提出建議，還是制度已經改變。" },
        { id: "b1", text: "紀錄片讓更多人看見收容動物的處境", target: "issue", source: "film", hint: "什麼讓原本較少人注意的問題被看見？" },
        { id: "b4", text: "因應收容壓力，改善管理並加強飼主責任", target: "review", source: "followup", hint: "想想這是在政策改變前，還是在看到新困難後。" },
        { id: "b2", text: "民眾、團體與民意代表表達改善訴求", target: "action", source: "advocacy", hint: "找出哪些人參與、他們採取了什麼行動。" },
      ],
    }],
    takeaway: "人民可以表達意見、參與公共事務及監督政府，促使制度改善。政策實施後，也要依據結果和新問題持續調整。",
  },
];

export type Question = {
  id: string; concept: Concept; text: string; options: [string, string, string]; answer: 0 | 1 | 2;
  card: string; why: string; misconceptions: [string, string, string];
};

const q = (id: string, concept: Concept, text: string, options: Question["options"], answer: Question["answer"],
  card: string, why: string, misconceptions: Question["misconceptions"]): Question =>
  ({ id, concept, text, options, answer, card, why, misconceptions });

export const core = [
  q("K1", "norms", "朋友勸駕駛移車，警察依法處理違停。兩者差在哪裡？",
    ["勸說是在依法執行，警察是在表達意見", "勸說依靠人際影響，警察依規定處理", "兩者都靠當事人自行決定是否接受"], 1,
    "law", "人際勸說靠理解與相互尊重。依法處理則有公權力與規定作為依據。", ["把人際勸說和公權力的角色對調了。", "", "忽略了依法執行的強制力。"]),
  q("K2", "norms", "道德提醒乘客體諒他人，法律要求車輛遵守號誌。兩者有什麼共同作用？",
    ["協助人們調整行為，減少共同生活的衝突", "讓每個人面對同樣的情況都做出相同選擇", "把日常相處問題交由機關調查並處理"], 0,
    "order", "規範讓人知道行為會影響別人，幫助大家協調共同生活。", ["", "共同規範可以協調行為，仍可能有不同的選擇。", "把依法處理誤當成所有規範的作用方式。"]),
  q("K3", "duties", "偏遠地區的孩子有機會就學，也依規定到校接受國民教育。哪個說法符合情境？",
    ["有機會就學是義務，依規定到校是權利", "能就學受到保障，到校由個人自由選擇", "有機會就學受到保障，依規定受教育也是義務"], 2,
    "obligations", "能接受國民教育是受到保障的權利；依法接受國民教育也是義務。", ["兩段線索的意思對調了。", "忽略了『依規定』這段線索。", ""]),
  q("K4", "duties", "公園需要經費維護。依規定繳稅如何支持這項服務？",
    ["稅金可成為公共經費，由政府依規劃用於維護", "稅金按照個人使用公園的次數來分配維護費", "稅金由使用公園的人交給管理員做日常維護"], 0,
    "services", "稅收是公共財源之一，政府依法規劃運用來支持公共服務。", ["", "把公共財源的運用想成個人用多少就分多少。", "把納稅和到現場付費混在一起。"]),
  q("K5", "government", "市政府安排改善路口，市議會詢問工程進度。哪個角色做了什麼？",
    ["市政府監督施政，市議會安排改善", "市政府執行改善，市議會監督施政", "市政府審理案件，市議會制定全國法律"], 1,
    "oversight", "市政府是地方行政機關；市議會是地方立法機關，能監督地方施政。", ["把執行工程和監督工程的角色對調了。", "", "混淆法院、中央立法與地方機關的職權。"]),
  q("K6", "government", "要改善不同縣市的危險路口，哪種安排較能兼顧合作與監督？",
    ["由地方議會安排各路口工程，市府審查執行", "由中央訂定方向，也替每個路口選定施工方式", "中央規劃方向，地方按路況執行並接受監督"], 2,
    "levels", "全國方向和地方做法各有負責機關，行政施政也需要接受監督。", ["地方議會監督施政，工程安排由權責行政機關負責。", "把中央的政策方向與地方的個別工程都放在同一層級了。", ""]),
  q("K7", "civic", "居民想讓公園增加無障礙動線。哪個做法能參與公共事務？",
    ["記下難以通行的位置，向主管機關提出建議", "和家人改走較方便的入口，之後沿用這條路", "查閱各地公園照片，選一處更方便的公園"], 0,
    "advocacy", "提出具體觀察和建議，能讓公共需求進入討論。", ["", "這能改善家人的路線，還沒有向負責機關提出需求。", "這是在選擇使用地點，還沒有參與原公園的改善。"]),
  q("K8", "civic", "社區新增資源回收點後，有些路段仍常堆垃圾。為什麼要回頭檢視？",
    ["先讓每個路段使用相同做法，方便管理", "找出哪些地方還有問題，再調整做法", "依原定計畫維持現況，確認預算照常使用"], 1,
    "followup", "政策實施後還要看現場結果，才能知道哪些地方需要調整。", ["同一做法未必能處理各地的實際問題。", "", "預算有使用，仍需要檢查措施是否達到目的。"]),
];

export const scenario = [
  q("S1", "norms", "為什麼需要人行道停車規範？",
    ["讓學校附近改用同一種停車方式", "協調車輛停放與行人通行的需求", "方便依車輛數量劃出更多停車位"], 1,
    "order", "規範協調不同使用方式，讓行人可以安全通行。", ["統一做法未必能處理行人被迫繞行的問題。", "", "增加車位只是做法之一，還要顧及行人。"]),
  q("S2", "duties", "哪個做法較能兼顧行人通行與停車需求？",
    ["規劃適合的車位，讓人行道保持暢通", "加設繞行指標，維持原有停車位置", "增加停車時段，請行人挑空檔通行"], 0,
    "rights", "規劃適當車位也保留人行空間，能照顧兩種使用需求。", ["", "行人仍得繞到車道，通行障礙還在。", "要求行人改變出門時間，仍未保障他們的通行空間。"]),
  q("S3", "government", "地方人行道要改善，哪個分工合理？",
    ["法院安排路口工程，市政府追蹤進度", "市議會安排施工，交通局監督預算", "地方行政機關依權責改善，接受監督"], 2,
    "oversight", "道路改善由權責行政機關執行，地方議會可監督地方施政。", ["法院依法審理案件，日常道路工程由行政機關規劃。", "把地方施政與監督的角色對調了。", ""]),
  q("S4", "civic", "通報變少但仍有占用。較有根據的下一步是什麼？",
    ["沿用現有做法，以通報下降作為結案依據", "查持續占用的位置與原因，再調整措施", "挑通報最多的一週，做為全區調整依據"], 1,
    "followup", "24 件降到 9 件，顯示通報變少；還需要查剩餘占用的地點和原因。", ["件數下降，只能反映改善情況的一部分。", "", "單週的總數不足以定位問題或判斷成因。"]),
];
