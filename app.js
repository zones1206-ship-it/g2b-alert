// 장비 프로젝트 레이더 - 클라이언트 로직
// data/announcements.json 을 읽어 분야/유형으로 필터링/그룹핑해서 렌더링한다.

const KEYWORDS = [
  "반도체 장비",
  "디스플레이 장비",
  "TGV 장비",
];

const UNCLASSIFIED_LABEL = "기타 / 미분류";
const CATEGORIES = [...KEYWORDS, UNCLASSIFIED_LABEL];

const KEYWORD_ICONS = {
  "반도체 장비": "M9 2h6v2h-6zM9 20h6v2h-6zM2 9h2v6H2zM20 9h2v6h-2zM6 6h12v12H6z M9.5 9.5h5v5h-5z",
  "디스플레이 장비": "M3 4h18v13H3zM8 21h8M12 17v4",
  "TGV 장비": "M12 3l7 4v6c0 4-3 6.5-7 8-4-1.5-7-4-7-8V7z M9 12l2 2 4-4",
};

const LOCALE_STORAGE_KEY = "g2b-alert-locale";
const PROCESS_UNKNOWN = "__unknown__";

const UI = {
  ko: {
    all: "전체", processAll: "공정 전체", processUnknown: "공정 미분류",
    selectedFilters: (types, processes) => `유형 ${types}개 · 공정 ${processes}개 선택 중`,
    total: (n) => `총 ${n}건`, count: (n) => `${n}건`,
    deadline: "마감", deadlineUnknown: "마감일 확인 필요", closed: "마감", dueToday: "오늘 마감",
    countryUnknown: "국가 미상", translationIncomplete: "번역 덜 됨", reviewNeeded: "장비인지 확인 필요",
    new: "신규", basic: "기본 정보", schedule: "일정 정보", noticeInfo: "공고 정보",
    summary: "핵심 요약", attachments: "첨부파일", sourceLink: "원문 공고 보기",
    noDescription: "상세 설명이 제공되지 않았습니다.", noBudget: "예산 정보 없음",
    noDeadline: "확인 필요", noApplicable: "해당 없음", preDeadline: "마감 전(수집 기준)",
    koreanFallback: "한국어 번역", originalEnglish: "영문 원문",
  },
  en: {
    all: "All", processAll: "All processes", processUnknown: "Unclassified process",
    selectedFilters: (types, processes) => `${types} notice type(s) · ${processes} process(es) selected`,
    total: (n) => `${n} total`, count: (n) => `${n}`,
    deadline: "Deadline", deadlineUnknown: "Check deadline", closed: "Closed", dueToday: "Due today",
    countryUnknown: "Unknown country", translationIncomplete: "Translation incomplete", reviewNeeded: "Review equipment match",
    new: "NEW", basic: "Overview", schedule: "Schedule", noticeInfo: "Commercial details",
    summary: "Summary", attachments: "Attachments", sourceLink: "View original notice",
    noDescription: "No detailed description was provided.", noBudget: "Budget not available",
    noDeadline: "Check source", noApplicable: "Not applicable", preDeadline: "Open when collected",
    koreanFallback: "Korean translation", originalEnglish: "Original English",
  },
};

function loadLocale() {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "en" || saved === "ko") return saved;
  } catch (e) {}
  if (typeof location !== "undefined" && new URLSearchParams(location.search).get("lang") === "en") return "en";
  return typeof navigator !== "undefined" && !navigator.language.toLowerCase().startsWith("ko") ? "en" : "ko";
}

function t(key, ...args) {
  const value = (UI[state.locale] || UI.ko)[key];
  return typeof value === "function" ? value(...args) : (value || key);
}

function uiText(ko, en) {
  return state.locale === "en" ? en : ko;
}

const EN_LABELS = {
  "반도체": "Semiconductor", "디스플레이": "Display", "베트남": "Vietnam", "인도": "India",
  "사전 계약 공지": "Advance contract award notice", "캐나다": "Canada", "미국": "United States", "독일": "Germany", "태국": "Thailand", "인도네시아": "Indonesia",
  "말레이시아": "Malaysia", "멕시코": "Mexico", "브라질": "Brazil", "러시아": "Russia",
  "싱가포르": "Singapore", "필리핀": "Philippines",
  "캄보디아": "Cambodia", "호주": "Australia", "튀르키예": "Türkiye",
  "아랍에미리트": "United Arab Emirates", "사우디아라비아": "Saudi Arabia",
  "오스트리아": "Austria", "벨기에": "Belgium", "체코": "Czechia", "덴마크": "Denmark",
  "스페인": "Spain", "핀란드": "Finland", "프랑스": "France", "아일랜드": "Ireland",
  "이탈리아": "Italy", "네덜란드": "Netherlands", "폴란드": "Poland", "포르투갈": "Portugal",
  "스웨덴": "Sweden", "유럽": "Europe",
  "불가리아": "Bulgaria", "크로아티아": "Croatia", "키프로스": "Cyprus",
  "에스토니아": "Estonia", "그리스": "Greece", "헝가리": "Hungary",
  "라트비아": "Latvia", "리투아니아": "Lithuania", "룩셈부르크": "Luxembourg",
  "몰타": "Malta", "루마니아": "Romania", "슬로바키아": "Slovakia",
  "슬로베니아": "Slovenia", "노르웨이": "Norway", "아이슬란드": "Iceland",
  "리히텐슈타인": "Liechtenstein", "스위스": "Switzerland",
  "반도체 장비": "Semiconductor equipment", "디스플레이 장비": "Display equipment", "TGV 장비": "TGV equipment",
  "기타 / 미분류": "Other / unclassified", "국내": "Korea", "중국": "China", "일본": "Japan", "대만": "Taiwan", "영국": "United Kingdom",
  "견적요청": "Request for quotation", "유형 미지정": "Unspecified type",
  "정식입찰": "Formal tender", "사전규격": "Pre-specification", "프로젝트 정보": "Project lead",
  "자료 제출 요청": "Request for materials",
  "공급사 모집": "Supplier recruitment", "수출상담회": "Export consultation", "구매상담회": "Buyer consultation",
  "낙찰·수주결과": "Award result", "취소·철회": "Cancelled / withdrawn",
  "세정": "Cleaning", "본딩": "Bonding", "검사": "Inspection", "증착": "Deposition", "건식 식각": "Dry etching",
  "습식 식각": "Wet etching", "스퍼터링": "Sputtering", "패키징": "Packaging", "열처리": "Thermal processing",
  "계측": "Metrology", "화학기상증착(CVD)": "Chemical vapor deposition (CVD)",
  "원자층증착(ALD)": "Atomic layer deposition (ALD)", "화학기계연마(CMP)": "Chemical mechanical polishing (CMP)",
};

function label(value) {
  if (!value || state.locale === "ko") return value;
  return EN_LABELS[value] || value;
}

function isEnglishText(value) {
  return /[A-Za-z]/.test(value || "") && !hasEastAsianText(value);
}

function hasEastAsianText(value) {
  return /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value || "");
}

// Exact source text keys ensure corrected notices never inherit stale translations.
const EN_NOTICE_TITLES = {
  "[DGIST 제2026-207호] 화학기상증착장비 구매(Refurbish 장비)": "[DGIST No. 2026-207] Purchase of refurbished chemical vapor deposition equipment",
  "입찰공고(제2026–074호) 300mm 웨이퍼용 FOUP": "[Tender No. 2026–074] FOUP for 300 mm wafers",
  "[공고 제2026-41호] 한국나노기술원 Utility 설비 통합관제시스템(HMI) 고도화 사업 1식": "[Notice No. 2026-41] KANC utility equipment monitoring and control system (HMI) upgrade, one lot",
  "[공고 제2026-38-01호] 금속막 원자층 증착 장비 (Metal Atomic Layer Deposition) 1대 구매 (내자)(재공고)": "[Notice No. 2026-38-01] Purchase of one metal-film atomic layer deposition system (domestic procurement, reissued)",
  "2026 서남아 반도체 공급망 진입지원 사업": "2026 program supporting entry into the Southwest Asian semiconductor supply chain",
  "입찰공고(제2026–076호) 디지털 PCR 시스템": "[Tender No. 2026–076] Digital PCR system",
  "프로버": "Prober",
  "반도체 관련 공고": "Semiconductor-related notice",
  "진공 장비": "Vacuum equipment",
  "플라즈마 질량분석 장비": "Plasma mass spectrometry equipment",
  "EB-PVD 코팅챔버 및 진공시스템": "EB-PVD coating chamber and vacuum system",
};

function noticeTitles(item) {
  return [item.title, item.translatedTitle, item.koreanTitle, item.englishTitle,
    item.originalTitle, item.originalJapaneseTitle];
}

function englishNoticeTitle(item) {
  const reviewed = Object.hasOwn(EN_NOTICE_TITLES, item.title) ? EN_NOTICE_TITLES[item.title] : "";
  if (reviewed && item.englishTitleSource === "machine") return reviewed;
  return [item.englishTitle, item.translatedTitle, item.originalTitle].find(isEnglishText)
    || reviewed || (isEnglishText(item.title) ? item.title : "");
}

function renderEnglishTitleStatus(item) {
  if (state.locale !== "en") return "";
  const title = englishNoticeTitle(item);
  if (!title) return "";
  if (item.englishTitleSource === "machine" && title === item.englishTitle) {
    return '<span class="notice-title-status">Machine translated</span>';
  }
  return "";
}

function baseDisplayTitle(item) {
  if (state.locale === "en") {
    return englishNoticeTitle(item) || "English title pending";
  }
  return item.title || item.originalTitle || "";
}

function renderOriginalTitle(item) {
  if (state.locale !== "en" || (item.englishTitleSource !== "machine" && isEnglishText(item.englishTitle))) return "";
  if (!englishNoticeTitle(item)) {
    const source = [item.koreanTitle, item.title, item.translatedTitle, item.originalTitle, item.originalJapaneseTitle];
    const korean = source.find(value => /\p{Script=Hangul}/u.test(value));
    const text = korean || source.find(Boolean);
    if (!text) return "";
    return `<span class="notice-original-title">${korean ? "Korean title" : "Source title"} · ${escapeHtml(text)}</span>`;
  }
  const original = item.originalJapaneseTitle || item.originalTitle;
  if (!original || original.trim() === baseDisplayTitle(item).trim()) return "";
  return `<span class="notice-original-title">${uiText("원문 제목", "Original title")} · ${escapeHtml(original)}</span>`;
}

function displayTitle(item) {
  const base = baseDisplayTitle(item);
  const original = state.locale === "ko" && item.titlePinyinCount > 0 && item.originalTitle;
  const lot = ["MOFCOM", "EBNEW"].includes(item.sourceCode)
    ? item.projectNo?.match(/\/[A-Z0-9]+$/i)?.[0] : "";
  return base + (lot ? " " + lot : "") + (original && original !== base ? " (" + original + ")" : "");
}

function equipmentHeadline(item, locale = state.locale) {
  const parts = item.participation?.items || [];
  const first = parts[0];
  if (!first) return "";
  const name = locale === "en" ? (first.englishName || first.originalName || first.name) : first.name;
  // 영어판에서 영어 장비명이 없으면 한글 장비명 대신 영어 공고 제목을 쓰도록 비워 둔다.
  if (locale === "en" && !isEnglishText(name)) return "";
  return name ? name + (parts.length > 1 ? (locale === "en" ? ` + ${parts.length - 1} more` : ` 외 ${parts.length - 1}종`) : "") : "";
}

function purchaseBadge(item) {
  const purchaseEnd = item.participation?.purchaseEnd || "";
  const end = purchaseEnd.slice(0, 10);
  const bid = item.participation?.bidDeadline || item.dueDate;
  const earlier = end < item.dueDate ||
    (end === item.dueDate && purchaseEnd.includes("T") && bid?.includes("T") && purchaseEnd < bid);
  if (!end || !isValidOpen(item) || !earlier) return "";
  const days = daysUntil(end);
  if (!Number.isFinite(days)) return "";
  const offset = BID_TIME_OFFSETS[item.countryCode];
  const timed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(purchaseEnd) && offset;
  const closed = timed ? Date.now() >= Date.parse(purchaseEnd + offset) : days < 0;
  const label = closed ? uiText("문서 구매 종료", "Document purchase closed")
    : `${uiText("문서 구매 마감", "Purchase deadline")} ${days <= 0 ? "D-Day" : `D-${days}`}`;
  return `<span class="dday-badge document-badge">${label}</span>`;
}

const BID_TIME_OFFSETS = { CN: "+08:00", TW: "+08:00", JP: "+09:00", KR: "+09:00" };

function localBidTime(item, value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  const offset = BID_TIME_OFFSETS[item.countryCode];
  if (!offset) return value.replace("T", " ");
  const zone = offset === "+08:00" ? "UTC+8" : "UTC+9";
  const kst = koreanBidTime(item, value);
  return kst ? `${value.replace("T", " ")} (${uiText("현지", "local")} ${zone}) / ${kst}` : value;
}

function koreanBidTime(item, value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/.test(value || "")) return "";
  const offset = /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? "" : BID_TIME_OFFSETS[item.countryCode];
  if (offset === undefined) return "";
  const utc = Date.parse(value + offset);
  if (!Number.isFinite(utc)) return "";
  return `${new Date(utc + 9 * 3600000).toISOString().slice(0, 16).replace("T", " ")} (KST)`;
}

function documentPrice(info) {
  const raw = info.documentPrice;
  if (!raw) return "";
  const options = raw.normalize("NFKC").split("/").map(part =>
    part.trim().match(/^([¥$])\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/));
  if (options.some(option => !option)) return raw;
  const formatted = options.map(([, symbol, digits, fraction]) =>
    symbol + Number(digits.replaceAll(",", "")).toLocaleString("en-US") + (fraction || ""));
  const [, symbol, digits, fraction] = options.find(option => option[1] === "¥") || options[0];
  const rate = info.documentFx?.[symbol === "¥" ? "CNY" : "USD"];
  const won = Number(digits.replaceAll(",", "") + (fraction || "")) * rate;
  const approx = Number.isFinite(won) && won > 0
    ? state.locale === "en" ? ` (approx. ₩${Math.round(won).toLocaleString("en-US")})`
      : won < 10000 ? ` (약 ${Math.round(won).toLocaleString("ko-KR")}원)`
        : ` (약 ${Math.round(won / 10000).toLocaleString("ko-KR")}만 원)`
    : "";
  return formatted.join(" / ") + approx;
}

function formatQuantity(value) {
  return String(value ?? "").replace(/(\d)\s*(?:대|台|臺|units?)$/i, "$1" + uiText("대", " units"))
    .replace(/(\d)\s*(?:套|세트)$/i, "$1" + uiText("세트", " sets"))
    .replace(/(\d)\s*(?:식|式|sets?)$/i, "$1" + uiText("식", " sets"))
    .replace(/(\d)\s*(?:개|pieces?)$/i, "$1" + uiText("개", " pieces"));
}

function renderParticipation(item) {
  const info = item.participation;
  if (!info) return "";
  const items = info.items || [];
  const quantity = items.some(entry => entry.quantity);
  const lot = items.some(entry => entry.lot);
  const list = items.length ? `<table class="participation-items">
    <thead><tr><th scope="col">${uiText("품목", "Equipment")}</th>
      ${quantity ? `<th scope="col">${uiText("수량", "Quantity")}</th>` : ""}
      ${lot ? `<th scope="col">${uiText("로트", "Lot")}</th>` : ""}</tr></thead>
    <tbody>${items.map(entry => {
      const name = (state.locale === "en" ? entry.englishName || entry.name : entry.name)
        || uiText("품목명 번역 미확인", "Equipment translation unavailable");
      return `<tr><td>${escapeHtml(name)}${detailOriginal(name, entry.originalName)}
      </td>${quantity ? `<td>${escapeHtml(formatQuantity(entry.quantity))}</td>` : ""}
      ${lot ? `<td>${escapeHtml(entry.lot || "")}</td>` : ""}</tr>`;
    }).join("")}</tbody>
    </table>` : "";
  const answer = value => value === true ? uiText("허용", "Allowed") : value === false ? uiText("불가", "Not allowed") : "";
  const docPeriod = [info.purchaseStart, info.purchaseEnd].filter(Boolean).map(x => localBidTime(item, x)).join(" ~ ");
  const row = (ko, en, value) => detailRow(uiText(ko, en), value, String);
  const href = typeof info.platformUrl === "string" && /^https?:\/\/[^\s"'<>]+$/i.test(info.platformUrl) ? info.platformUrl : "";
  const localizedRow = (ko, en, field) => {
    let original = info[field];
    if (!original) return "";
    if (field === "purchasePlace" && href) {
      const url = value => value.replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
      original = original.replace(/(?:https?:\/\/|www\.)[A-Za-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9_./%?=&+#~-]*)?/gi,
        match => url(match) === url(href) ? "" : match).replace(/[(（]\s*[)）]/g, "").trim();
    }
    if (!original) return "";
    const translation = info.koreanFields?.[field];
    const needsTranslation = translation === null || /[\u3041-\u30fa\u3400-\u9fff]/.test(original);
    const value = state.locale === "en" ? original
      : translation || (needsTranslation ? "한국어 번역 미확인" : original);
    return detailRow(uiText(ko, en), value, String, {original});
  };
  const platform = href ? `<div class="notice-detail-row"><dt>${uiText("구매 플랫폼", "Purchase platform")}</dt><dd><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(href)}</a></dd></div>` : "";
  const rules = [
    detailRow(uiText("문서 구매 기간", "Document purchase period"), docPeriod, String, {badge: purchaseBadge(item)}),
    localizedRow("문서 구매 방법", "Purchase method", "purchaseMethod"),
    platform,
    localizedRow("문서 구매 장소", "Purchase location", "purchasePlace"),
    row("문서 가격", "Document price", documentPrice(info)),
    detailRow(item.noticeType === MATERIAL_REQUEST ? noticeDeadlineLabel(item) : uiText("투찰 마감", "Bid deadline"),
      localBidTime(item, info.bidDeadline || item.dueDate), String),
    localizedRow("개찰 장소", "Bid opening location", "openingPlace"),
    row("공동 수급", "Consortium bids", answer(info.consortiumAllowed)),
    row("문서 미구매 시 투찰", "Bid without documents", answer(info.bidWithoutDocuments)),
    localizedRow("입찰 대행기관", "Tender agency", "agency"),
    row("담당자 (기관 대표번호)", "Contact (agency switchboard)", info.agencyPhone),
    localizedRow("납품기한", "Delivery deadline", "deliveryPeriod"),
    localizedRow("납품장소", "Delivery location", "deliveryPlace"),
  ].join("");
  return list || rules ? `<section class="detail-section participation">
    <h4>${uiText("참여 판단 정보", "Bid requirements")}</h4>
    ${list}${rules ? `<dl class="notice-detail-list">${rules}</dl>` : ""}</section>` : "";
}

function compactNoticeTitle(item) {
  const base = baseDisplayTitle(item).trim();
  const suffix = base.match(/\s*(?:\(\d{1,2}\)\s*)?(?:\/|#)([A-Z]*\d+[A-Z\d-]*)$|\s+\((\d{1,2})\)$/i);
  const chinese = ["MOFCOM", "EBNEW"].includes(item.sourceCode);
  const projectLot = chinese
    ? item.projectNo?.match(/\/([A-Z\d-]+)$/i)?.[1] : "";
  const title = suffix ? base.slice(0, suffix.index).trimEnd().replace(/\s+[-–—]$/, "") : base;
  const lot = item.participation?.items?.[0]?.lot || projectLot || suffix?.[1] || (!chinese && suffix?.[2]);
  return { title: title || base, lot };
}

function noticeLotLabel(lot) {
  return lot ? `<span class="lot-label">${uiText("로트 ", "Lot ")}${escapeHtml(lot)}</span>` : "";
}

function displayOrg(item) {
  if (state.locale === "en" && isEnglishText(item.originalOrg)) return item.originalOrg;
  const org = displayField(item.org || item.originalOrg || "");
  return state.locale === "ko" && (item.orgPinyinCount > 0 || item.showOriginalOrg) && item.originalOrg && item.originalOrg !== org
    ? org + " (" + item.originalOrg + ")" : org;
}

function displayField(value) {
  if (state.locale === "ko" || !value) return value;
  const translated = label(value);
  return hasEastAsianText(translated) ? "See original-language details" : translated;
}

function displayDescription(item) {
  if (state.locale === "en") {
    if (item.sourceCode === "TED") return "Equipment category is based on the original title. Check TED for specifications and submission requirements.";
    const original = [item.originalDescription, item.originalSummary].find(isEnglishText);
    if (original) return original;
  }
  return displayField(item.description) || t("noDescription");
}

// 수집원의 한국어 정식 명칭. 화면에는 약어를 단독으로 두지 않고 한국어
// 이름과 함께 보여준다(약어만 보면 어디 공고인지 알 수 없다).
// 여기 값은 각 기관의 공식 한국어 명칭이며 추측 번역이 아니다.
const SOURCE_NAMES_KO = {
  TED: "EU 전자입찰공보",
  KANC: "한국나노기술원",
  NNFC: "나노종합기술원",
  KRISS: "한국표준과학연구원",
  KAIST: "한국과학기술원",
  DGIST: "대구경북과학기술원",
  KOTRA: "대한무역투자진흥공사",
  JETRO: "일본무역진흥기구",
  KKJ: "일본 정부조달 포털",
  AIST: "일본 산업기술종합연구소",
  IISC: "인도과학원",
  ITRI: "대만 산업기술연구원",
  EBNEW: "중국 비롄왕",
  MOFCOM: "중국 국제입찰망",
};

// 카드 배지에 쓰는 짧은 표기. 자리가 좁아 한국어 이름을 다 넣기 어려우므로
// 국내 기관은 한국어 이름을, 해외 기관은 "한국어 이름(약어)"을 쓴다.
const SOURCE_BADGE_LABELS = {
  TED: "EU 전자입찰공보(TED)",
  KANC: "한국나노기술원",
  NNFC: "나노종합기술원",
  KRISS: "표준과학연구원",
  KAIST: "한국과학기술원",
  DGIST: "대구경북과기원",
  KOTRA: "대한무역투자진흥공사",
  JETRO: "일본무역진흥기구",
  KKJ: "일본 정부조달 포털(KKJ)",
  AIST: "일본 산업기술종합연구소(AIST)",
  IISC: "인도과학원(IISc)",
  ITRI: "대만 산업기술연구원",
  EBNEW: "중국 비롄왕",
  MOFCOM: "중국 국제입찰망",
};

function sourceFullName(item) {
  if (["BOAMP", "TENDERNED"].includes(item.sourceCode)) return item.source;
  const code = item.sourceCode;
  if (state.locale === "en") return code || (isEnglishText(item.source) ? item.source : "Unknown source");
  const ko = SOURCE_NAMES_KO[code];
  return ko ? `${ko}(${code})` : (item.source || code || "출처 미상");
}

function sourceBadgeLabel(item) {
  if (state.locale === "en") return sourceFullName(item);
  return SOURCE_BADGE_LABELS[item.sourceCode] || item.source || item.sourceCode || "출처 미상";
}

// 원문 버튼 문구. 한국어 기관명을 앞세우고 공식 약어는 괄호로만 남긴다.
// 새 수집원이 추가되면 여기에 한 줄만 추가하면 되고, 없는 소스는
// "원문 공고 보기"로 자동 처리된다.
const SOURCE_LINK_LABELS = {
  TED: "EU 전자입찰공보(TED) 원문 보기",
  KANC: "한국나노기술원 원문 공고 보기",
  NNFC: "나노종합기술원 원문 공고 보기",
  KRISS: "한국표준과학연구원 원문 공고 보기",
  KOTRA: "대한무역투자진흥공사(KOTRA) 원문 공고 보기",
  EBNEW: "중국 비롄왕(EBNEW) 원문 공고 보기",
  MOFCOM: "중국 국제입찰망(MOFCOM) 원문 공고 보기",
  JETRO: "일본무역진흥기구(JETRO) 원문 공고 보기",
  KKJ: "KKJ에서 수집한 원문 공고 보기",
  AIST: "일본 산업기술종합연구소(AIST) 원문 보기",
  IISC: "인도과학원(IISc) 원문 보기",
  DGIST: "대구경북과학기술원(DGIST) 원문 공고 보기",
  ITRI: "대만 산업기술연구원(ITRI) 원문 공고 보기",
  KAIST: "나라장터 원문 공고 보기",
};

const NOTICE_TYPE_LABELS = {
  "사전 계약 공지": { label: "사전 계약 공지", cls: "notice-type-prespec" },
  "사전규격": { label: "사전규격", cls: "notice-type-prespec" },
  "자료 제출 요청": { label: "자료 제출 요청", cls: "notice-type-prespec" },
  "정식입찰": { label: "정식입찰", cls: "notice-type-formal" },
  "프로젝트 정보": { label: "프로젝트 정보", cls: "notice-type-project" },
  "공급사 모집": { label: "공급사 모집", cls: "notice-type-project" },
  "수출상담회": { label: "수출상담회", cls: "notice-type-consult" },
  "구매상담회": { label: "구매상담회", cls: "notice-type-consult" },
  "낙찰·수주결과": { label: "낙찰·수주결과", cls: "notice-type-result" },
  "취소·철회": { label: "취소·철회", cls: "notice-type-result" },
};

const MATERIAL_REQUEST = "자료 제출 요청";
const UNKNOWN_TYPE = "유형 미지정";
function filterType(item) {
  return item.noticeType || UNKNOWN_TYPE;
}

const TYPE_FILTERS = ["전체", "견적요청", UNKNOWN_TYPE, "사전 계약 공지", "사전규격", MATERIAL_REQUEST, "정식입찰", "프로젝트 정보", "공급사 모집", "수출상담회", "구매상담회", "낙찰·수주결과", "취소·철회"];

// Local SVG flags render consistently on Windows as well as mobile devices.
const COUNTRY_FLAGS = {
  "국내": "kr", "중국": "cn", "베트남": "vn", "인도": "in", "미국": "us",
  "캐나다": "ca", "일본": "jp", "영국": "gb", "독일": "de", "대만": "tw",
  "태국": "th", "인도네시아": "id", "말레이시아": "my", "멕시코": "mx", "브라질": "br",
  "러시아": "ru", "싱가포르": "sg", "필리핀": "ph", "오스트리아": "at", "벨기에": "be",
  "체코": "cz", "덴마크": "dk", "스페인": "es", "핀란드": "fi", "프랑스": "fr",
  "아일랜드": "ie", "이탈리아": "it", "네덜란드": "nl", "폴란드": "pl", "포르투갈": "pt",
  "스웨덴": "se", "불가리아": "bg", "크로아티아": "hr", "키프로스": "cy", "에스토니아": "ee",
  "그리스": "gr", "헝가리": "hu", "라트비아": "lv", "리투아니아": "lt", "룩셈부르크": "lu",
  "몰타": "mt", "루마니아": "ro", "슬로바키아": "sk", "슬로베니아": "si", "노르웨이": "no",
  "아이슬란드": "is", "리히텐슈타인": "li", "스위스": "ch", "캄보디아": "kh", "호주": "au",
  "튀르키예": "tr", "아랍에미리트": "ae", "사우디아라비아": "sa",
};
const countryByCode = new Map();
const codeByName = new Map();
for (const [name, code] of Object.entries(COUNTRY_FLAGS)) {
  countryByCode.set(code, name);
  codeByName.set(name, code);
  codeByName.set(EN_LABELS[name]?.toLowerCase(), code);
}
for (const alias of ["한국", "대한민국", "south korea"]) codeByName.set(alias, "kr");
codeByName.set("사우디", "sa");
const missingFlags = new Set();

function countryInfo(item) {
  const raw = String(item.country || "").trim();
  const key = String(item.countryCode || "").trim().toLowerCase();
  const code = countryByCode.has(key) ? key : codeByName.get(raw.toLowerCase());
  const name = countryByCode.get(code);
  const missing = key || raw;
  if ((!code || (key && key !== code)) && missing && !missingFlags.has(missing)) {
    missingFlags.add(missing);
    console.warn("Unmapped country flag", key, raw);
  }
  return {code, text: name === "국내" ? uiText("한국", "Korea") : label(name || raw) || key.toUpperCase() || t("countryUnknown")};
}

function countryMarkup(item) {
  const {code, text} = countryInfo(item);
  const image = code ? `<img class="country-flag" src="assets/flags/${code}.svg" width="20" height="15" alt="" aria-hidden="true">` : "";
  return image + escapeHtml(text);
}

const state = {
  tab: "home",
  openNoticeIds: new Set(),
  locale: loadLocale(),
  selected: new Set(CATEGORIES),
  selectedNoticeTypes: new Set(), // 비어있으면 "전체"(모든 정보 유형 표시)
  selectedProcesses: new Set(), // 비어있으면 모든 공정 표시
  showOnlyNew: false, // true면 NEW(48시간 이내 최초발견) 공고만 표시
  dueSoonOnly: false, // true면 D-7 이내 마감 공고만 표시(대시보드 "마감 임박" 카드용)
  region: "all", // "all" | "domestic" | "overseas" — 홈 대시보드 지역 필터, 공고 탭에도 함께 적용됨
  fundingRegion: "all",
  fundingSearch: "",
  noticeSearch: "",
  data: { updatedAt: null, items: [] },
};

// firstSeenAt(우리 시스템이 실제로 처음 발견한 시각) 기준 48시간 이내면
// NEW로 본다 — 공고의 등록일/마감일은 이 판단에 쓰지 않는다.
const NEW_BADGE_WINDOW_MS = 48 * 60 * 60 * 1000;
function isNewItem(item) {
  if (!item.firstSeenAt) return false;
  const seenTime = new Date(item.firstSeenAt).getTime();
  if (Number.isNaN(seenTime)) return false;
  return Date.now() - seenTime < NEW_BADGE_WINDOW_MS;
}

const SEEN_NEW_NOTICES_KEY = "g2b-seen-new-notices";
let seenNewNotices;
let newNoticeObserver;

function newNoticeAttribute(item) {
  return item.id && isNewItem(item) ? ' data-new-notice="' + new Date(item.firstSeenAt).getTime() + '"' : "";
}

function observeNewNotices(container) {
  const cards = container.querySelectorAll("[data-new-notice]");
  if (!cards.length || typeof IntersectionObserver === "undefined") return;
  if (!newNoticeObserver) {
    seenNewNotices = new Map();
    try {
      const stored = JSON.parse(localStorage.getItem(SEEN_NEW_NOTICES_KEY)) || {};
      for (const [id, expiry] of Object.entries(stored)) {
        if (expiry > Date.now()) seenNewNotices.set(id, expiry);
      }
    } catch {}
    newNoticeObserver = new IntersectionObserver((entries) => {
      let changed = false;
      for (const { isIntersecting, intersectionRatio, target } of entries) {
        if (!isIntersecting || !intersectionRatio || !target.isConnected) continue;
        newNoticeObserver.unobserve(target);
        const id = target.dataset.noticeId;
        if (seenNewNotices.has(id)) continue;
        const expires = Number(target.dataset.newNotice) + NEW_BADGE_WINDOW_MS;
        if (expires <= Date.now()) continue;
        seenNewNotices.set(id, expires);
        target.classList.add("new-notice-flash");
        changed = true;
      }
      if (changed) {
        try { localStorage.setItem(SEEN_NEW_NOTICES_KEY, JSON.stringify(Object.fromEntries(seenNewNotices))); } catch {}
      }
    }, { threshold: 0.01 });
  }
  for (const card of cards) {
    if (!seenNewNotices.has(card.dataset.noticeId)) newNoticeObserver.observe(card);
  }
}

function stopObservingNewNotices(container) {
  if (!newNoticeObserver) return;
  for (const card of container.querySelectorAll("[data-new-notice]")) newNoticeObserver.unobserve(card);
}

// --- 대시보드 공용 헬퍼 (기존 필터/렌더 로직은 그대로 두고 추가만 한다) ---

function matchesRegion(item) {
  if (state.region === "domestic") return item.country === "국내";
  if (state.region === "overseas") return !!item.country && item.country !== "국내";
  return true;
}

// 같은 공고가 여러 분야(keywords)에 속해 카드 목록에서는 여러 번 보일 수 있는데,
// 대시보드 KPI/통계는 "몇 건의 공고가 있는지"를 물어보는 것이므로 id 기준으로
// 한 번씩만 센다("중복 공고 제외" 요구사항).
function uniqueItems(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

// 원문 제목에 명시된 종료 공고만 판정한다. 정정·재입찰은 종료로 보지 않는다.
function terminalNoticeLabel(item) {
  const title = [item.originalTitle, item.title].filter(Boolean).join(" ");
  if (/撤项公告|撤項公告|终止公告|終止公告|取消公告|废标公告|廢標公告|입찰\s*(?:취소|철회|중단)|유찰\s*공고/i.test(title)
      || item.noticeType === "취소·철회"
      || ["취소", "철회", "취소·철회", "중단", "유찰"].includes(item.status)) return "취소·철회";
  if (item.noticeType === "낙찰·수주결과" || ["낙찰", "낙찰·수주결과"].includes(item.status) ||
      /中标结果公告|中標結果公告|中标公告|中標公告|成交公告|评标结果公示|評標結果公示|심사결과\s*공시|낙찰\s*(?:결과\s*)?공고/i.test(title)) return "낙찰·수주결과";
  return "";
}

// 여객 안내 완제품은 제조 공정 장비가 아니다. 기존 원본 공고는 보존한다.
function isPassengerDisplay(item) {
  const title = [item.originalTitle, item.title].filter(Boolean).join(" ");
  return /passenger information departure (?:display|디스플레이) systems?\b|여객\s*(?:출발\s*)?안내용\s*디스플레이/i.test(title);
}

function normalizeNoticeForDisplay(item) {
  if (isPassengerDisplay(item)) return { ...item, equipmentStatus: "제외" };
  const terminal = terminalNoticeLabel(item);
  if (terminal) return { ...item, noticeType: terminal };
  const original = item.originalDescription || "";
  if (item.sourceCode === "JETRO" && item.noticeType === "정식입찰" &&
      /\btime[- ]limit\s+for\s+the\s+submission\s+of\s+the\s+requested\s+materials?\s*:/i.test(original) &&
      !/\btime[- ]limit\b[^:.]{0,80}\btenders?\s*:/i.test(original)) {
    return { ...item, noticeType: MATERIAL_REQUEST,
      description: item.description?.replace(/입찰\s*마감(?=\s*:)/g, "자료 제출 마감") };
  }
  return item;
}

function noticeDeadlineLabel(item) {
  return item.noticeType === MATERIAL_REQUEST
    ? uiText("자료 제출 마감", "Materials due")
    : t("deadline");
}

// These two sources share the same Chinese procurement numbering system.
// The complete project number includes the lot suffix.
function noticeHistoryKey(item) {
  const { sourceCode, projectNo, postedDate } = item;
  if (!["EBNEW", "MOFCOM"].includes(sourceCode) || !projectNo ||
      !/^\d{4}-\d{2}-\d{2}$/.test(postedDate || "")) return "";
  const number = projectNo.trim().toUpperCase();
  return /^\d{4}-[A-Z0-9]+(?:\/[A-Z0-9]+)?$/.test(number)
    ? number : "";
}

function latestNoticeVersions(items) {
  const groups = new Map();
  for (const item of items) {
    const key = noticeHistoryKey(item);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const replacements = new Map();
  // KANC 제2026-45호 and the G2B amendment cover the same single unit.
  const agency = items.find(item => item.sourceCode === "KANC" && item.id === "cid5801");
  const amendment = items.find(item => item.sourceCode === "G2B" && item.id === "g2bR26BK01883533");
  if (agency && amendment && [agency, amendment].every(item =>
    item.org?.replace(/^재단법인\s*/, "") === "한국나노기술원" &&
    /8인치클러스터스퍼터\)?1대/.test(item.title?.replace(/\s/g, "")) &&
    item.postedDate === "2026-12-08" && item.dueDate === "2026-12-21" &&
    !hasClosedStatus(item))) {
    replacements.set(agency.id, null);
    replacements.set(amendment.id, {
      ...amendment,
      attachments: [...(amendment.attachments || []), ...(agency.attachments || [])],
      noticeHistory: [agency],
    });
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    // 마감일이 없는 정정 안내는 같은 날이나 그 뒤에 마감일이 적힌 공고가 다시
    // 나왔을 때만 지난 기록으로 넘긴다. 아니면 최신 안내이므로 그대로 보여 준다.
    const clarifications = group.filter((item) => !item.dueDate && /澄清|变更|變更/.test(item.originalTitle || "") &&
      group.some((other) => other.dueDate && other.postedDate >= item.postedDate));
    const dated = group.filter((item) => !clarifications.includes(item));
    const versions = [...dated].sort((a, b) => b.postedDate.localeCompare(a.postedDate) ||
      Number(b.sourceCode === "MOFCOM") - Number(a.sourceCode === "MOFCOM") ||
      a.id.localeCompare(b.id));
    const latest = versions[0];
    const comparableTitle = (item) => (item.originalTitle || "").replace(/[\s\-－—]+/g, "");
    const sameDay = versions.filter((item) => item.postedDate === latest.postedDate);
    // A single source may publish multiple genuine revisions on the same day.
    // Across mirrors the project number, date, deadline and notice type identify the same posting.
    if (sameDay.some((item) => item !== latest && (item.dueDate !== latest.dueDate ||
      item.noticeType !== latest.noticeType || (item.sourceCode === latest.sourceCode &&
      (!comparableTitle(latest) || comparableTitle(item) !== comparableTitle(latest)))))) continue;
    const history = [...versions.slice(1), ...clarifications];
    replacements.set(latest.id, { ...latest, noticeHistory: history });
    for (const item of history) replacements.set(item.id, null);
  }
  return items.flatMap((item) => {
    const replacement = replacements.has(item.id) ? replacements.get(item.id) : item;
    return replacement ? [replacement] : [];
  });
}

// 마감일 미확인 및 종료 공고는 열려 있는 공고 수에 넣지 않는다.
// 공고 목록 및 원문 링크는 유지한다.
function hasClosedStatus(item) {
  return ["마감", "마감완료", "종료", "폐기"].includes(item.status);
}

function isValidOpen(item, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate || "") ||
      terminalNoticeLabel(item) || hasClosedStatus(item)) return false;
  const days = daysUntil(item.dueDate, typeof today === "string" ? today : undefined);
  return Number.isFinite(days) && days >= 0;
}

function isGuestKoreanTitle(value) {
  const title = (value || "").replace(/\b(?:PVD|CVD|AOI|AOH|OLED|AMOLED|FOUP|TFT|LCD|AI|ALD|BOE|TCL|CSOT|LTPS|VISIONOX)\b/gi, "");
  return /\p{Script=Hangul}/u.test(title) && !/[\p{Script=Latin}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title);
}

function isGuestPreviewTender(item) {
  const equipment = equipmentHeadline(item, "ko");
  return item.noticeType === "정식입찰" && (equipment
    ? isGuestKoreanTitle(equipment) : !(item.titlePinyinCount > 0) && isGuestKoreanTitle(item.title));
}

// 홈 대시보드가 기준으로 삼는 "유효 공고" 집합: 중복 제외 + 마감 제외 + 지역 필터.
function getValidItems() {
  return noticeListGroups().flatMap(({items}) => items.filter(isValidOpen));
}

function selectedCategories(values, legacy) {
  // 이전 버전의 전체 선택과 미분류 전용 링크(빈 배열)를 복원한다.
  if (legacy) values = [...values, UNCLASSIFIED_LABEL];
  return new Set(values.filter(value => CATEGORIES.includes(value)));
}

function iconSvg(keyword, size = 18) {
  const d = KEYWORD_ICONS[keyword] || "M4 4h16v16H4z";
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}

function renderKeywordGrid() {
  const grid = document.getElementById("keywordGrid");
  grid.innerHTML = CATEGORIES.map((kw) => {
    const selected = state.selected.has(kw);
    return `
      <button type="button" class="keyword-card${selected ? " selected" : ""}" data-keyword="${kw}">
        <span class="checkbox">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </span>
        <span>${escapeHtml(label(kw))}</span>
      </button>`;
  }).join("");

  grid.querySelectorAll(".keyword-card").forEach((card) => {
    card.addEventListener("click", () => {
      const kw = card.dataset.keyword;
      if (state.selected.has(kw)) state.selected.delete(kw);
      else state.selected.add(kw);
      writeViewHash();
      card.classList.toggle("selected");
    });
  });
}

function renderCategoryChips() {
  const row = document.getElementById("categoryChipRow");
  const allSelected = CATEGORIES.every((kw) => state.selected.has(kw));
  row.innerHTML = `<button type="button" class="chip${allSelected ? " chip-active" : ""}" data-category="">${escapeHtml(t("all"))}</button>` +
    CATEGORIES.filter(kw => state.data.items.some(item => isValidOpen(item) && primaryCategory(item) === kw)).map((kw) => {
      const active = !allSelected && state.selected.has(kw);
      return `<button type="button" class="chip${active ? " chip-active" : ""}" data-category="${kw}">${escapeHtml(label(kw))}</button>`;
    }).join("");

  row.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const kw = chip.dataset.category;
      const everything = CATEGORIES.every((value) => state.selected.has(value));
      // "전체"를 누르거나, 마지막 하나 남은 분야를 다시 누르면 전체로 돌아간다.
      // 전체 상태에서 분야를 누르면 그 분야만 남긴다.
      if (!kw) state.selected = new Set(CATEGORIES);
      else if (everything) state.selected = new Set([kw]);
      else if (state.selected.has(kw)) state.selected.delete(kw);
      else state.selected.add(kw);
      if (state.selected.size === 0) state.selected = new Set(CATEGORIES);
      writeViewHash();
      renderCategoryChips();
      renderKeywordGrid();
      renderResults();
    });
  });
}

function availableProcesses() {
  return [...new Set((state.data.items || []).map((item) => item.process).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, state.locale === "en" ? "en" : "ko"));
}

function renderProcessChips() {
  const row = document.getElementById("processChipRow");
  if (!row) return;
  const processes = availableProcesses();
  const noneSelected = state.selectedProcesses.size === 0;
  const entries = [{ value: "", text: t("processAll") }, ...processes.map((p) => ({ value: p, text: label(p) })),
    { value: PROCESS_UNKNOWN, text: t("processUnknown") }];
  row.innerHTML = entries.map(({ value, text }) => {
    const active = value === "" ? noneSelected : state.selectedProcesses.has(value);
    return `<button type="button" class="chip chip-process${active ? " chip-active" : ""}" data-process="${escapeHtml(value)}">${escapeHtml(text)}</button>`;
  }).join("");
  row.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const process = chip.dataset.process;
      if (!process) state.selectedProcesses.clear();
      else if (state.selectedProcesses.has(process)) state.selectedProcesses.delete(process);
      else state.selectedProcesses.add(process);
      writeViewHash();
      renderProcessChips();
      renderTypeChips();
      renderResults();
    });
  });
}

function renderTypeChips() {
  const row = document.getElementById("typeChipRow");
  const noneSelected = state.selectedNoticeTypes.size === 0;
  row.innerHTML = TYPE_FILTERS.filter(type => type === "전체" ||
    state.data.items.some(item => isValidOpen(item) && filterType(item) === type)).map((type) => {
    const active = type === "전체" ? noneSelected : state.selectedNoticeTypes.has(type);
    return `<button type="button" class="chip chip-outline${active ? " chip-active" : ""}" data-type="${type}">${escapeHtml(type === "전체" ? t("all") : label(type))}</button>`;
  }).join("");

  const countLabel = document.getElementById("filterCount");
  if (countLabel) {
    countLabel.textContent = noneSelected && state.selectedProcesses.size === 0
      ? "" : t("selectedFilters", state.selectedNoticeTypes.size, state.selectedProcesses.size);
  }

  row.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const type = chip.dataset.type;
      if (type === "전체") {
        state.selectedNoticeTypes.clear();
      } else if (state.selectedNoticeTypes.has(type)) {
        state.selectedNoticeTypes.delete(type);
      } else {
        state.selectedNoticeTypes.add(type);
      }
      writeViewHash();
      renderTypeChips();
      renderResults();
    });
  });
}

function daysUntil(dateStr, referenceDate) {
  if (!dateStr) return Infinity; // 마감일 미상 공고는 정렬 시 맨 뒤로
  const today = referenceDate ? new Date(referenceDate + "T00:00:00") : new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateStr + "T00:00:00");
  return Math.round((due - today) / 86400000);
}

function ddayBadge(dateStr, purpose = "") {
  if (!dateStr) return `<span class="dday-badge dday-gray">${t("deadlineUnknown")}</span>`;
  const d = daysUntil(dateStr);
  if (!Number.isFinite(d)) return `<span class="dday-badge dday-gray">${t("deadlineUnknown")}</span>`;
  if (d < 0) return `<span class="dday-badge dday-gray">${t("closed")}</span>`;
  // 숫자형(D-3)은 그대로 두되, 영어 "D-DAY"만 한국어로 바꾼다.
  const label = purpose + (d === 0 ? "D-Day" : `D-${d}`);
  let cls = "dday-blue";
  if (d === 0) cls = "dday-today";
  else if (d <= 3) cls = "dday-red";
  else if (d <= 7) cls = "dday-orange";
  return `<span class="dday-badge ${cls}">${label}</span>`;
}

// 원문에서 가져온 status는 수집 시점 값이라 마감일이 지나도 "진행중"으로
// 남는다(마감돼도 계속 보여주는 KOTRA/EBNEW/MOFCOM에서 실제로 발생).
// 카드의 D-day 배지는 마감일 기준으로 "마감"을 표시하는데 상세의 상태만
// "진행중"이면 같은 카드 안에서 정보가 충돌하므로, 표시할 때 마감일을
// 우선한다. 데이터 파일 자체는 수정하지 않고 화면 표시만 보정한다.
function displayStatus(item) {
  const terminal = terminalNoticeLabel(item);
  if (terminal) return terminal;
  if (item.expectedAwardDate && !item.dueDate) return uiText("수의계약 예정 공시", "Single-source award notice");
  if (hasClosedStatus(item)) return t("closed");
  if (!item.dueDate || !Number.isFinite(daysUntil(item.dueDate))) return t("deadlineUnknown");
  if (daysUntil(item.dueDate) < 0) return t("closed");
  return state.locale === "en" ? t("preDeadline") : (item.status || t("preDeadline"));
}

// 장비 번호와 품명이 붙은 긴 괄호 앞에는 표시용 공백을 둔다.
function cardTitle(text) {
  return escapeHtml((text || "").replace(/(\S)\((?=[^()\s]{10,}\))/gu, "$1 ("));
}

function noticeDeadlineBadge(item) {
  const terminal = terminalNoticeLabel(item);
  if (terminal) return `<span class="dday-badge dday-gray">${label(terminal)}</span>`;
  if (item.expectedAwardDate && !item.dueDate) return `<span class="dday-badge dday-gray">${uiText("수의계약 예정 공시", "Single-source award notice")}</span>`;
  if (hasClosedStatus(item)) return `<span class="dday-badge dday-gray">${t("closed")}</span>`;
  const purpose = item.noticeType === MATERIAL_REQUEST ? uiText("자료 제출 ", "Materials due ")
    : uiText("입찰 마감 ", "Bids due ");
  return ddayBadge(item.dueDate, purpose);
}

function topTags(item) {
  const tags = [`<span class="country-badge">${countryMarkup(item)}</span>`];
  if (item.sourceType === "China Site") {
    tags.push(`<span class="china-site-badge">${uiText("중국 사이트", "Chinese source")}</span>`);
  }
  tags.push(`<span class="source-badge" title="${escapeHtml(sourceFullName(item))}">${escapeHtml(sourceBadgeLabel(item))}</span>`);
  const noticeType = NOTICE_TYPE_LABELS[item.noticeType];
  if (noticeType) {
    tags.push(`<span class="notice-type-badge ${noticeType.cls}">${escapeHtml(label(noticeType.label))}</span>`);
  }
  // 번역이 불완전한 중국 공고(용어집에 없어 로마자 표기로 폴백된 경우)는
  // 제목만으로 내용을 알 수 없으므로, 원문 확인이 필요하다는 것을 알린다.
  // 원문 제목은 상세의 "원문(중국어)" 블록, 원문 링크는 하단 버튼에 그대로 있다.
  if (item.translationIncomplete) {
    tags.push(`<span class="translation-badge">${t("translationIncomplete")}</span>`);
  }
  // 장비인지 확정하지 못한 공고 — 홈 "지금 확인할 공고"와 Telegram에서는
  // 빠지고, 목록에서는 이 배지를 달아 사용자가 직접 판단할 수 있게 한다.
  if (item.equipmentStatus === "서비스") {
    tags.push(`<span class="source-badge">${uiText("서비스", "Service")}</span>`);
  }
  if (item.equipmentStatus === "검토 필요") {
    const reason = state.locale === "ko" ? item.equipmentReason : "";
    tags.push(`<span class="review-badge" title="${escapeHtml(reason || t("reviewNeeded"))}">${t("reviewNeeded")}</span>`);
  }
  if (isNewItem(item)) {
    tags.push(`<span class="new-badge">${t("new")}</span>`);
  }
  return `<span class="notice-tags">${tags.join("")}</span>`;
}

function detailLinkLabel(item) {
  if (state.locale === "en") return t("sourceLink");
  return SOURCE_LINK_LABELS[item.sourceCode] || t("sourceLink");
}

function detailOriginal(value, original) {
  return original && original !== value ? `<span class="detail-original">${escapeHtml(original)}</span>` : "";
}

function detailRow(label, value, formatValue = displayField, {original, badge = ""} = {}) {
  if (!value) return "";
  const text = formatValue(value);
  return `<div class="notice-detail-row"><dt>${escapeHtml(label)}${badge}</dt><dd>${escapeHtml(text)}${detailOriginal(text, original)}</dd></div>`;
}

function detailRowWithFallback(label, value, fallback) {
  return detailRow(label, value || fallback);
}

// 첨부파일명에 한국어가 하나도 없으면(중국어·일본어·영어 파일명) 그대로
// 보여줘도 사용자가 무엇인지 알 수 없다. 뜻을 지어내지 않고 "첨부파일 N"으로
// 표시하되 확장자는 남겨 형식은 알 수 있게 한다. 원래 파일명은 링크의
// title 속성과 데이터에 그대로 남는다.
const HANGUL_RE = /[가-힣]/;

function attachmentLabel(name, index) {
  const raw = (name || "").trim();
  if (!raw) return `${t("attachments")} ${index + 1}`;
  if (state.locale === "en" ? !hasEastAsianText(raw) : HANGUL_RE.test(raw)) return raw;
  const ext = (raw.match(/\.([A-Za-z0-9]{1,5})$/) || [])[1];
  return ext ? `${t("attachments")} ${index + 1}.${ext.toLowerCase()}` : `${t("attachments")} ${index + 1}`;
}

function renderAttachments(item) {
  if (!item.attachments || item.attachments.length === 0) return "";
  const links = item.attachments.map((a, i) =>
    `<li><a href="${a.url}" target="_blank" rel="noopener" title="${escapeHtml(a.name || "")}">${escapeHtml(attachmentLabel(a.name, i))}</a></li>`
  ).join("");
  return `
    <div class="detail-section">
      <h4>${t("attachments")}</h4>
      <ul class="attachment-list">${links}</ul>
    </div>`;
}

// 상세 화면은 한국어로만 채운다. 예전에는 여기에 "원문(중국어)" 블록을 두고
// 중국어·영어 제목과 발주처를 그대로 펼쳐 보여줬는데, 한국어 사용자에게는
// 읽을 수 없는 글자가 화면 절반을 차지하는 셈이었다.
//
// 원문 데이터는 지우지 않는다 — announcements.json의 originalTitle /
// originalOrg / originalSummary에 그대로 남아 있고, 원문이 필요한 사용자는
// 상세 하단의 "원문 공고 보기" 버튼으로 원 사이트에서 확인한다.
function originalTextBlock(item) {
  if (state.locale !== "en") return "";
  const fields = [
    ["Title", item.originalTitle || item.title], ["Buyer", item.originalOrg || item.org],
    ["Summary", item.originalDescription || item.originalSummary || item.description],
    ["Equipment", item.equipmentName], ["Region", item.region], ["Quantity", item.quantity],
    ["Budget", item.budget], ["Delivery", item.deliveryCondition], ["Event dates", item.eventPeriod],
    ["Contract method", item.contractMethod], ["Payment terms", item.paymentCondition],
    ["Eligibility", item.eligibility],
  ];
  const rows = fields.filter(([, value]) => hasEastAsianText(value))
    .map(([name, value]) => `<div><dt>${name}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  return rows ? `<details class="detail-section"><summary>Original-language details</summary><dl class="notice-detail-list">${rows}</dl></details>` : "";
}

function renderNoticeHistory(item) {
  if (!item.noticeHistory?.length) return "";
  const rows = item.noticeHistory.map((version) => {
    let url;
    try { url = new URL(version.url); } catch { return ""; }
    if (!["https:", "http:"].includes(url.protocol)) return "";
    const labelText = [sourceBadgeLabel(version), version.postedDate, displayTitle(version)].join(" · ");
    const deadline = version.dueDate ? ` · ${t("deadline")} ${version.dueDate}` : "";
    return `<li><a href="${escapeHtml(url.href.replace(/"/g, "%22"))}" target="_blank" rel="noopener">${escapeHtml(labelText + deadline)}</a>${renderEnglishTitleStatus(version)}${renderOriginalTitle(version)}</li>`;
  }).join("");
  return rows ? `<details class="detail-section notice-history"><summary>${uiText("이전 공고 및 다른 출처", "Earlier notices and other sources")}</summary><ul class="attachment-list">${rows}</ul></details>` : "";
}

function findDisplayNotice(noticeId) {
  return state.data.items.find((item) => item.id === noticeId ||
    item.noticeHistory?.some((version) => version.id === noticeId));
}

function noticeBuyer(item) {
  if (state.locale === "en") return item.englishOrg || [item.originalOrg, item.org].find(isEnglishText)
    || item.originalOrg || item.org;
  return displayOrg(item);
}

function renderNoticeFacts(item) {
  const info = item.participation || {};
  const quantities = (info.items || []).map(entry => formatQuantity(entry.quantity)).filter(Boolean);
  const quantity = quantities.length ? quantities.join(" / ") : formatQuantity(item.quantity);
  const deadline = koreanBidTime(item, info.bidDeadline || item.dueDate);
  return [
    [uiText("구매자", "Buyer"), noticeBuyer(item)],
    [uiText("수량", "Quantity"), quantity],
    [uiText("서류비", "Document fee"), documentPrice(info)],
    [uiText("참가비", "Participation fee"), info.participationFee ?? item.participationFee],
    [noticeDeadlineLabel(item), deadline],
  ].filter(([, value]) => value != null && value !== "")
    .map(([name, value]) => '<span>' + escapeHtml(name) + ' ' + escapeHtml(String(value)) + '</span>')
    .join('<span aria-hidden="true"> · </span>');
}

function renderSourceLink(item, url) {
  const credit = item.sourceCode === "BOAMP"
      ? `<p>DILA ? BOAMP ? Licence Ouverte 2.0 ? ${escapeHtml(item.postedDate)}</p>` : "";
  return `<a class="notice-detail-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
    ${detailLinkLabel(item)}
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>
  </a>${credit}`;
}

function renderCard(item, kw) {
  const field = (ko, en) => state.locale === "en" ? en : ko;
  const { title, lot } = compactNoticeTitle(item);
  const equipment = equipmentHeadline(item);
  const buyer = item.sourceCode === "KKJ" || (state.locale === "ko" && ["JETRO", "TED"].includes(item.sourceCode))
    ? item.originalOrg : "";
  const signup = `membership/?mode=signup#n=${encodeURIComponent(item.id || "")}`;
  const delayed = state.data.delayedSources?.some(({ source, count }) => source === item.sourceCode && count > 0);
  const facts = renderNoticeFacts(item);
  const copyLink = item.id ? `<div class="notice-share">
    <button type="button" class="ghost-btn" data-copy-notice>${uiText("링크 복사", "Copy link")}</button>
    <span role="status"></span>
    <input type="url" readonly hidden aria-label="${uiText("공고 링크", "Notice link")}">
  </div>` : "";
  const businessRows = [
    detailRow(field("공고번호", "Notice ID"), item.projectNo || item.g2bBidNo),
    item.participation?.items?.length ? "" : detailRow(field("수량", "Quantity"), item.quantity),
    detailRow(field("예산", "Budget"), item.budget),
    detailRow(field("계약방식", "Contract method"), item.contractMethod),
    detailRow(field("지급조건", "Payment terms"), item.paymentCondition),
    detailRow(field("자격조건", "Eligibility"), item.eligibility),
  ].join("");

  return `
    <details class="notice-card" data-notice-id="${escapeHtml(item.id || "")}"${newNoticeAttribute(item)}${state.openNoticeIds.has(item.id) ? " open" : ""}>
      <summary class="notice-summary">
        <span class="notice-icon">${iconSvg(kw, 18)}</span>
        <span class="notice-body">
          <span class="notice-title">${cardTitle(equipment || title)}</span>
          ${equipment && title !== equipment ? `<span class="notice-project">${escapeHtml(title)}</span>` : ""}
          ${renderEnglishTitleStatus(item)}
          ${renderOriginalTitle(item)}
          ${topTags(item)}
          <span class="notice-meta">
            ${noticeLotLabel(lot)}
            <span class="meta-due">${escapeHtml(label(terminalNoticeLabel(item)) || (item.expectedAwardDate && !item.dueDate ? uiText("계약 체결 예정 ", "Expected award ") + item.expectedAwardDate : "") || `${noticeDeadlineLabel(item)} ${item.dueDate || t("noDeadline")}`)}</span>
          </span>
          ${facts ? '<span class="notice-facts">' + facts + '</span>' : ""}
        </span>
        <span class="notice-deadlines">${purchaseBadge(item)}${noticeDeadlineBadge(item)}</span>
        <span class="chevron">›</span>
      </summary>
      ${noticeAccess !== "member" ? `<div class="notice-detail">
        ${copyLink}
        ${state.data.publicSourceLinks && item.originalUrl
          ? renderSourceLink(item, item.originalUrl)
          : `<p>${uiText("무료 회원가입 후 품목별 수량, 문서 가격, 투찰 조건과 원문을 확인할 수 있습니다.", "Sign up free for quantities, document prices, bid requirements and the original notice.")}</p>
        <a class="primary-btn" data-signup-cta href="${escapeHtml(signup)}">${uiText("무료 회원가입하고 원문·참여 정보 보기", "Sign up free for the original notice and bid requirements")}</a>`}
      </div>` : `<div class="notice-detail">
        ${copyLink}
        ${renderParticipation(item)}
        <div class="detail-section">
          <h4>${t("basic")}</h4>
          <dl class="notice-detail-list">
            ${detailRow(field("산업", "Industry"), label(item.industry))}
            ${detailRow(field("공정", "Process"), label(item.process))}
            ${equipment ? detailRow(field("장비명", "Equipment"), equipment, String)
              : detailRow(field("장비명", "Equipment"), item.equipmentName)}
            <div class="notice-detail-row"><dt>${field("국가", "Country")}</dt><dd>${countryMarkup(item)}</dd></div>
            ${detailRow(field("지역", "Region"), item.region)}
            ${detailRow(field("출처", "Source"), item.source)}
            ${delayed ? detailRow(field("갱신 상태", "Update status"), field("갱신 지연", "Update delayed")) : ""}
            ${detailRow(field("발주기관", "Buyer"), displayOrg(item), String, {original: buyer})}
            ${detailRow(field("분야", "Category"), label(kw))}
            ${detailRow(field("정보 유형", "Notice type"), label(item.noticeType))}
            ${detailRow(field("원문 제목", "Original title"), item.originalJapaneseTitle || item.originalTitle || item.title, value => value)}
          </dl>
        </div>
        ${originalTextBlock(item)}
        ${renderNoticeHistory(item)}
        <div class="detail-section">
          <h4>${t("schedule")}</h4>
          <dl class="notice-detail-list">
            ${detailRow(field("등록일", "Published"), item.postedDate)}
            ${item.participation ? "" : detailRow(item.noticeType === MATERIAL_REQUEST ? noticeDeadlineLabel(item) : field("마감일", "Deadline"), item.dueDate)}
            ${detailRow(field("계약 체결 예정일", "Expected contract award date"), item.expectedAwardDate)}
            ${detailRow(field("이행기한 / 납기", "Delivery"), item.deliveryCondition)}
            ${detailRow(field("행사 기간", "Event dates"), item.eventPeriod)}
            ${detailRow(field("상태", "Status"), label(displayStatus(item)))}
          </dl>
        </div>
        ${businessRows ? `<div class="detail-section"><h4>${t("noticeInfo")}</h4><dl class="notice-detail-list">${businessRows}</dl></div>` : ""}
        ${item.participation?.items?.length && ["MOFCOM", "EBNEW"].includes(item.sourceCode) ? "" : `<div class="detail-section">
          <h4>${t("summary")}</h4>
          <p class="notice-detail-desc">${escapeHtml(displayDescription(item))}</p>
        </div>`}
        ${renderAttachments(item)}
        <button type="button" class="ghost-btn notice-feedback" data-feedback-open data-feedback-id="${escapeHtml(item.id)}" data-feedback-title="${escapeHtml(displayTitle(item))}">${uiText("정보 오류 신고", "Report incorrect information")}</button>
        ${renderSourceLink(item, item.originalUrl || item.url || "#")}
      </div>`}
    </details>`;
}

// 수집기가 분야를 하나도 확정하지 못한 공고(classificationStatus:
// "미분류/검토 필요"). 분류 로직 자체는 건드리지 않고, 화면에서만 별도
// 그룹으로 노출한다.
const DIRECT_AWARD_LABEL = "수의계약 예정 공시";
const EXPIRED_LABEL = "마감 공고";
const UNKNOWN_DEADLINE_LABEL = "마감일 미확인";
const OPEN_LABEL = "진행 중 공고 · 마감 가까운 순";
function primaryCategory(item) {
  const title = [item.title, item.originalTitle].filter(Boolean).join(" ");
  if (/AMOLED|(?:TFT[- ]?)?LCD|OLED|액정|液晶|(?:디스플레이|显示|顯示).{0,40}(?:생산라인|生产线|生產線|공장)|제\s*\d+\.\d+\s*세대|第\s*\d+\.\d+\s*代/i.test(title)) {
    return "디스플레이 장비";
  }
  if (/\b(?:TGV|through glass via)\b|玻璃通孔/i.test(title)) return "TGV 장비";
  if (/디스플레이|显示|顯示|\bdisplay\b/i.test(title)) return "디스플레이 장비";
  if (/반도체|웨이퍼|半导体|半導體|芯片|晶片|\b(?:semiconductor|wafer)\b/i.test(title)) return "반도체 장비";
  return ["TGV 장비", "디스플레이 장비", "반도체 장비"].find(kw => item.keywords?.includes(kw)) || UNCLASSIFIED_LABEL;
}

function noticeGroupLabel(kw) {
  if (kw === UNCLASSIFIED_LABEL) return uiText(kw, "Other / unclassified");
  if (kw === DIRECT_AWARD_LABEL) return uiText(kw, "Single-source award notices");
  if (kw === EXPIRED_LABEL) return uiText(kw, "Closed notices");
  if (kw === UNKNOWN_DEADLINE_LABEL) return uiText(kw, "Deadline unverified");
  if (kw === OPEN_LABEL) return uiText(kw, "Open notices · closing soonest first");
  return label(kw);
}

function matchesProcess(item) {
  if (state.selectedProcesses.size === 0) return true;
  if (!item.process) return state.selectedProcesses.has(PROCESS_UNKNOWN);
  return state.selectedProcesses.has(item.process);
}

let savedInterests = {};

function matchesInterests(item) {
  if (noticeAccess !== "member") return true;
  if (savedInterests.country && item.countryCode !== savedInterests.country) return false;
  if (!savedInterests.equipment) return true;
  const names = (item.participation?.items || []).flatMap(row => [row.name, row.originalName, row.englishName]);
  names.push(item.equipmentName, ...noticeTitles(item));
  if (Object.hasOwn(EN_NOTICE_TITLES, item.title)) names.push(EN_NOTICE_TITLES[item.title]);
  return names.some(name => typeof name === "string" && name.toLocaleLowerCase().includes(savedInterests.equipment));
}

function saveInterests(value, status) {
  if (noticeAccess !== "member" || !activeNoticeMember) return false;
  try {
    localStorage.setItem("g2b-interests:" + activeNoticeMember, JSON.stringify(value));
  } catch {
    status.textContent = uiText("이 기기에 저장할 수 없습니다.", "Could not save on this device.");
    return false;
  }
  savedInterests = value;
  status.textContent = uiText("저장했습니다.", "Saved.");
  return true;
}

function renderEmptyFilters(empty) {
  const row = document.getElementById("emptyFilters");
  const chips = row.querySelector(".filter-chips");
  chips.replaceChildren();
  row.hidden = true;
  if (!empty) return;

  const filters = [];
  const addFilter = (name, value, clear, flag) => filters.push({ name, value, clear, flag });
  if (state.selected.size !== CATEGORIES.length) {
    addFilter(uiText("분야", "Category"), [...state.selected].map(label).join(", ") ||
      uiText("선택 없음", "None selected"), () => {
      state.selected = new Set(CATEGORIES);
    });
  }
  for (const process of state.selectedProcesses) {
    addFilter(uiText("공정", "Process"), process === PROCESS_UNKNOWN ? t("processUnknown") : label(process),
      () => { state.selectedProcesses.delete(process); });
  }
  for (const type of state.selectedNoticeTypes) {
    addFilter(uiText("유형", "Type"), label(type), () => { state.selectedNoticeTypes.delete(type); });
  }
  if (state.region !== "all") {
    addFilter(uiText("지역", "Region"), state.region === "domestic" ? label("국내") : uiText("해외", "International"), () => {
      state.region = "all";
      document.querySelectorAll(".region-chip").forEach(chip => {
        chip.classList.toggle("chip-active", chip.dataset.region === state.region);
      });
    });
  }
  if (state.showOnlyNew) {
    addFilter(uiText("신규 공고만", "New notices only"), "", () => { state.showOnlyNew = false; });
  }
  if (state.dueSoonOnly) {
    addFilter(uiText("마감 임박만", "Due soon only"), "", () => { state.dueSoonOnly = false; });
  }
  if (noticeAccess === "member") appendInterestFilters(addFilter);

  row.hidden = filters.length === 0;
  for (const { name, value, clear, flag } of filters) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip chip-active";
    button.textContent = [name, value, uiText("해제", "Remove")].filter(Boolean).join(" · ");
    if (flag) {
      const img = document.createElement("img");
      img.className = "country-flag";
      img.alt = "";
      img.src = `assets/flags/${flag}.svg`;
      button.prepend(img);
    }
    button.addEventListener("click", () => {
      if (clear() === false) return;
      writeViewHash();
      showTab("tenders", false);
      const next = chips.querySelector("button") || document.querySelector("#resultGroups .result-group summary")
        || document.getElementById("emptyState");
      next.focus();
    });
    chips.append(button);
  }
}

function appendInterestFilters(addFilter) {
  const country = state.data.items.find(item => item.countryCode === savedInterests.country)?.country;
  const clearInterest = key => saveInterests({...savedInterests, [key]: ""}, document.getElementById("emptyInterestStatus"));
  if (savedInterests.equipment) {
    addFilter(uiText("관심 장비", "Equipment interest"), savedInterests.equipment, () => clearInterest("equipment"));
  }
  if (savedInterests.country) {
    const {code, text} = countryInfo({country, countryCode: savedInterests.country});
    addFilter(uiText("관심 국가", "Country interest"), text, () => clearInterest("country"), code);
  }
}

function renderInterests() {
  const form = document.getElementById("interestForm");
  form.hidden = noticeAccess !== "member";
  if (form.hidden) return;
  const countries = new Map(state.data.items.filter(item => item.countryCode && item.country)
    .map(({countryCode, country}) => [countryCode, countryInfo({country, countryCode}).text]));
  if (savedInterests.country && !countries.has(savedInterests.country)) {
    countries.set(savedInterests.country, countryInfo({countryCode: savedInterests.country}).text);
  }
  const options = [...countries].sort((a, b) => a[1].localeCompare(b[1], state.locale));
  document.getElementById("interestCountry").replaceChildren(
    new Option(t("all"), ""), ...options.map(([code, name]) => new Option(name, code)));
  document.getElementById("interestCountry").value = savedInterests.country || "";
  document.getElementById("interestEquipment").value = savedInterests.equipment || "";
}

function getSavedInterests(memberId) {
  if (!memberId) return {};
  try {
    const value = JSON.parse(localStorage.getItem("g2b-interests:" + memberId) || "{}");
    return typeof value?.equipment === "string" && typeof value.country === "string" ? value : {};
  } catch { return {}; }
}

// 분야 외 공통 필터(정보유형/신규/마감임박/지역). 분야 그룹과 미분류 그룹이
// 같은 기준으로 걸러지도록 한 곳에 모아둔다.
function passesCommonFilters(item) {
  if (!matchesInterests(item)) return false;
  if (state.selectedNoticeTypes.size > 0 && !state.selectedNoticeTypes.has(filterType(item))) return false;
  if (!matchesProcess(item)) return false;
  if (state.showOnlyNew && !isNewItem(item)) return false;
  if (state.dueSoonOnly) {
    if (!isValidOpen(item)) return false;
    const d = item.dueDate ? daysUntil(item.dueDate) : null;
    if (d === null || d < 0 || d > 7) return false;
  }
  return matchesRegion(item);
}

function computeNewCount() {
  // 분야가 겹쳐도 공고 ID 기준으로 한 번만 센다. 기존 정보유형/지역 필터 유지.
  return uniqueItems(state.data.items.filter((item) =>
    state.selected.has(primaryCategory(item)) &&
    (state.selectedNoticeTypes.size === 0 || state.selectedNoticeTypes.has(filterType(item))) &&
    matchesProcess(item) &&
    matchesRegion(item) &&
    isNewItem(item)
  )).length;
}

function updateNewAnnounceBar(count) {
  const bar = document.getElementById("newAnnounceBar");
  if (!bar) return;
  bar.hidden = false;
  if (count === 0) {
    bar.disabled = true;
    bar.classList.remove("active");
    bar.textContent = state.locale === "en" ? "No new notices found in the last 48 hours" : "최근 48시간 안에 새로 잡힌 공고가 없습니다";
    return;
  }
  bar.disabled = false;
  bar.classList.toggle("active", state.showOnlyNew);
  bar.textContent = state.locale === "en"
    ? (state.showOnlyNew ? `Showing ${count} new notice(s) · Show all` : `Show ${count} new notice(s)`)
    : (state.showOnlyNew ? `새 공고 ${count}건만 보는 중 · 전체로 돌아가기` : `새 공고 ${count}건만 보기`);
}

function noticeListGroups() {
  const grouped = new Map();
  for (const item of uniqueItems(state.data.items).filter(passesCommonFilters)) {
    const category = primaryCategory(item);
    if (!state.selected.has(category)) continue;
    const terminal = terminalNoticeLabel(item);
    const directAward = item.expectedAwardDate && !item.dueDate ? DIRECT_AWARD_LABEL : "";
    const kw = terminal || directAward || (isValidOpen(item) ? OPEN_LABEL :
      (hasClosedStatus(item) || (item.dueDate && Number.isFinite(daysUntil(item.dueDate))) ? EXPIRED_LABEL : UNKNOWN_DEADLINE_LABEL));
    if (!grouped.has(kw)) grouped.set(kw, []);
    grouped.get(kw).push(item);
  }
  return [OPEN_LABEL, UNKNOWN_DEADLINE_LABEL, DIRECT_AWARD_LABEL, EXPIRED_LABEL, "낙찰·수주결과", "취소·철회"]
    .filter(kw => grouped.has(kw))
    .map(kw => ({ kw, items: grouped.get(kw).sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate)) }));
}

function matchesNoticeSearch(item) {
  const query = state.noticeSearch.trim().toLowerCase();
  if (!query) return true;
  const names = (item.participation?.items || []).flatMap((part) => [part.name, part.englishName]);
  return [item.title, item.englishTitle, item.originalTitle, item.org, item.country, item.process, ...names]
    .some((text) => typeof text === "string" && text.toLowerCase().includes(query));
}

function renderResults() {
  updateNewAnnounceBar(computeNewCount());
  const search = document.getElementById("noticeSearch");
  if (search && search.value !== state.noticeSearch) search.value = state.noticeSearch;
  if (search) {
    search.placeholder = uiText("장비명·공고 제목·기관 검색", "Search equipment, title or agency");
    search.setAttribute("aria-label", uiText("공고 검색", "Search notices"));
  }
  const groups = noticeListGroups()
    .map(({ kw, items }) => ({ kw, items: items.filter(matchesNoticeSearch) }))
    .filter(({ items }) => items.length > 0);
  const openCount = groups.reduce((count, {items}) => count + items.filter(isValidOpen).length, 0);
  const totalCount = groups.reduce((sum, group) => sum + group.items.length, 0);
  document.getElementById("totalCount").textContent = t("total", totalCount) + " · " +
    uiText("열린 공고 ", "Open ") + t("count", openCount);

  const container = document.getElementById("resultGroups");
  const empty = document.getElementById("emptyState");
  stopObservingNewNotices(container);

  empty.hidden = groups.length > 0;
  renderEmptyFilters(!empty.hidden);
  const listedIds = new Set(groups.flatMap(({ items }) => items.map(item => item.id)));
  const pinned = uniqueItems(state.data.items).filter(item => state.openNoticeIds.has(item.id) && !listedIds.has(item.id));

  container.innerHTML = groups.map(({ kw, items }) => `
    <section class="result-group">
      <div class="group-header">
        <div class="group-title">${iconSvg(kw, 16)} ${escapeHtml(noticeGroupLabel(kw))}</div>
        <span class="group-count">${t("count", items.length)}</span>
      </div>
      <div class="card-list">
        ${items.map((item) => renderCard(item, primaryCategory(item))).join("")}
      </div>
    </section>
  `).join("") + (pinned.length ? `
    <section class="linked-notices" aria-labelledby="linkedNoticesTitle">
      <h3 id="linkedNoticesTitle">${uiText("링크로 연 공고", "Notices opened by link")}</h3>
      <div class="card-list">
        ${pinned.map(item => renderCard(item, primaryCategory(item))).join("")}
      </div>
    </section>
  ` : "");
  observeNewNotices(container);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatUpdatedAt(iso) {
  if (!iso) return state.locale === "en" ? "No collection history" : "수집 기록 없음";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return state.locale === "en" ? "No collection history" : "수집 기록 없음";
  // 보는 사람 컴퓨터 시간대와 상관없이 한국 시간으로 보여 준다.
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d).map(({ type, value }) => [type, value]));
  const stamp = `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
  return state.locale === "en" ? `Last collected ${stamp} KST` : `마지막 수집 기록 ${stamp} (한국 시간)`;
}

// ============================================================
// 대시보드(홈/통계/일정) — 전부 위의 기존 데이터/필터 헬퍼만 읽어서
// 집계·렌더링하는 추가 레이어다. 기존 검색/필터/카드/Telegram 로직은
// 여기서 호출만 하지, 내부를 바꾸지 않는다.
// ============================================================

function computeHomeStats() {
  const valid = getValidItems();
  const domestic = valid.filter((item) => item.country === "국내").length;
  const overseas = valid.length - domestic;

  const now = Date.now();
  const weekAgoMs = now - 7 * 24 * 60 * 60 * 1000;
  const newThisWeek = valid.filter((item) => {
    if (!item.firstSeenAt) return false;
    const t = new Date(item.firstSeenAt).getTime();
    return !Number.isNaN(t) && t >= weekAgoMs;
  }).length;

  const newItems = valid.filter(isNewItem);
  const dayAgoMs = now - 24 * 60 * 60 * 1000;
  const newToday = newItems.filter((item) => new Date(item.firstSeenAt).getTime() >= dayAgoMs).length;

  const dueSoon = valid.filter((item) => item.dueDate && daysUntil(item.dueDate) >= 0 && daysUntil(item.dueDate) <= 7);

  const byCategory = {};
  CATEGORIES.forEach((kw) => { byCategory[kw] = 0; });
  valid.forEach((item) => { byCategory[primaryCategory(item)] += 1; });

  const unknownDeadline = noticeListGroups().find(({kw}) => kw === UNKNOWN_DEADLINE_LABEL)?.items.length || 0;
  return { valid, domestic, overseas, newThisWeek, newCount: newItems.length, newToday, dueSoon, byCategory, unknownDeadline };
}

// 최근 N일 동안 firstSeenAt(최초발견) 기준 일자별 신규 공고 수 — Telegram
// 발송 기준과 동일한 firstSeenAt을 그대로 재사용한다.
function computeNewTrend(days) {
  const buckets = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    buckets.push({ time: d.getTime(), count: 0, label: `${d.getMonth() + 1}/${d.getDate()}` });
  }
  const items = uniqueItems(state.data.items).filter(matchesRegion);
  items.forEach((item) => {
    if (!item.firstSeenAt) return;
    const d = new Date(item.firstSeenAt);
    d.setHours(0, 0, 0, 0);
    const bucket = buckets.find((b) => b.time === d.getTime());
    if (bucket) bucket.count += 1;
  });
  return buckets;
}

// 라이브러리 없이 순수 인라인 SVG로 그리는 작은 막대 차트.
function renderBarChart(buckets, opts = {}) {
  const width = opts.width || 320;
  const height = opts.height || 88;
  const gap = 5;
  const barWidth = (width - gap * (buckets.length - 1)) / buckets.length;
  const max = Math.max(1, ...buckets.map((b) => b.count));
  const bottomPad = 18;
  const bars = buckets.map((b, i) => {
    const barHeight = Math.round((b.count / max) * (height - bottomPad - 14));
    const x = i * (barWidth + gap);
    const y = height - bottomPad - barHeight;
    const showEveryLabel = buckets.length <= 10;
    return `
      ${b.count > 0 ? `<rect x="${x.toFixed(1)}" y="${y}" width="${barWidth.toFixed(1)}" height="${Math.max(barHeight, 1)}" rx="3" fill="${i === buckets.length - 1 ? "var(--trend-today)" : "var(--si-bright)"}"></rect>` : ""}
      <text x="${(x + barWidth / 2).toFixed(1)}" y="${b.count ? y - 4 : height - bottomPad - 1}" font-size="13" font-weight="600" fill="var(--ink)" text-anchor="middle">${b.count}</text>
      ${showEveryLabel ? `<text x="${(x + barWidth / 2).toFixed(1)}" y="${height - 5}" font-size="13" fill="var(--muted)" text-anchor="middle">${escapeHtml(b.label)}</text>` : ""}
    `;
  }).join("");
  const summary = buckets.map(({ label, count }) => `${label} ${t("count", count)}`).join(", ");
  return `<svg style="min-width:${width}px" viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="${escapeHtml(summary)}">${bars}</svg>`;
}

// 국내/해외처럼 2개 값 비교는 도넛보다 가로 비율 바가 더 즉각적으로 읽힌다.
function renderRegionBar(domestic, overseas) {
  const total = domestic + overseas;
  const domPct = total > 0 ? Math.round((domestic / total) * 100) : 0;
  const overPct = 100 - domPct;
  return `
    <div class="region-bar">
      <div class="region-bar-fill" style="width:${total > 0 ? domPct : 50}%"></div>
    </div>
    <div class="region-bar-legend">
      <span><span class="legend-dot" style="background:var(--ink)"></span>${uiText("국내", "Korea")} <b>${t("count", domestic)}</b> (${domPct}%)</span>
      <span><span class="legend-dot" style="background:var(--si-bright)"></span>${uiText("해외", "International")} <b>${t("count", overseas)}</b> (${overPct}%)</span>
    </div>`;
}

function computeSpotlightItems(validItems, limit = 5) {
  // "검토 필요"(장비인지 확정하지 못한 공고)는 홈 상단에 올리지 않는다.
  // 공고 탭에서는 배지를 달아 그대로 볼 수 있다.
  const scored = validItems
    .filter((item) => item.equipmentStatus !== "검토 필요")
    .map((item) => {
    let priority = 3; // 일반 공고
    const d = item.dueDate ? daysUntil(item.dueDate) : null;
    if (isNewItem(item)) priority = 0;
    else if (d !== null && d >= 0 && d <= 3) priority = 1;
    else if (d !== null && d >= 0 && d <= 7) priority = 2;
    return { item, priority, d: d === null ? Infinity : d };
  });
  scored.sort((a, b) => a.priority - b.priority || a.d - b.d);
  return scored.slice(0, limit).map((s) => s.item);
}

function renderSpotlightCard(item) {
  const kw = (item.keywords && item.keywords[0]) || "";
  const { title, lot } = compactNoticeTitle(item);
  const equipment = equipmentHeadline(item);
  const comparable = text => text.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
  const titleWithoutQuantity = title.replace(/(?:\s*[,，:]\s*|\s+)\d[\d,]*\s*(?:식|대|개|세트|장|sets?|units?|pieces?)\s*$/i, "");
  const projectLine = equipment && (comparable(equipment) === comparable(title) ||
    comparable(equipment) === comparable(titleWithoutQuantity)) ? displayOrg(item) : equipment && title;
  // 예전에는 이 카드가 외부 원문 사이트로 바로 이동했다. 사용자가 우리
  // 레이더의 상세 정보를 보지 못하고 나가버려서, 공고 탭의 같은 상세보기로
  // 들어가도록 바꿨다(원문 이동은 상세 하단의 "원문 보기" 버튼에서 한다).
  return `
    <button type="button" class="spotlight-card" data-notice-id="${escapeHtml(item.id || "")}"${newNoticeAttribute(item)}>
      <span class="spotlight-badges">
        ${isNewItem(item) ? `<span class="new-badge">${t("new")}</span>` : ""}
        ${item.noticeType === MATERIAL_REQUEST ? `<span class="notice-type-badge notice-type-prespec">${label(MATERIAL_REQUEST)}</span>` : ""}
        ${purchaseBadge(item)}${noticeDeadlineBadge(item)}
      </span>
      <span class="spotlight-title">${cardTitle(equipment || title)}</span>
      ${projectLine ? `<span class="notice-project">${escapeHtml(projectLine)}</span>` : ""}
      ${renderEnglishTitleStatus(item)}
      ${renderOriginalTitle(item)}
      <span class="spotlight-meta">${countryMarkup(item)} · ${escapeHtml(label(kw) || uiText("분야 미상", "Unknown category"))} ${noticeLotLabel(lot)}</span>
    </button>`;
}

function readViewHash(hash) {
  const [path, query] = hash.split("?", 2);
  const notice = path.match(/^#\/notice\/([^/]+)$/) || path.match(/^#n=([^&]+)$/);
  let id = "";
  try { id = notice ? decodeURIComponent(notice[1]) : ""; } catch {}
  const name = path === "#funding" ? "funding" : path.startsWith("#/") ? path.slice(2) : "";
  const tab = id ? "tenders" : TABS.includes(name) ? name : "home";
  return { tab, id, filters: new URLSearchParams(query) };
}

function currentNoticeId() {
  return state.tab === "tenders" ? [...state.openNoticeIds].at(-1) || "" : "";
}

function viewHash(id = currentNoticeId(), openIds = state.openNoticeIds) {
  const filters = new URLSearchParams();
  if (id) {
    for (const openId of openIds) {
      if (openId !== id) filters.append("open", openId);
    }
  }
  filters.set("categoriesV2", "1");
  filters.set("categories", JSON.stringify([...state.selected]));
  for (const process of state.selectedProcesses) filters.append("process", process);
  for (const type of state.selectedNoticeTypes) filters.append("type", type);
  if (state.region !== "all") filters.set("region", state.region);
  if (state.showOnlyNew) filters.set("new", "1");
  if (state.dueSoonOnly) filters.set("due", "1");
  if (state.fundingRegion !== "all") filters.set("fundingRegion", state.fundingRegion);
  if (state.fundingSearch) filters.set("fundingSearch", state.fundingSearch);
  if (state.noticeSearch) filters.set("q", state.noticeSearch);
  if (statsDays !== 7) filters.set("statsDays", statsDays);
  if (state.calendarMonth) filters.set("month", dateKey(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth(), 1));
  if (state.calendarSelectedDate) filters.set("date", state.calendarSelectedDate);
  return (id ? "#/notice/" + encodeURIComponent(id) : "#/" + state.tab) + "?" + filters;
}

function rememberReturnNotice() {
  try {
    const id = currentNoticeId();
    if (id) sessionStorage.setItem("g2b-return-notice", id);
    else sessionStorage.removeItem("g2b-return-notice");
  } catch {}
}

function writeViewHash(push = false) {
  const hash = viewHash();
  if (hash !== location.hash) {
    const url = new URL(location.href);
    url.hash = hash;
    if (push) history.pushState(history.state, "", url);
    else history.replaceState(history.state, "", url);
  }
  rememberReturnNotice();
}

function restoreView() {
  const { tab, id, filters } = readViewHash(location.hash);
  state.openNoticeIds = id ? new Set([...filters.getAll("open").filter(value => value && value !== id), id]) : new Set();
  state.selected = new Set(CATEGORIES);
  try {
    const categories = JSON.parse(filters.get("categories"));
    if (Array.isArray(categories)) state.selected = selectedCategories(categories, !filters.has("categoriesV2"));
  } catch {}
  state.selectedProcesses = new Set(filters.getAll("process").filter(Boolean));
  state.selectedNoticeTypes = new Set(filters.getAll("type").filter(value => value !== "전체" && TYPE_FILTERS.includes(value)));
  const region = filters.get("region");
  state.region = ["domestic", "overseas"].includes(region) ? region : "all";
  state.showOnlyNew = filters.get("new") === "1";
  state.dueSoonOnly = filters.get("due") === "1";
  const fundingRegion = filters.get("fundingRegion");
  state.fundingRegion = ["korea", "international"].includes(fundingRegion) ? fundingRegion : "all";
  state.fundingSearch = filters.get("fundingSearch") || "";
  state.noticeSearch = (filters.get("q") || "").slice(0, 100);
  statsDays = filters.get("statsDays") === "30" ? 30 : 7;
  const month = filters.get("month");
  state.calendarMonth = /^\d{4}-(0[1-9]|1[0-2])-01$/.test(month || "") ? new Date(month + "T00:00:00") : null;
  const date = filters.get("date");
  state.calendarSelectedDate = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? date : null;
  showTab(tab, false);
  if (id && location.hash.startsWith("#n=")) writeViewHash();
  else rememberReturnNotice();
  if (id) highlightOpenNotice();
}

function highlightOpenNotice() {
  const id = currentNoticeId();
  if (!id) return;
  const card = [...document.querySelectorAll(".notice-card[open]")].find(item => item.dataset.noticeId === id);
  if (!card) return;
  card.querySelector("summary").scrollIntoView({ block: "center" });
  card.classList.add("notice-card-focus");
  setTimeout(() => card.classList.remove("notice-card-focus"), 2000);
}

function openNoticeDetail(noticeId) {
  if (!noticeId) return;
  state.openNoticeIds.delete(noticeId);
  state.openNoticeIds.add(noticeId);
  showTab("tenders");
  highlightOpenNotice();
}

async function copyNoticeLink(button) {
  const id = button.closest(".notice-card").dataset.noticeId;
  const url = new URL(location.href);
  url.hash = viewHash(id, []);
  const share = button.closest(".notice-share");
  const status = share.querySelector("[role='status']");
  const field = share.querySelector("input");
  try {
    await navigator.clipboard.writeText(url.href);
    field.hidden = true;
    status.textContent = uiText("링크를 복사했습니다.", "Link copied.");
  } catch {
    field.value = url.href;
    field.hidden = false;
    field.focus();
    field.select();
    status.textContent = uiText("주소를 선택했습니다. 직접 복사해 주세요.", "Copy the selected link.");
  }
}

// 웨이퍼 맵 — 열린 공고 한 건을 칩 하나로 그린다.
//
// 팹에서 웨이퍼 한 장의 상태를 한눈에 보는 방식 그대로다. 마감이 가까운
// 공고일수록 가운데에 놓고 색을 달리해, 숫자를 읽지 않아도 "급한 것이
// 얼마나 되는지"가 보인다. 칩을 누르면 아래 칸에 그 공고가 뜬다.
function waferUrgency(item) {
  const d = item.dueDate ? daysUntil(item.dueDate) : Infinity;
  if (d <= 3) return { cls: "u-hot", rank: 0, d };
  if (d <= 7) return { cls: "u-soon", rank: 1, d };
  return { cls: "u-open", rank: 2, d };
}

function waferCells(n, size) {
  // n×n 격자 중 원 안에 온전히 들어오는 칸만 쓴다. 아래쪽에는 노치 자리를 비운다.
  const cell = size / n;
  const c = size / 2;
  const r = size / 2 - 3;
  const cells = [];
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const x = col * cell;
      const y = row * cell;
      const corners = [[x, y], [x + cell, y], [x, y + cell], [x + cell, y + cell]];
      if (!corners.every(([px, py]) => Math.hypot(px - c, py - c) <= r)) continue;
      const mx = x + cell / 2;
      const my = y + cell / 2;
      if (my > c + r - cell * 1.1 && Math.abs(mx - c) < cell * 0.9) continue; // 노치
      cells.push({ x, y, dist: Math.hypot(mx - c, my - c), angle: Math.atan2(my - c, mx - c) });
    }
  }
  // 가운데에서 바깥으로, 같은 거리면 시계 방향으로 채운다.
  cells.sort((a, b) => (Math.round(a.dist) - Math.round(b.dist)) || (a.angle - b.angle));
  return { cells, cell };
}

function renderWaferMap(validItems, { member, guest, animate }) {
  const size = 200;
  const items = validItems
    .map((item) => ({ item, u: waferUrgency(item) }))
    .sort((a, b) => a.u.rank - b.u.rank || a.u.d - b.u.d);

  // 공고가 다 들어가고도 빈 칩이 조금 남는 가장 성긴 격자를 고른다.
  let grid = waferCells(9, size);
  for (let n = 10; grid.cells.length < Math.max(items.length * 1.12, 45); n += 1) {
    grid = waferCells(n, size);
  }
  const gap = Math.max(0.8, grid.cell * 0.09);
  const side = grid.cell - gap;

  const dies = grid.cells.map((cellPos, i) => {
    const x = (cellPos.x + gap / 2).toFixed(2);
    const y = (cellPos.y + gap / 2).toFixed(2);
    const entry = items[i];
    if (!entry) {
      return `<rect class="die" x="${x}" y="${y}" width="${side.toFixed(2)}" height="${side.toFixed(2)}" rx="1"></rect>`;
    }
    const { item, u } = entry;
    const controls = member
      ? ` data-die-id="${escapeHtml(item.id || "")}" tabindex="0" role="button" aria-label="${escapeHtml(compactNoticeTitle(item).title).replace(/"/g, "&quot;")}"` : "";
    const guestControl = guest
      ? ` data-guest-die${i === 0 ? ` tabindex="0" role="button" aria-label="${guestWaferMessage()}"` : ""}` : "";
    const delay = animate ? ` style="--die-delay:${Math.round(200 * i / Math.max(1, items.length - 1))}ms"` : "";
    const variant = isNewItem(item) ? " die-new" : "";
    return `<rect class="die die-on ${u.cls}${variant}"${delay}${controls}${guestControl} x="${x}" y="${y}" width="${side.toFixed(2)}" height="${side.toFixed(2)}" rx="1"></rect>`;
  }).join("");

  const c = size / 2;
  const r = size / 2 - 1;
  // 원 아래쪽에 작은 노치를 판 웨이퍼 외곽선
  const notch = 5;
  const edge = `M ${c - notch} ${c + r - 0.4} A ${r} ${r} 0 1 1 ${c + notch} ${c + r - 0.4} L ${c} ${c + r - notch} Z`;
  return `<svg class="wafer${animate ? " wafer-enter" : ""}" viewBox="0 0 ${size} ${size}" role="${member || guest ? "group" : "img"}" aria-label="${uiText(`열려 있는 공고 ${items.length}건을 칩으로 그린 웨이퍼 맵`, `Wafer map of ${items.length} open notices`)}">
    <path class="wafer-edge" d="${edge}"></path>
    ${dies}
  </svg>`;
}

function guestWaferMessage() {
  return uiText("회원가입 후 제목 보기", "Sign up to see notice titles");
}

function showGuestWaferMessage(die) {
  const probe = document.getElementById("guestWaferProbe");
  if (!probe) return;
  document.querySelector(".die-probed")?.classList.remove("die-probed");
  die.classList.add("die-probed");
  probe.textContent = guestWaferMessage();
}

// 칩을 고르면 그 공고를 아래 칸에 보여 준다. 칩이 작아 바로 이동시키면
// 잘못 누르기 쉬우므로, 먼저 무엇인지 보여 주고 "공고 열기"로 들어가게 한다.
function probeDie(noticeId) {
  const probe = document.getElementById("waferProbe");
  const item = (state.data.items || []).find((i) => i.id === noticeId);
  if (!probe || !item) return;
  document.querySelectorAll(".die-probed").forEach((el) => el.classList.remove("die-probed"));
  const die = document.querySelector(`.die-on[data-die-id="${CSS.escape(noticeId)}"]`);
  if (die) die.classList.add("die-probed");
  const due = item.dueDate ? `${noticeDeadlineLabel(item)} ${item.dueDate}` : t("deadlineUnknown");
  const d = item.dueDate ? daysUntil(item.dueDate) : null;
  const left = d === null ? "" : (d === 0 ? ` · ${t("dueToday")}` : ` · D-${d}`);
  probe.innerHTML = `
    <div class="probe-body">
      <p class="probe-title">${escapeHtml(displayTitle(item))}</p>
      ${renderOriginalTitle(item)}
      ${renderEnglishTitleStatus(item)}
      <p class="probe-meta">${countryMarkup(item)} · ${escapeHtml(due)}${left}</p>
    </div>
    <button type="button" class="probe-open" data-open-notice="${escapeHtml(item.id)}">${uiText("공고 열기", "Open notice")}</button>`;
}

let homeAnimated = false;

function renderHome() {
  const guest = noticeAccess === "guest";
  const showMemberDashboard = !guest && noticeAccess !== "loading";
  const stats = showMemberDashboard ? computeHomeStats() : null;
  const preview = guest ? state.data.items : [];
  const valid = stats ? stats.valid : guest && state.data.openDeadlines
    ? Object.entries(state.data.openDeadlines).flatMap(([dueDate, count]) =>
      daysUntil(dueDate) >= 0 ? Array.from({ length: count }, () => ({ dueDate })) : [])
    : preview;
  const count = valid.length;
  const animate = !homeAnimated && count > 0 && (guest || noticeAccess === "member")
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (count > 0 && (guest || noticeAccess === "member")) homeAnimated = true;
  const hero = document.getElementById("kpiHeroCard");
  hero.classList.toggle("hero-guest", guest);
  document.getElementById("regionFilterRow").hidden = !showMemberDashboard;
  document.getElementById("kpiMiniRow").hidden = !showMemberDashboard;
  document.getElementById("homeMemberStats").hidden = !showMemberDashboard;
  document.getElementById("homeGuestIntro").hidden = !guest;
  document.getElementById("homeGuestSignup").hidden = !guest;
  document.getElementById("viewAllTendersBtn").hidden = !showMemberDashboard;
  document.getElementById("spotlightHeading").textContent = guest
    ? uiText("진행 중인 입찰 미리보기", "Open tenders preview")
    : uiText("먼저 볼 공고", "Priority notices");

  document.querySelectorAll(".region-chip").forEach((chip) => {
    chip.classList.toggle("chip-active", chip.dataset.region === state.region);
  });

  hero.innerHTML = `
    <div class="hero-top">
      <div>
        <p class="hero-label">${uiText("지금 열려 있는 공고", "Open notices")}</p>
        <p class="hero-count" role="img" aria-label="${t("count", count)}"><b class="hero-count-number" aria-hidden="true">${count}</b><span aria-hidden="true">${uiText("건", "")}</span></p>
        ${showMemberDashboard ? `<p class="hero-label">${uiText("목록과 같은 필터 · 오늘 마감 포함", "Same filters as the list · Active notices due today or later")}</p>` : ""}
      </div>
      ${showMemberDashboard ? `<p class="hero-split">
        ${uiText("국내", "Korea")}<b>${stats.domestic}</b><br>
        ${uiText("해외", "International")}<b>${stats.overseas}</b><br>
        ${uiText("7일 신규", "New 7d")}<b class="up">+${stats.newThisWeek}</b><br>
        ${uiText("마감 미확인", "Unverified")}<b>${stats.unknownDeadline}</b>
      </p>` : ""}
    </div>
    <div class="wafer-wrap">
      ${renderWaferMap(valid, { member: showMemberDashboard, guest, animate })}
      ${showMemberDashboard ? '<div class="wafer-tooltip" id="waferTooltip" role="tooltip" hidden></div>' : ""}
    </div>
    <ul class="wafer-legend">
      <li><i class="lg-hot"></i>${uiText("3일 안에 마감", "Due within 3 days")}</li>
      <li><i class="lg-soon"></i>${uiText("7일 안에 마감", "Due within 7 days")}</li>
      <li><i class="lg-open"></i>${uiText("여유 있음", "Open")}</li>
      ${showMemberDashboard ? `<li><i class="lg-new"></i>${uiText("새 공고", "New notices")}</li>` : ""}
    </ul>
    ${showMemberDashboard ? `<div class="probe" id="waferProbe">
      <p class="probe-empty">${uiText("칩 하나가 공고 한 건입니다. 칩을 누르면 어떤 공고인지 보입니다.", "Select a chip to preview its notice.")}</p>
    </div>` : guest && count ? `<div class="probe"><p class="probe-empty" id="guestWaferProbe" aria-live="polite">${uiText("칩 하나가 열린 공고 한 건입니다.", "Each chip represents an open notice.")}</p></div>` : ""}
  `;

  if (animate) {
    const countElement = hero.querySelector(".hero-count-number");
    const start = performance.now();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    countElement.style.minWidth = String(count).length + "ch";
    function animateCount(now) {
      if (!countElement.isConnected) return;
      const progress = motion.matches ? 1 : Math.min((now - start) / 500, 1);
      countElement.textContent = Math.round(count * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(animateCount);
    }
    animateCount(start);
  }

  const spotlight = guest ? preview.slice(0, 5) : computeSpotlightItems(valid, 5);
  const spotlightList = document.getElementById("spotlightList");
  stopObservingNewNotices(spotlightList);
  spotlightList.innerHTML = spotlight.length
    ? spotlight.map(renderSpotlightCard).join("")
    : `<p class="empty-state">${noticeAccess === "loading" ? uiText("공고를 불러오는 중…", "Loading notices…") : uiText("표시할 공고가 없습니다.", "No notices to show.")}</p>`;
  observeNewNotices(spotlightList);
  document.getElementById("updatedAtHome").textContent = formatUpdatedAt(state.data.updatedAt);
  if (!showMemberDashboard) return;

  document.getElementById("kpiMiniRow").innerHTML = `
    <button type="button" class="kpi-mini-card" id="kpiNewCard">
      <span class="kpi-mini-label">${uiText("새 진행 공고", "New open notices")}</span>
      <span class="kpi-mini-value">${stats.newCount}<small>${uiText("건", "")}</small></span>
      <span class="kpi-mini-sub">${uiText("최근 48시간", "Last 48 hours")}<br>${uiText("최근 24시간 신규", "New in last 24 hours")} +${stats.newToday}</span>
    </button>
    <button type="button" class="kpi-mini-card kpi-mini-warn" id="kpiDueSoonCard">
      <span class="kpi-mini-label">${uiText("곧 마감", "Closing soon")}</span>
      <span class="kpi-mini-value">${stats.dueSoon.length}<small>${uiText("건", "")}</small></span>
      <span class="kpi-mini-sub">${uiText("7일 안에 마감", "Due within 7 days")}</span>
    </button>
    <small class="kpi-note">${uiText("두 조건에 모두 해당하거나 어느 쪽에도 해당하지 않는 공고가 있어 합계가 전체와 다를 수 있어요.", "Some notices fall into both groups or neither, so the counts may not add up to the total.")}</small>
  `;
  document.getElementById("kpiNewCard").addEventListener("click", () => {
    state.showOnlyNew = true;
    state.dueSoonOnly = false;
    showTab("tenders");
  });
  document.getElementById("kpiDueSoonCard").addEventListener("click", () => {
    state.dueSoonOnly = true;
    state.showOnlyNew = false;
    showTab("tenders");
  });

  document.getElementById("homeTrendChart").innerHTML = renderBarChart(computeNewTrend(7));

  const categories = CATEGORIES;
  const zeroCategories = categories.filter(kw => !stats.byCategory[kw]);
  document.getElementById("categoryStatsRow").innerHTML = categories.filter(kw => stats.byCategory[kw]).map((kw) => `
    <button type="button" class="stat-mini-card" data-goto-category="${escapeHtml(kw)}">
      <span class="stat-mini-label">${escapeHtml(noticeGroupLabel(kw))}</span>
      <span class="stat-mini-value">${stats.byCategory[kw] || 0}<small>${uiText("건", "")}</small></span>
    </button>
  `).join("") + (zeroCategories.length ? `<p class="zero-categories">${zeroCategories
    .map(kw => escapeHtml(`${noticeGroupLabel(kw)} ${t("count", 0)}`)).join(" · ")}</p>` : "");
  document.querySelectorAll("[data-goto-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selected = new Set([btn.dataset.gotoCategory]);
      showTab("tenders");
    });
  });

  document.getElementById("regionStatsBar").innerHTML = renderRegionBar(stats.domestic, stats.overseas);

}

// 비회원은 공고가 5건만 내려오므로, 일정·통계 숫자는 수집기가 함께 주는
// 날짜별 열린 공고 수(openDeadlines)를 기준으로 쓴다.
function guestOpenDeadlines() {
  if (noticeAccess !== "guest" || !state.data.openDeadlines) return null;
  return Object.fromEntries(Object.entries(state.data.openDeadlines)
    .filter(([dueDate, count]) => Number.isFinite(count) && count > 0 && daysUntil(dueDate) >= 0)
    .sort(([a], [b]) => a.localeCompare(b)));
}

function guestOpenTotal() {
  const deadlines = guestOpenDeadlines();
  return deadlines ? Object.values(deadlines).reduce((sum, count) => sum + count, 0) : 0;
}

function guestSignupNote(ko, en) {
  return `<p class="stats-trend-subtitle guest-lock">${uiText(ko, en)} <a href="membership/?mode=signup">${uiText("무료 회원가입", "Sign up free")}</a></p>`;
}

// 통계 화면 기준: 목록 화면의 "새 공고만/마감 임박만/공정/유형" 선택과 상관없이
// 지금 열려 있는 공고 전체(지역·관심 조건만 반영).
function statsBaseItems() {
  return uniqueItems(state.data.items).filter((item) =>
    isValidOpen(item) && !terminalNoticeLabel(item) && matchesInterests(item) && matchesRegion(item));
}

function computeCalendarDueMap() {
  const map = {};
  uniqueItems(state.data.items).forEach((item) => {
    if (terminalNoticeLabel(item) || !item.dueDate || !Number.isFinite(daysUntil(item.dueDate))) return;
    if (!map[item.dueDate]) map[item.dueDate] = [];
    map[item.dueDate].push(item);
  });
  return map;
}

function pad2(n) { return String(n).padStart(2, "0"); }
function dateKey(y, m, d) { return `${y}-${pad2(m + 1)}-${pad2(d)}`; }

function renderCalendar() {
  const dueMap = computeCalendarDueMap();
  const guestCounts = guestOpenDeadlines();
  const cursor = state.calendarMonth || new Date();
  state.calendarMonth = cursor;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  document.getElementById("calMonthLabel").textContent = new Intl.DateTimeFormat(state.locale, { year: "numeric", month: "long" }).format(cursor);

  const summary = document.getElementById("calendarTotals");
  const prefix = dateKey(year, month, 1).slice(0, 7);
  const dates = guestCounts ? Object.entries(guestCounts) : statsBaseItems().map(item => [item.dueDate, 1]);
  const total = dates.reduce((sum, [, count]) => sum + count, 0);
  const current = dates.reduce((sum, [date, count]) => sum + (date.startsWith(prefix) ? count : 0), 0);
  summary.textContent = uiText(
    `진행 중 ${total}건 · 이달 마감 ${current}건 · 다른 달 마감 ${total - current}건`,
    `${total} open · ${current} due this month · ${total - current} in other months`
  );

  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push("<div class=\"cal-cell cal-cell-empty\"></div>");
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = dateKey(year, month, d);
    const dayItems = dueMap[key] || [];
    const dayCount = guestCounts ? guestCounts[key] || 0 : dayItems.length;
    let urgency = "";
    if (dayCount) {
      const minD = guestCounts ? daysUntil(key) : Math.min(...dayItems.map((it) => daysUntil(it.dueDate)));
      if (minD <= 3) urgency = "cal-urgent";
      else if (minD <= 7) urgency = "cal-soon";
      else urgency = "cal-normal";
    }
    const isToday = key === todayKey ? "cal-today" : "";
    const isSelected = key === state.calendarSelectedDate ? "cal-selected" : "";
    cells.push(`
      <button type="button" class="cal-cell ${urgency} ${isToday} ${isSelected}" data-date="${key}">
        <span class="cal-day-num">${d}</span>
        ${dayCount ? `<span class="cal-day-dot">${dayCount}</span>` : ""}
      </button>
    `);
  }

  document.getElementById("calendarGrid").innerHTML = cells.join("");
  document.querySelectorAll(".cal-cell[data-date]").forEach((cell) => {
    cell.addEventListener("click", () => {
      state.calendarSelectedDate = cell.dataset.date === state.calendarSelectedDate ? null : cell.dataset.date;
      writeViewHash();
      renderCalendar();
    });
  });

  const listEl = document.getElementById("calendarDayList");
  stopObservingNewNotices(listEl);
  if (!state.calendarSelectedDate) {
    listEl.innerHTML = "";
    return;
  }
  const dayItems = dueMap[state.calendarSelectedDate] || [];
  if (guestCounts) {
    const dayTotal = guestCounts[state.calendarSelectedDate] || 0;
    listEl.innerHTML = `
    <h3 class="dash-card-title">${uiText(`${state.calendarSelectedDate}에 마감되는 공고 ${dayTotal}건`, `${dayTotal} due on ${state.calendarSelectedDate}`)}</h3>
    <div class="spotlight-list">
      ${dayItems.map(renderSpotlightCard).join("")}
    </div>
    ${dayTotal > dayItems.length
      ? guestSignupNote(`미리보기에는 ${dayItems.length}건만 보입니다. 이날 마감 ${dayTotal}건 전체는 가입 후 볼 수 있습니다.`,
        `The preview shows ${dayItems.length}. Sign up to see all ${dayTotal} due that day.`)
      : dayTotal ? "" : `<p class="empty-state">${uiText("이날 마감되는 공고가 없습니다.", "No notices are due on this date.")}</p>`}`;
    observeNewNotices(listEl);
    return;
  }
  listEl.innerHTML = `
    <h3 class="dash-card-title">${uiText(`${state.calendarSelectedDate}에 마감되는 공고 ${dayItems.length}건`, `${dayItems.length} due on ${state.calendarSelectedDate}`)}</h3>
    <div class="spotlight-list">
      ${dayItems.map(renderSpotlightCard).join("") || `<p class="empty-state">${uiText("이날 마감되는 공고가 없습니다.", "No notices are due on this date.")}</p>`}
    </div>`;
  observeNewNotices(listEl);
}

let statsDays = 7;

function renderStatsTrend() {
  const days = computeNewTrend(statsDays);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const peak = Math.max(0, ...days.map(day => day.count));
  const step = Math.max(1, Math.ceil(peak / 4));
  const scale = step * 4;
  const ticks = [scale, step * 3, step * 2, step, 0];
  const dense = statsDays === 30;
  const dates = days.map((day, i) =>
    !dense || i % 7 === 0 || i === days.length - 1 ? escapeHtml(day.label) : ""
  );
  document.getElementById("statsTrendSummary").textContent = uiText(
    `최근 ${statsDays}일 동안 새 공고 ${total}건`,
    `${total} new notices over ${statsDays} days`
  );
  document.getElementById("statsTrendChart").innerHTML = `
    <div class="stats-plot${dense ? " stats-plot-dense" : ""}" aria-hidden="true" style="--days:${statsDays}">
      <div class="stats-axis">${ticks.map(tick => `<span>${tick}</span>`).join("")}</div>
      <div class="stats-columns">${days.map((day, i) => `
        <div class="stats-column" title="${escapeHtml(day.label)} · ${t("count", day.count)}">
          <div class="stats-height" style="height:${day.count / scale * 100}%">
            ${day.count && !dense ? `<span>${day.count}</span>` : ""}
          </div>
          <span class="stats-date">${dates[i]}</span>
        </div>`).join("")}
      </div>
    </div>`;
  document.getElementById("statsTrendRows").innerHTML = `
    ${days.map(day => `<tr><th scope="row">${escapeHtml(day.label)}</th><td>${day.count}</td></tr>`).join("")}`;
}

function renderGuestStats(deadlines) {
  const total = Object.values(deadlines).reduce((sum, count) => sum + count, 0);
  const soon = Object.entries(deadlines).filter(([dueDate]) => daysUntil(dueDate) <= 7)
    .reduce((sum, [, count]) => sum + count, 0);
  document.getElementById("statsTrendSummary").textContent = uiText(
    `지금 진행 중 공고 ${total}건 · 7일 안에 마감 ${soon}건 (날짜별 마감 수)`,
    `${total} open notices · ${soon} close within 7 days (by deadline)`
  );
  const buckets = Object.entries(deadlines).map(([dueDate, count]) => ({
    count, label: `${Number(dueDate.slice(5, 7))}/${Number(dueDate.slice(8, 10))}`,
  }));
  const max = Math.max(1, ...buckets.map(bucket => bucket.count));
  document.getElementById("statsTrendChart").innerHTML = buckets.length
    ? `<div class="deadline-chart">${buckets.map(({label, count}) =>
      `<div><b>${count}</b><i style="height:${Math.max(2, Math.round(count / max * 88))}px"></i>${escapeHtml(label)}</div>`
    ).join("")}</div>`
    : `<p class="stats-trend-subtitle">${uiText("진행 중인 공고가 없습니다.", "No open notices.")}</p>`;
  document.getElementById("statsTrendRows").innerHTML = Object.entries(deadlines)
    .map(([dueDate, count]) => `<tr><th scope="row">${escapeHtml(dueDate)}</th><td>${count}</td></tr>`).join("");
  const stats = state.data.openStats;
  if (stats && total) {
    let domestic = 0, recent = 0;
    for (const due of Object.keys(deadlines)) {
      domestic += stats[due].domestic;
      for (const [day, count] of Object.entries(stats[due].discovered)) {
        const age = -daysUntil(day);
        if (age >= 0 && age < 7) recent += count;
      }
    }
    document.getElementById("statsTrendSummary").textContent += uiText(
      ` · 최근 7일 새 공고 ${recent}건`, ` · ${recent} new in the last 7 days`);
    document.getElementById("statsRegionBar").innerHTML = renderRegionBar(domestic, total - domestic);
  }
  if (!stats || !total) document.getElementById("statsRegionBar").textContent = "—";
  const note = guestSignupNote("분야·공고 종류별 숫자는 가입 후 전체 공고 기준으로 보여 드립니다.",
    "Category and notice-type counts use the full list after you sign up.");
  ["statsCategoryBars", "statsNoticeType"].forEach((id) => {
    document.getElementById(id).innerHTML = note;
  });
}

function renderStats() {
  const guestDeadlines = guestOpenDeadlines();
  document.getElementById("statsPeriod").hidden = Boolean(guestDeadlines);
  const countHeading = document.querySelector(".stats-trend-table th:last-child");
  if (countHeading) countHeading.textContent = guestDeadlines ? uiText("마감 공고", "Closing notices") : uiText("새 공고", "New notices");
  const trendTitle = document.querySelector(".stats-trend-card .dash-card-title");
  if (trendTitle) {
    const [ko, en] = guestDeadlines ? ["마감 일정", "Upcoming deadlines"] : ["새 공고 추이", "New notices over time"];
    trendTitle.dataset.ko = ko;
    trendTitle.dataset.en = en;
    trendTitle.textContent = uiText(ko, en);
  }
  if (guestDeadlines) {
    renderGuestStats(guestDeadlines);
    return;
  }
  const all = statsBaseItems();
  renderStatsTrend();

  const byCategory = Object.fromEntries(CATEGORIES.map(kw => [
    noticeGroupLabel(kw),
    all.filter(item => primaryCategory(item) === kw).length,
  ]));
  document.getElementById("statsCategoryBars").innerHTML = renderBarList(byCategory);

  const domestic = all.filter((item) => item.country === "국내").length;
  document.getElementById("statsRegionBar").innerHTML = all.length
    ? renderRegionBar(domestic, all.length - domestic)
    : `<p class="stats-trend-subtitle">${uiText("진행 중인 공고가 없습니다.", "No open notices.")}</p>`;

  const noticeTypeCounts = {};
  all.forEach((item) => {
    const type = label(filterType(item));
    noticeTypeCounts[type] = (noticeTypeCounts[type] || 0) + 1;
  });
  document.getElementById("statsNoticeType").innerHTML = renderBarList(noticeTypeCounts);
}

function renderBarList(countsByLabel) {
  const entries = Object.entries(countsByLabel).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return `<p class="stats-trend-subtitle">${uiText("표시할 공고가 없습니다.", "No notices to display.")}</p>`;
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return entries.map(([label, value]) => `
    <div class="bar-list-row">
      <span class="bar-list-label">${escapeHtml(label)}</span>
      <span class="bar-list-track"><span class="bar-list-fill" style="width:${Math.round((value / max) * 100)}%"></span></span>
      <span class="bar-list-value">${value}</span>
    </div>
  `).join("");
}

function renderFundingCard(item, open) {
  const international = item.region === "international";
  const xecs = international && item.id.startsWith("xecs-annual-");
  const source = international ? uiText(item.source || "유레카 Xecs", item.sourceEn || "Eureka Xecs") : item.id.startsWith("bizinfo-")
    ? uiText("기업마당", "Bizinfo")
    : uiText("중소벤처기업부", "Ministry of SMEs and Startups");
  const english = state.locale === "en" && Boolean(item.titleEn);
  const title = english ? item.titleEn : item.title;
  const summary = english ? item.summaryEn : item.summary;
  const countryName = international ? item.country : "국내";
  const country = countryName ? countryMarkup(international ? item : {country: countryName}) : uiText("국제공동", "International");
  const scope = item.scope === "local-only"
    ? uiText(`${countryName} 등록 기업 대상`, `${label(countryName)}-registered businesses only`)
    : international ? uiText("한국 기업 참여 가능", "Korean companies can participate") : "";
  const partnerRule = xecs ? uiText(
    "한국은 참여국입니다. 서로 다른 유레카 참여국의 독립 법인 2곳 이상이 공동으로 신청해야 하며, 국내 지원 자격은 한국산업기술진흥원(KIAT) 기준을 확인하세요.",
    "South Korea participates. At least two independent legal entities from two different Eureka countries must apply together. Check KIAT’s rules for Korean funding eligibility."
  ) : uiText(item.eligibility, item.eligibilityEn || item.eligibility);
  const dueLabel = xecs || item.deadlineStage === "outline"
    ? uiText("1차 제안서 마감", "Project outline deadline") : uiText("신청 마감", "Apply by");
  const rulesUrl = item.rulesUrl || (xecs ? "https://eureka-xecs.com/funding/" : "");
  const opensAt = Date.parse(item.opensAt);
  const opens = Number.isFinite(opensAt) ? item.opensAt.slice(0, 10) : "";
  const upcoming = opens && Date.now() < opensAt;
  let deadline = item.dueDate;
  let deadlineDetail = item.applicationPeriod || item.dueDate || t("noDeadline");
  if (international) {
    const kst = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(new Date(item.deadlineAt)) + " KST";
    const zone = item.deadlineZone || (item.deadlineAt.endsWith("+02:00") ? "CEST" : "CET");
    const local = `${item.deadlineAt.slice(0, 16).replace("T", " ")} ${zone}`;
    deadline = item.deadlineNote ? uiText(item.deadlineNote, item.deadlineNoteEn) : uiText(kst, local);
    deadlineDetail = item.deadlineNote || local === kst
      ? deadline : uiText(`${kst} (${local})`, `${local} (${kst})`);
  }
  const fields = [
    [uiText("출처", "Source"), source],
    [uiText("담당기관", "Responsible authority"), item.agency],
    [uiText("수행기관", "Implementing organization"), item.operator],
    [uiText("지원 분야", "Funding category"), item.category],
    [uiText("지원 대상", "Eligible applicants"), partnerRule],
    [uiText("공고번호", "Notice number"), item.noticeNumber],
    [uiText("등록일", "Published"), item.postedDate],
    [uiText("접수 시작", "Applications open"), opens],
    [international ? dueLabel : uiText("신청 기간", "Application period"), deadlineDetail],
  ];
  return `<li><details class="notice-card funding-card" data-funding-id="${escapeHtml(item.id)}"${open ? " open" : ""}>
    <summary class="notice-summary">
      <span class="funding-document-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg>
      </span>
      <span class="notice-body">
        <span class="funding-item-heading">
          <span class="country-badge">${country}</span>
          <strong class="notice-title" lang="${english ? "en" : "ko"}">${escapeHtml(title)}</strong>
        </span>
        <span class="notice-meta">
          ${scope ? `<span class="funding-scope">${escapeHtml(scope)}</span>` : ""}
          <span>${source}</span>
          ${item.postedDate ? `<span>${uiText("등록일", "Published")} ${escapeHtml(item.postedDate)}</span>` : ""}
          ${upcoming ? `<span>${uiText("접수 예정", "Opens")} ${opens}</span>` : ""}
          ${deadline && !upcoming ? `<span>${item.deadlineNote ? "" : dueLabel + " "}${escapeHtml(deadline)}</span>` : ""}
        </span>
      </span>
      <span class="chevron" aria-hidden="true">›</span>
    </summary>
    <div class="notice-detail">
      <div class="detail-section"><dl class="notice-detail-list">
        ${fields.map(([name, value]) => detailRow(name, value, original => original)).join("")}
      </dl></div>
      ${summary ? `<div class="detail-section">
        <h4>${uiText("사업 개요", "Program overview")}</h4>
        <p class="notice-detail-desc" lang="${english ? "en" : "ko"}">${escapeHtml(summary)}</p>
      </div>` : ""}
      <a class="notice-detail-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${t("sourceLink")}</a>
      ${rulesUrl ? `<a class="notice-detail-link" href="${escapeHtml(rulesUrl)}" target="_blank" rel="noopener noreferrer">${uiText("국가별 지원 조건", "National funding rules")}</a>` : ""}
    </div>
  </details></li>`;
}

function renderFunding() {
  const list = document.getElementById("fundingList");
  const search = document.getElementById("fundingSearch");
  const status = document.getElementById("fundingStatus");
  const feed = state.data.funding;
  if (search.value !== state.fundingSearch) search.value = state.fundingSearch;
  const query = state.fundingSearch.trim().toLowerCase();
  const now = Date.now();
  const items = (feed?.items ?? []).filter(item => {
    const region = item.region || "korea";
    return (state.fundingRegion === "all" || state.fundingRegion === region)
      && (region !== "international" || Date.parse(item.deadlineAt) > now)
      && [item.title, item.titleEn].some(title => title?.toLowerCase().includes(query));
  });
  const regionFilter = document.getElementById("fundingRegion");
  regionFilter.setAttribute("aria-label", uiText("지원 과제 지역", "Funding region"));
  for (const button of regionFilter.querySelectorAll("button")) {
    const selected = button.dataset.fundingRegion === state.fundingRegion;
    button.classList.toggle("chip-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  search.placeholder = uiText("예: 스마트공장, Xecs", "e.g. Xecs");
  const count = uiText(`${items.length}건`, items.length === 1 ? "1 announcement" : `${items.length} announcements`);
  const updated = formatUpdatedAt(feed?.updatedAt);
  status.textContent = items.length
    ? `${count} · ${updated}`
    : feed?.updatedAt
      ? uiText("일치하는 공고가 없습니다.", "No matching announcements.")
      : uiText("표시할 공고가 없습니다.", "No announcements available.");
  const open = new Set(Array.from(list.querySelectorAll("details[open]"), card => card.dataset.fundingId));
  list.innerHTML = items.map(item => renderFundingCard(item, open.has(item.id))).join("");
}

const TABS = ["home", "tenders", "funding", "stats", "calendar", "templates", "settings"];
function showTab(tab, navigate = true) {
  state.tab = tab;
  if (tab === "tenders" && state.openNoticeIds.size) {
    state.openNoticeIds = new Set([...state.openNoticeIds].map(id => findDisplayNotice(id)?.id || id));
  }
  if (navigate) writeViewHash(true);
  TABS.forEach((t) => {
    const el = document.getElementById(`screen-${t}`);
    if (el) el.hidden = t !== tab;
  });
  document.getElementById("filterBar").hidden = tab !== "tenders";
  renderNoticeAccess();
  document.querySelectorAll(".bottom-nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  document.querySelector(".more-toggle")?.classList.toggle("active", ["calendar", "funding", "stats", "settings"].includes(tab));
  if (tab === "tenders") {
    renderCategoryChips();
    renderProcessChips();
    renderTypeChips();
    renderResults();
  } else if (tab === "home") {
    renderHome();
  } else if (tab === "funding") {
    renderFunding();
  } else if (tab === "stats") {
    document.querySelectorAll("#statsPeriod button[data-days]").forEach(button => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.days) === statsDays));
    });
    renderStats();
  } else if (tab === "calendar") {
    renderCalendar();
  } else if (tab === "settings") {
    renderKeywordGrid();
    renderInterests();
  }
}

function applyLocale() {
  document.documentElement.lang = state.locale;
  document.title = document.querySelector("h1").dataset[state.locale];
  document.querySelectorAll("[data-ko][data-en]").forEach((el) => {
    el.textContent = el.dataset[state.locale];
  });
  for (const attr of ["aria-label", "title"]) {
    document.querySelectorAll(`[data-${attr}-${state.locale}]`).forEach((el) => {
      el.setAttribute(attr, el.getAttribute(`data-${attr}-${state.locale}`));
    });
  }
  document.querySelectorAll(".language-btn").forEach((btn) => {
    const active = btn.dataset.locale === state.locale;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function setLocale(locale) {
  if (locale !== "ko" && locale !== "en") return;
  state.locale = locale;
  try { localStorage.setItem(LOCALE_STORAGE_KEY, locale); } catch (e) {}
  applyLocale();
  renderNoticeAccess();
  renderSourceHealth();
  renderCollectionTime();
  showTab(state.tab, false);
}

// 갱신이 지연된 출처는 홈의 수집 시각과 함께 표시한다.
function renderSourceHealth() {
  const el = document.getElementById("sourceHealthNotice");
  if (!el) return;
  const delayed = Array.isArray(state.data.delayedSources) ? state.data.delayedSources : [];
  const messages = delayed.filter(({ source, count }) => source && Number.isInteger(count) && count > 0)
    .map(({ source, count }) => uiText(source + " 출처 " + count + "건 갱신 지연", source + " · " + count + " delayed notices"));
  if (state.data.jetroCollectionPaused === true) {
    messages.unshift(uiText("JETRO 신규 수집 일시 중단 · KKJ 일본 공고 수집 계속",
      "New JETRO collections paused. KKJ continues to collect Japanese notices."));
  }
  el.hidden = messages.length === 0;
  el.textContent = messages.join(" · ");
}

function renderCollectionTime() {
  const updatedText = formatUpdatedAt(state.data.updatedAt);
  document.getElementById("updatedAt").textContent = updatedText;
  const headerUpdated = document.getElementById("updatedAtHeader");
  if (headerUpdated) headerUpdated.textContent = state.data.updatedAt ? updatedText : "";
  document.getElementById("updatedAt2").textContent = updatedText;
}

let previewData = { updatedAt: null, items: [] };
let noticeAccess = "loading";
let activeNoticeMember = null;
let noticeLoadVersion = 0;
let previewPromise;

function previewAccessMessage() {
  const total = guestOpenTotal();
  const intro = total > 0
    ? uiText(`진행 중인 입찰 ${total}건 중 5건과 지원과제 5건을 미리 볼 수 있습니다.`,
      `Preview 5 of ${total} open tenders and 5 funding announcements.`)
    : uiText("진행 중인 입찰과 지원과제를 각각 5건까지 미리 볼 수 있습니다.", "Preview up to five open tenders and five funding announcements.");
  const access = state.data.publicSourceLinks
    ? uiText("미리보기에서 입찰 원문을 열 수 있습니다. 참여 조건과 전체 목록은 무료 회원가입 후 열립니다.", "Open original tender links in the preview. Sign up free for bid requirements and the full list.")
    : uiText("입찰 공고의 원문 링크와 참여 조건, 전체 목록은 무료 회원가입 후 열립니다.", "Sign up free for original tender links, bid requirements and the full list.");
  return `${intro} ${access}`;
}

function renderNoticeAccess() {
  const strip = document.getElementById("noticeAccess");
  if (!strip) return;
  const home = !document.getElementById("screen-home").hidden;
  strip.hidden = state.tab === "templates" || noticeAccess === "member" || noticeAccess === "loading" ||
    (home && noticeAccess === "guest");
  const wanted = currentNoticeId();
  const restrictedNotice = wanted && !findDisplayNotice(wanted);
  const retry = noticeAccess === "retry";
  const needsMembership = noticeAccess === "complete";
  const loading = noticeAccess === "loading";
  document.getElementById("noticeAccessTitle").textContent = retry
    ? uiText("전체 공고를 불러오지 못했습니다", "Could not load all notices")
    : loading
      ? uiText("공고를 불러오는 중…", "Loading notices…")
      : restrictedNotice
        ? uiText("이 공고를 보려면 로그인하세요", "Log in to view this notice")
        : uiText("공고 미리보기", "Notice preview");
  document.getElementById("noticeAccessDetail").textContent = retry
    ? uiText("최근 공고를 먼저 보여드립니다. 전체 목록을 다시 불러올 수 있습니다.", "Here are the recent notices. You can try loading the full list again.")
    : needsMembership
      ? uiText("이메일 인증과 가입 절차를 완료하면 전체 공고를 볼 수 있습니다.", "Finish email verification and registration to view all notices.")
      : previewAccessMessage();
  document.getElementById("noticeAccessSignup").hidden = retry || loading || needsMembership;
  document.getElementById("noticeAccessLogin").hidden = retry || loading;
  document.getElementById("noticeAccessRetry").hidden = !retry;
}

function applyNoticeFeed(feed, access) {
  const wanted = currentNoticeId();
  const hadOpenNotice = wanted && findDisplayNotice(wanted);
  const rawItems = feed.items.map(normalizeNoticeForDisplay)
    .filter(item => feed.access !== "preview" || (isGuestPreviewTender(item) && isValidOpen(item)));
  state.data = {
    ...feed,
    excludedItems: rawItems.filter(item => item.equipmentStatus === "제외"),
    items: latestNoticeVersions(rawItems.filter(item => item.equipmentStatus !== "제외")),
  };
  noticeAccess = access;
  document.getElementById("radarApp").setAttribute("aria-busy", String(access === "loading"));
  renderCollectionTime();
  renderSourceHealth();
  showTab(state.tab, false);
  if (!hadOpenNotice && wanted) highlightOpenNotice();
}

function loadGuestPreview() {
  previewPromise ??= fetch("data/announcements.json", { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw Error("Preview unavailable");
      return response.json();
    })
    .then(data => {
      if (data.access !== "preview" || !Array.isArray(data.items) || data.items.length > 5
          || (data.funding && (!Array.isArray(data.funding.items) || data.funding.items.length > 5))) {
        throw Error("Invalid public preview");
      }
      previewData = data;
    })
    .catch(error => {
      previewPromise = undefined;
      console.error("Could not load the notice preview", error);
    });
  return previewPromise;
}

async function loadNoticeAccess(memberId) {
  const version = ++noticeLoadVersion;
  await loadGuestPreview();
  if (version !== noticeLoadVersion) return;
  if (!memberId) {
    applyNoticeFeed(previewData, "guest");
    return;
  }

  applyNoticeFeed(previewData, "loading");
  try {
    const {data, error} = await window.g2bMemberClient.rpc("get_member_notice_feed");
    if (version !== noticeLoadVersion) return;
    if (error?.code === "42501") {
      applyNoticeFeed(previewData, "complete");
    } else {
      if (error || !Array.isArray(data?.items) || !data.items.length) throw Error("Member feed unavailable");
      applyNoticeFeed(data, "member");
    }
  } catch {
    if (version === noticeLoadVersion) applyNoticeFeed(previewData, "retry");
  }
}

const PUBLIC_TELEGRAM_CHANNEL = "https://t.me/equip_tender_radar";

function openTelegramChannel(channelUrl, status) {
  status.hidden = true;
  if (channelUrl === PUBLIC_TELEGRAM_CHANNEL) {
    let tab;
    try {
      tab = window.open("about:blank", "_blank");
      if (tab && !tab.closed) {
        tab.opener = null;
        tab.location.replace(channelUrl);
        return;
      }
    } catch {
      try { tab?.close(); } catch {}
    }
    try {
      location.assign(channelUrl);
      return;
    } catch {}
  }
  status.hidden = false;
}

function init() {
  const channelUrl = window.MEMBERSHIP_CONFIG?.publicTelegramChannelUrl ?? PUBLIC_TELEGRAM_CHANNEL;
  if (channelUrl === PUBLIC_TELEGRAM_CHANNEL) {
    document.querySelectorAll("a[data-public-telegram]").forEach(link => {
      link.href = channelUrl;
      link.hidden = false;
    });
  }
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(([entry]) => {
      document.documentElement.style.setProperty("--bottom-nav-height", `${entry.target.getBoundingClientRect().height}px`);
    }).observe(document.querySelector(".bottom-nav"), { box: "border-box" });
  }
  document.getElementById("noticeSearch")?.addEventListener("input", event => {
    state.noticeSearch = event.target.value;
    writeViewHash();
    renderResults();
  });
  document.getElementById("fundingSearch").addEventListener("input", event => {
    state.fundingSearch = event.target.value;
    writeViewHash();
    renderFunding();
  });
  document.getElementById("fundingRegion").addEventListener("click", event => {
    const button = event.target.closest("button[data-funding-region]");
    if (!button) return;
    state.fundingRegion = button.dataset.fundingRegion;
    writeViewHash();
    renderFunding();
  });
  const statsPeriod = document.getElementById("statsPeriod");
  statsPeriod?.addEventListener("click", event => {
    const choice = event.target.closest("button[data-days]");
    if (!choice) return;
    statsDays = Number(choice.dataset.days);
    writeViewHash();
    statsPeriod.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", String(button === choice));
    });
    renderStatsTrend();
  });
  applyLocale();
  renderKeywordGrid();
  restoreView();
  if (window.g2bMemberClient) {
    window.g2bMemberClient.auth.onAuthStateChange((event, session) => {
      const memberId = session?.user?.id ?? null;
      if (event !== "INITIAL_SESSION" && memberId === activeNoticeMember) return;
      ++noticeLoadVersion;
      activeNoticeMember = memberId;
      savedInterests = getSavedInterests(memberId);
      document.getElementById("emptyInterestStatus").textContent = "";
      if (memberId || previewData.updatedAt) {
        applyNoticeFeed(previewData, memberId ? "loading" : "guest");
      }
      setTimeout(() => {
        if (memberId === activeNoticeMember) loadNoticeAccess(memberId);
      }, 0);
    });
  } else {
    loadNoticeAccess(null);
  }
  document.getElementById("noticeAccessRetry")?.addEventListener("click", () => loadNoticeAccess(activeNoticeMember));
  document.getElementById("interestForm").addEventListener("submit", event => {
    event.preventDefault();
    const status = document.getElementById("interestStatus");
    const value = {
      equipment: document.getElementById("interestEquipment").value.trim().toLocaleLowerCase(),
      country: document.getElementById("interestCountry").value,
    };
    saveInterests(value, status);
  });

  document.querySelectorAll(".language-btn").forEach((btn) => {
    btn.addEventListener("click", () => setLocale(btn.dataset.locale));
  });

  document.getElementById("viewResultsBtn").addEventListener("click", () => showTab("tenders"));
  document.getElementById("viewAllTendersBtn").addEventListener("click", () => showTab("tenders"));

  document.getElementById("newAnnounceBar").addEventListener("click", () => {
    state.showOnlyNew = !state.showOnlyNew;
    writeViewHash();
    renderResults();
  });

  document.getElementById("telegramBtn").addEventListener("click", () => {
    openTelegramChannel(channelUrl, document.getElementById("telegramStatus"));
  });

  document.querySelectorAll(".bottom-nav-item").forEach((btn) => {
    if (btn.dataset.tab) btn.addEventListener("click", () => showTab(btn.dataset.tab));
  });

  document.querySelectorAll(".region-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.region = chip.dataset.region;
      writeViewHash();
      document.querySelectorAll(".region-chip").forEach((c) => c.classList.toggle("chip-active", c === chip));
      renderHome();
    });
  });

  document.getElementById("calPrevBtn").addEventListener("click", () => {
    const c = state.calendarMonth || new Date();
    state.calendarMonth = new Date(c.getFullYear(), c.getMonth() - 1, 1);
    state.calendarSelectedDate = null;
    writeViewHash();
    renderCalendar();
  });
  document.getElementById("calNextBtn").addEventListener("click", () => {
    const c = state.calendarMonth || new Date();
    state.calendarMonth = new Date(c.getFullYear(), c.getMonth() + 1, 1);
    state.calendarSelectedDate = null;
    writeViewHash();
    renderCalendar();
  });

  const hero = document.getElementById("kpiHeroCard");
  const spotlight = document.getElementById("spotlightList");
  let tappedDie;
  let hoveredDie;
  let focusedDie;

  function updateDieDescription() {
    const tooltip = document.getElementById("waferTooltip");
    if (!tooltip) return;
    const die = [hoveredDie, focusedDie, tappedDie].find(chip => chip?.isConnected);
    spotlight.querySelector(".spotlight-highlight")?.classList.remove("spotlight-highlight");
    tooltip.hidden = !die;
    tooltip.textContent = die?.getAttribute("aria-label") || "";
    if (die) {
      spotlight.querySelector(`.spotlight-card[data-notice-id="${CSS.escape(die.dataset.dieId)}"]`)
        ?.classList.add("spotlight-highlight");
    }
  }

  const results = document.getElementById("resultGroups");
  results.addEventListener("toggle", event => {
    const card = event.target;
    if (state.tab !== "tenders" || !card.matches(".notice-card[data-notice-id]") || !results.contains(card)) return;
    const id = card.dataset.noticeId;
    if (card.open === state.openNoticeIds.has(id)) return;
    if (card.open) {
      state.openNoticeIds.add(id);
    } else {
      state.openNoticeIds.delete(id);
      if (card.closest(".linked-notices")) {
        renderResults();
        (results.querySelector("summary") || document.getElementById("emptyFilters").querySelector("button")
          || document.getElementById("emptyState")).focus();
      }
    }
    writeViewHash(true);
  }, true);

  document.addEventListener("click", (e) => {
    const copy = e.target.closest("[data-copy-notice]");
    if (copy) { copyNoticeLink(copy); return; }
    const die = e.target.closest(".die-on[data-die-id]");
    if (die) {
      if (e.pointerType && e.pointerType !== "mouse") {
        tappedDie = die;
        updateDieDescription();
      }
      probeDie(die.dataset.dieId);
      return;
    }
    if (tappedDie) {
      tappedDie = undefined;
      updateDieDescription();
    }
    const card = e.target.closest(".spotlight-card[data-notice-id]");
    if (card) { openNoticeDetail(card.dataset.noticeId); return; }
    const guestDie = e.target.closest("[data-guest-die]");
    if (guestDie) { showGuestWaferMessage(guestDie); return; }
    const open = e.target.closest("[data-open-notice]");
    if (open) openNoticeDetail(open.dataset.openNotice);
  });
  function describeDie(event) {
    const die = event.target.closest("[data-die-id]");
    if (!die) return;
    if (event.type.startsWith("pointer")) {
      if (event.pointerType !== "mouse") return;
      hoveredDie = event.type === "pointerover" ? die : undefined;
    } else {
      focusedDie = event.type === "focusin" && die.matches(":focus-visible") ? die : undefined;
    }
    updateDieDescription();
  }
  for (const type of ["pointerover", "pointerout", "focusin", "focusout"]) {
    hero.addEventListener(type, describeDie);
  }
  hero.addEventListener("keydown", event => {
    const die = event.target.closest("[data-die-id], [data-guest-die]");
    if (!die || !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    if (die.hasAttribute("data-guest-die")) { showGuestWaferMessage(die); return; }
    probeDie(die.dataset.dieId);
    document.querySelector("#waferProbe button")?.focus();
  });

  document.getElementById("moreNav")?.addEventListener("click", e => e.currentTarget.hidePopover());
  window.addEventListener("hashchange", restoreView);
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
if (typeof module === "object" && module.exports) {
  module.exports = { COUNTRY_FLAGS, normalizeNoticeForDisplay, latestNoticeVersions, uniqueItems, isValidOpen, isGuestPreviewTender, isGuestKoreanTitle, equipmentHeadline, englishNoticeTitle };
}
