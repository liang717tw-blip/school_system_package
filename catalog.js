const TOWNSHIPS = [
  '秀林鄉', '新城鄉', '花蓮市', '吉安鄉', '壽豐鄉',
  '鳳林鎮', '光復鄉', '豐濱鄉', '萬榮鄉', '瑞穗鄉',
  '卓溪鄉', '玉里鎮', '富里鄉'
];

const SCHOOL_LEVELS = ['大學', '高中職', '國中', '國小', '幼兒園'];
const SOCIAL_PLATFORMS = ['LINE', 'Facebook', 'YouTube', 'Instagram', 'TikTok', 'Dcard', 'Threads'];
const CATEGORIES = [
  '校園安全', '師生管教', '教學特色', '競賽表揚',
  '營養午餐', '幼教特教', '行政建設', '政策公告', '其他'
];
const OTHER_COUNTIES_BLACKLIST = [
  '新竹市', '竹市', '新竹縣', '新竹好學', '台北市', '臺北市', '新北市', '桃園市',
  '台中市', '臺中市', '台南市', '臺南市', '高雄市', '基隆市', '苗栗縣', '彰化縣',
  '南投縣', '雲林縣', '嘉義市', '嘉義縣', '屏東縣', '宜蘭縣', '台東縣', '臺東縣',
  '澎湖縣', '金門縣', '連江縣'
];

const HUALIEN_ANCHORS = [
  '花蓮', '秀林', '吉安', '新城鄉', '壽豐', '鳳林', '光復鄉', '豐濱', '萬榮',
  '瑞穗', '卓溪', '玉里', '富里', '太魯閣', '東華大學', '慈濟大學', '花中',
  '花女', '花工', '花農', '花商', '海星中學', '四維高中', '更生日報', '花蓮最速報'
];

function isHualienRelated_(text) {
  const s = String(text || '');
  // 明確排除「竹市水源國小 / 新竹水源國小」等外縣市同名學校
  if (/(竹市|新竹).*水源國小|水源國小.*(竹市|新竹)/.test(s)) return false;

  const hasHualienAnchor = HUALIEN_ANCHORS.some(a => s.includes(a));
  if (!hasHualienAnchor) return false;

  // 若出現外縣市名稱且完全未提及「花蓮」或「秀林」，則視為外縣市新聞予以排除
  const mentionsOtherCounty = OTHER_COUNTIES_BLACKLIST.some(c => s.includes(c));
  if (mentionsOtherCounty && !s.includes('花蓮') && !s.includes('秀林')) return false;

  return true;
}

function quickClassifyEvent_(text, defaultSourceType, defaultPlatform, schools, keywords) {
  let detectedPlatform = defaultPlatform, detectedSourceType = defaultSourceType;
  const lower = text.toLowerCase();

  if (lower.includes('dcard.tw')) { detectedPlatform = 'Dcard'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('threads.net')) { detectedPlatform = 'Threads'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('youtube.com') || lower.includes('youtu.be')) { detectedPlatform = 'YouTube'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('facebook.com') || lower.includes('fb.com')) { detectedPlatform = 'Facebook'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('instagram.com')) { detectedPlatform = 'Instagram'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('tiktok.com')) { detectedPlatform = 'TikTok'; detectedSourceType = '七大社群網'; }
  else if (lower.includes('line.me') || lower.includes('today.line.me')) { detectedPlatform = 'LINE'; detectedSourceType = '七大社群網'; }

  let scopeLevel = '花蓮縣', township = '全縣性', schoolLevel = '', schoolName = '';
  for (let i = 0; i < schools.length; i++) {
    const sc = schools[i];
    const names = [sc.SchoolName].concat(String(sc.Aliases || '').split(',').map(s => s.trim()).filter(Boolean));
    if (names.some(n => n && text.includes(n))) {
      scopeLevel = '學校'; township = sc.Township; schoolLevel = sc.SchoolLevel; schoolName = sc.SchoolName;
      break;
    }
  }
  if (township === '全縣性') {
    for (let t = 0; t < TOWNSHIPS.length; t++) {
      const shortT = TOWNSHIPS[t].replace(/[鄉鎮市]$/, '');
      if (text.includes(TOWNSHIPS[t]) || (shortT.length >= 2 && text.includes(shortT))) { township = TOWNSHIPS[t]; break; }
    }
  }

  let posScore = 0, negScore = 0, isWhitelisted = false, category = '其他';
  const matchedKeywords = [];
  keywords.forEach(k => {
    if (String(k.Enabled).toUpperCase() !== 'TRUE' || !k.Keyword || !text.includes(k.Keyword)) return;
    matchedKeywords.push(k.Keyword);
    if (k.Type === '排除白名單') isWhitelisted = true;
    else if (k.Type === '正向' || k.Type === '水源專屬') {
      posScore += Number(k.Weight || 2);
      if (k.CategoryHint && category === '其他') category = k.CategoryHint;
    } else if (k.Type === '負向') {
      negScore += Number(k.Weight || 3);
      if (k.CategoryHint) category = k.CategoryHint;
    }
  });

  let sentiment = '中性';
  if (negScore > posScore && !isWhitelisted) sentiment = '負向';
  else if (posScore > 0) sentiment = '正向';

  return {
    scopeLevel, township, schoolLevel, schoolName, category, sentiment,
    confidence: 0.65, initialScore: Math.max(1, posScore + negScore),
    sourceType: detectedSourceType, platform: detectedPlatform, matchedKeywords
  };
}


const schools = [["壽豐鄉", "大學", "國立東華大學", "東華大學,東華,NDHU", "FALSE"], ["花蓮市", "大學", "慈濟大學", "慈大,慈濟科大,慈濟科技大學", "FALSE"], ["新城鄉", "大學", "大漢技術學院", "大漢學院,大漢", "FALSE"], ["花蓮市", "大學", "臺灣觀光學院", "臺觀", "FALSE"], ["花蓮市", "高中職", "國立花蓮高級中學", "花蓮高中,花中", "FALSE"], ["花蓮市", "高中職", "國立花蓮女子高級中學", "花蓮女中,花女", "FALSE"], ["花蓮市", "高中職", "國立花蓮高級工業職業學校", "花蓮高工,花工", "FALSE"], ["花蓮市", "高中職", "國立花蓮高級農業職業學校", "花蓮高農,花農", "FALSE"], ["花蓮市", "高中職", "國立花蓮高級商業職業學校", "花蓮高商,花商", "FALSE"], ["新城鄉", "高中職", "花蓮縣私立海星高級中學", "海星中學,海星高中,海星", "FALSE"], ["花蓮市", "高中職", "花蓮縣私立四維高級中學", "四維高中,四維", "FALSE"], ["花蓮市", "高中職", "慈濟大學附屬高級中學", "慈大附中,慈中", "FALSE"], ["花蓮市", "高中職", "花蓮縣立體育高級中等學校", "花蓮體中,花體", "FALSE"], ["光復鄉", "高中職", "國立光復高級商工職業學校", "光復商工,光商", "FALSE"], ["玉里鎮", "高中職", "國立玉里高級中學", "玉里高中,玉中", "FALSE"], ["吉安鄉", "高中職", "國立花蓮特殊教育學校", "花蓮特教,花特", "FALSE"], ["秀林鄉", "國中", "花蓮縣立秀林國民中學", "秀林國中", "FALSE"], ["新城鄉", "國中", "花蓮縣立新城國民中學", "新城國中", "FALSE"], ["花蓮市", "國中", "花蓮縣立花崗國民中學", "花崗國中", "FALSE"], ["花蓮市", "國中", "花蓮縣立國風國民中學", "國風國中", "FALSE"], ["花蓮市", "國中", "花蓮縣立美崙國民中學", "美崙國中", "FALSE"], ["花蓮市", "國中", "花蓮縣立自強國民中學", "自強國中", "FALSE"], ["吉安鄉", "國中", "花蓮縣立吉安國民中學", "吉安國中", "FALSE"], ["吉安鄉", "國中", "花蓮縣立宜昌國民中學", "宜昌國中", "FALSE"], ["吉安鄉", "國中", "花蓮縣立化仁國民中學", "化仁國中", "FALSE"], ["壽豐鄉", "國中", "花蓮縣立壽豐國民中學", "壽豐國中", "FALSE"], ["壽豐鄉", "國中", "花蓮縣立平和國民中學", "平和國中", "FALSE"], ["鳳林鎮", "國中", "花蓮縣立鳳林國民中學", "鳳林國中", "FALSE"], ["鳳林鎮", "國中", "花蓮縣立萬榮國民中學", "萬榮國中", "FALSE"], ["光復鄉", "國中", "花蓮縣立光復國民中學", "光復國中", "FALSE"], ["豐濱鄉", "國中", "花蓮縣立豐濱國民中學", "豐濱國中", "FALSE"], ["瑞穗鄉", "國中", "花蓮縣立瑞穗國民中學", "瑞穗國中", "FALSE"], ["瑞穗鄉", "國中", "花蓮縣立富源國民中學", "富源國中", "FALSE"], ["玉里鎮", "國中", "花蓮縣立玉里國民中學", "玉里國中", "FALSE"], ["玉里鎮", "國中", "花蓮縣立三民國民中學", "三民國中", "FALSE"], ["玉里鎮", "國中", "花蓮縣立玉東國民中學", "玉東國中", "FALSE"], ["富里鄉", "國中", "花蓮縣立富里國民中學", "富里國中", "FALSE"], ["富里鄉", "國中", "花蓮縣立東里國民中學", "東里國中", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉水源國民小學", "水源國小,水源小學,水源少棒,水源", "TRUE"], ["秀林鄉", "國小", "花蓮縣秀林鄉秀林國民小學", "秀林國小", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉景美國民小學", "景美國小", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉崇德國民小學", "崇德國小", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉銅門國民小學", "銅門國小", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉文蘭國民小學", "文蘭國小", "FALSE"], ["秀林鄉", "國小", "花蓮縣秀林鄉和平國民小學", "和平國小", "FALSE"], ["新城鄉", "國小", "花蓮縣新城鄉北埔國民小學", "北埔國小", "FALSE"], ["新城鄉", "國小", "花蓮縣新城鄉嘉里國民小學", "嘉里國小", "FALSE"], ["新城鄉", "國小", "花蓮縣新城鄉康樂國民小學", "康樂國小", "FALSE"], ["新城鄉", "國小", "花蓮縣新城鄉新城國民小學", "新城國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市中正國民小學", "中正國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市明義國民小學", "明義國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市明禮國民小學", "明禮國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市忠孝國民小學", "忠孝國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市中華國民小學", "中華國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市鑄強國民小學", "鑄強國小", "FALSE"], ["花蓮市", "國小", "花蓮縣花蓮市北濱國民小學", "北濱國小", "FALSE"], ["花蓮市", "國小", "國立東華大學附設實驗國民小學", "東華附小,附小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉吉安國民小學", "吉安國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉宜昌國民小學", "宜昌國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉北昌國民小學", "北昌國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉稻香國民小學", "稻香國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉化仁國民小學", "化仁國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉太昌國民小學", "太昌國小", "FALSE"], ["吉安鄉", "國小", "花蓮縣吉安鄉光華國民小學", "光華國小", "FALSE"], ["壽豐鄉", "國小", "花蓮縣壽豐鄉壽豐國民小學", "壽豐國小", "FALSE"], ["壽豐鄉", "國小", "花蓮縣壽豐鄉志學國民小學", "志學國小", "FALSE"], ["壽豐鄉", "國小", "花蓮縣壽豐鄉平和國民小學", "平和國小", "FALSE"], ["鳳林鎮", "國小", "花蓮縣鳳林鎮鳳林國民小學", "鳳林國小", "FALSE"], ["鳳林鎮", "國小", "花蓮縣鳳林鎮北林國民小學", "北林國小", "FALSE"], ["光復鄉", "國小", "花蓮縣光復鄉光復國民小學", "光復國小", "FALSE"], ["光復鄉", "國小", "花蓮縣光復鄉太巴塱國民小學", "太巴塱國小", "FALSE"], ["豐濱鄉", "國小", "花蓮縣豐濱鄉豐濱國民小學", "豐濱國小", "FALSE"], ["豐濱鄉", "國小", "花蓮縣豐濱鄉港口國民小學", "港口國小", "FALSE"], ["萬榮鄉", "國小", "花蓮縣萬榮鄉萬榮國民小學", "萬榮國小", "FALSE"], ["萬榮鄉", "國小", "花蓮縣萬榮鄉明利國民小學", "明利國小", "FALSE"], ["瑞穗鄉", "國小", "花蓮縣瑞穗鄉瑞穗國民小學", "瑞穗國小", "FALSE"], ["瑞穗鄉", "國小", "花蓮縣瑞穗鄉富源國民小學", "富源國小", "FALSE"], ["卓溪鄉", "國小", "花蓮縣卓溪鄉卓溪國民小學", "卓溪國小", "FALSE"], ["卓溪鄉", "國小", "花蓮縣卓溪鄉太平國民小學", "太平國小", "FALSE"], ["玉里鎮", "國小", "花蓮縣玉里鎮玉里國民小學", "玉里國小", "FALSE"], ["玉里鎮", "國小", "花蓮縣玉里鎮中城國民小學", "中城國小", "FALSE"], ["玉里鎮", "國小", "花蓮縣玉里鎮源城國民小學", "源城國小", "FALSE"], ["富里鄉", "國小", "花蓮縣富里鄉富里國民小學", "富里國小", "FALSE"], ["富里鄉", "國小", "花蓮縣富里鄉東里國民小學", "東里國小", "FALSE"], ["秀林鄉", "幼兒園", "花蓮縣秀林鄉水源國小附設幼兒園", "水源附幼,水源幼兒園", "TRUE"], ["花蓮市", "幼兒園", "花蓮縣立花蓮幼兒園", "花蓮市立幼兒園,花蓮幼兒園", "FALSE"], ["吉安鄉", "幼兒園", "花蓮縣吉安鄉立幼兒園", "吉安鄉幼,吉安幼兒園", "FALSE"], ["新城鄉", "幼兒園", "花蓮縣新城鄉立幼兒園", "新城鄉幼,新城幼兒園", "FALSE"], ["壽豐鄉", "幼兒園", "花蓮縣壽豐鄉立幼兒園", "壽豐鄉幼,壽豐幼兒園", "FALSE"], ["玉里鎮", "幼兒園", "花蓮縣玉里鎮立幼兒園", "玉里鎮幼,玉里幼兒園", "FALSE"], ["花蓮市", "幼兒園", "花蓮縣非營利幼兒園（綜合）", "非營利幼兒園,準公共幼兒園,私幼,公幼,幼兒園", "FALSE"]].map(([Township,SchoolLevel,SchoolName,Aliases,IsSpotlight])=>({Township,SchoolLevel,SchoolName,Aliases,IsSpotlight}));
const seedWords = [["KW_P01", "正向", "獲獎", 3, "競賽表揚", "TRUE"], ["KW_P02", "正向", "奪冠", 3, "競賽表揚", "TRUE"], ["KW_P03", "正向", "金牌", 3, "競賽表揚", "TRUE"], ["KW_P04", "正向", "特優", 3, "競賽表揚", "TRUE"], ["KW_P05", "正向", "表揚", 2, "競賽表揚", "TRUE"], ["KW_P06", "正向", "全國第一", 3, "競賽表揚", "TRUE"], ["KW_P07", "正向", "創新教學", 2, "教學特色", "TRUE"], ["KW_P08", "正向", "AI教育", 2, "教學特色", "TRUE"], ["KW_P09", "正向", "雙語教育", 2, "教學特色", "TRUE"], ["KW_P10", "正向", "族語傳承", 2, "教學特色", "TRUE"], ["KW_P11", "正向", "文化傳承", 2, "教學特色", "TRUE"], ["KW_P12", "正向", "特色課程", 2, "教學特色", "TRUE"], ["KW_P13", "正向", "少棒佳績", 3, "競賽表揚", "TRUE"], ["KW_P14", "正向", "偏鄉關懷", 2, "教學特色", "TRUE"], ["KW_P15", "正向", "公益捐贈", 2, "行政建設", "TRUE"], ["KW_P16", "正向", "教育部肯定", 3, "競賽表揚", "TRUE"], ["KW_N01", "負向", "霸凌", 4, "校園安全", "TRUE"], ["KW_N02", "負向", "體罰", 4, "師生管教", "TRUE"], ["KW_N03", "負向", "不當管教", 4, "師生管教", "TRUE"], ["KW_N04", "負向", "性平", 4, "校園安全", "TRUE"], ["KW_N05", "負向", "狼師", 5, "校園安全", "TRUE"], ["KW_N06", "負向", "食物中毒", 5, "營養午餐", "TRUE"], ["KW_N07", "負向", "營養午餐異物", 4, "營養午餐", "TRUE"], ["KW_N08", "負向", "校安事件", 4, "校園安全", "TRUE"], ["KW_N09", "負向", "墜樓", 5, "校園安全", "TRUE"], ["KW_N10", "負向", "家長抗議", 3, "行政建設", "TRUE"], ["KW_N11", "負向", "投訴", 3, "行政建設", "TRUE"], ["KW_N12", "負向", "陳情", 2, "行政建設", "TRUE"], ["KW_N13", "負向", "虐童", 5, "幼教特教", "TRUE"], ["KW_N14", "負向", "師資荒", 3, "行政建設", "TRUE"], ["KW_N15", "負向", "代理教師缺額", 3, "行政建設", "TRUE"], ["KW_N16", "負向", "校舍漏水", 3, "行政建設", "TRUE"], ["KW_N17", "負向", "停課爭議", 3, "政策公告", "TRUE"], ["KW_N18", "負向", "弊案", 4, "行政建設", "TRUE"], ["KW_W01", "排除白名單", "反霸凌宣導", 0, "", "TRUE"], ["KW_W02", "排除白名單", "防災演練", 0, "", "TRUE"], ["KW_W03", "排除白名單", "防治宣導", 0, "", "TRUE"], ["KW_W04", "排除白名單", "性平研習", 0, "", "TRUE"], ["KW_W05", "排除白名單", "友善校園週", 0, "", "TRUE"], ["KW_S01", "水源專屬", "水源國小", 5, "教學特色", "TRUE"], ["KW_S02", "水源專屬", "水源少棒", 5, "競賽表揚", "TRUE"], ["KW_S03", "水源專屬", "水源國民小學", 5, "教學特色", "TRUE"], ["KW_S04", "水源專屬", "秀林鄉水源", 4, "教學特色", "TRUE"]].map(([KeywordID,Type,Keyword,Weight,CategoryHint,Enabled])=>({KeywordID,Type,Keyword,Weight,CategoryHint,Enabled}));
