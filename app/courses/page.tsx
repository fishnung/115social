import Image from "next/image";
import Link from "next/link";

const grade5Units = [
  { href: "/", number: "01", title: "臺灣的位置與先民足跡", subtitle: "位置 × 證據 × 共生智慧", image: "/og.png", alt: "臺灣時空探險隊第一單元主視覺", lessons: "3 課・12 項任務・15 題測驗" },
  { href: "/unit2", number: "02", title: "臺灣登上國際舞臺", subtitle: "航路 × 政權 × 文化足跡", image: "/unit2/east-asia-route-evidence.png", alt: "臺灣與東亞航路交會圖", lessons: "2 課・8 項任務・15 題測驗" },
  { href: "/unit3", number: "03", title: "成為清帝國的領土", subtitle: "移民 × 開港 × 現代化", image: "/unit3/qing-taiwan-transformation-hero.png", alt: "清帝國時期臺灣從移民開墾、港口貿易走向近代建設", lessons: "2 課・8 項任務・15 題測驗" },
  { href: "/unit4", number: "04", title: "土地的利用與變遷", subtitle: "地形 × 海岸 × 永續土地", image: "/unit4/hero.jpg", alt: "河流從山地流經台地、埤塘與平原，最後流向海岸", lessons: "3 站探索・課前預習・課後挑戰" },
];

const grade6Units = [
  { href: "/grade6/unit1", number: "01", title: "消費選擇與理財規劃", subtitle: "選擇 × 權益 × 未來計畫", image: "/grade6/unit1-consumer-finance-hero.jpg", alt: "學生在購物選擇與理財目標間進行規畫", lessons: "2 課・8 項任務・15 題測驗" },
  { href: "/grade6/unit2", number: "02", title: "戰後經濟轉型與生活轉變", subtitle: "政策 × 建設 × 科技永續", image: "/grade6/unit2-economic-transformation-hero.png", alt: "臺灣從農業、公共建設、工業發展到科技永續的轉型", lessons: "3 課・12 項任務・15 題測驗" },
  { href: "/grade6/unit3", number: "03", title: "迎向科技發展新挑戰", subtitle: "資訊 × 能源 × 生物科技", image: "/grade6/unit3/technology-challenges-hero.jpg", alt: "學生探究資訊科技、能源轉型與生物科技的效益和風險", lessons: "3 課・12 項任務・15 題測驗" },
  { href: "/grade6/unit4", number: "04", title: "生活中的規範與運作", subtitle: "規範 × 權利義務 × 公共參與", image: "/grade6/unit4/civic-life.jpg", alt: "學生觀察校門口的行人動線，社區居民一起討論公共議題", lessons: "4 站探索・課前預習・課後挑戰" },
];

function UnitCard({unit}:{unit:(typeof grade5Units)[number]}){return <article className="gateway-card"><Image src={unit.image} alt={unit.alt} width={1600} height={900}/><div><span className="unit-number">UNIT {unit.number}</span><h2>{unit.title}</h2><p>{unit.subtitle}</p><small>{unit.lessons}</small><Link href={unit.href}>進入單元 <span aria-hidden="true">→</span></Link></div></article>}

export default function Courses(){return <main className="course-gateway"><section className="gateway-hero"><div className="gateway-brand"><span className="brand-mark">島</span><span>115 社會自主學習網</span></div><p className="eyebrow">國小社會・自主學習入口</p><h1>選擇年級，<br/>開始今天的探索。</h1><p>每個單元都有圖文知識卡、互動探究、證據挑戰、單元測驗與圖片證書。進度會分別保存在這個裝置。</p><div className="grade-entrances" aria-label="選擇年級"><a href="#grade5"><b>五年級</b><span>已有 {grade5Units.length} 個單元</span></a><a href="#grade6"><b>六年級</b><span>已有 {grade6Units.length} 個單元</span></a></div></section><section className="grade-section" id="grade5"><div className="grade-heading"><p className="eyebrow">GRADE 5</p><h2>五年級社會</h2><p>從臺灣的位置與先民足跡，認識大航海時代、清帝國時期的社會轉變，以及土地的利用與變遷。</p></div><div className="gateway-units" aria-label="五年級課程單元">{grade5Units.map(unit=><UnitCard unit={unit} key={unit.href}/>)}</div></section><section className="grade-section" id="grade6"><div className="grade-heading"><p className="eyebrow">GRADE 6</p><h2>六年級社會</h2><p>從消費與經濟轉型，進一步評估資訊、能源與生物科技帶來的機會和挑戰。</p></div><div className="gateway-units" aria-label="六年級課程單元">{grade6Units.map(unit=><UnitCard unit={unit} key={unit.href}/>)}</div></section></main>}
