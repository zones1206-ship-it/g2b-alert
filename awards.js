(() => {
  const $ = id => document.getElementById(id);
  const mobile = matchMedia("(max-width:999px)");
  const source = "data/awards.json";
  const cacheKey = "awards-time:" + source;
  let data = { awards: [], specs: [] };
  let failed = false, spec = false, period = 1, page = 0;
  const countries = ["","KR","CN","JP"];
  const countryNames = () => t(["한국","중국","일본"],["Korea","China","Japan"]);
  const defaults = [0,0,0,0,1];
  let filters = [...defaults], en = false;
  const t = (ko, english) => en ? english : ko;
  const missing = "—";
  const value = (row, key) => String((en && row[key+"En"]) || row[key] || missing);
  const escape = str => String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
  const fields = () => t(["반도체 장비","디스플레이 장비","TGV 장비","장비"],["Semiconductor","Display","TGV","Equipment"]);
  const periods = () => t(["최근 7일","최근 30일"],["Last 7 days","Last 30 days"]);
  const total = n => n + t("건","");

  function matches(row, isSpec) {
    const days = (Date.parse(data.collected.slice(0,10)) - Date.parse(row.date)) / 86400000;
    if (period === 0 && !(days >= 0 && days < 7)) return false;
    if (filters[0] && row.field !== filters[0]-1) return false;
    if (filters[1] && row.kind !== filters[1]-1) return false;
    if (!isSpec && filters[2]) {
      if (row.rate == null || filters[2] !== (row.rate < 85 ? 1 : row.rate < 90 ? 2 : 3)) return false;
    }
    if (filters[3] && row.status !== ["","final","review","failed"][filters[3]]) return false;
    if (filters[4] && row.country !== countries[filters[4]]) return false;
    return ["title","org","winner","first","reading","bidNo","scope"].some(k => value(row,k).toLowerCase().includes($("query").value.trim().toLowerCase()));
  }

  function summary(matches) {
    const selected = filters[4] || 1;
    const all = matches.filter(r=>r.country===countries[selected]);
    const country = countryNames()[selected-1];
    const rows = all.filter(r=>r.status==="final");
    const count = status => failed ? missing : total(all.filter(r=>r.status===status).length);
    $("counts").textContent = country + t(" 기준 · "," · ") + t("심사 중 ","Under review ") + count("review") + "   ·   " + t("유찰 ","Unsuccessful ") + count("failed");
    const avg = key => {
      const nums = rows.map(r => r[key]).filter(Number.isFinite);
      return nums.length ? (nums.reduce((a,b)=>a+b,0)/nums.length).toFixed(1) : missing;
    };
    const range = periods()[period];
    const names = [mobile.matches ? t("최종 낙찰","Awards") : range+t(" 최종 낙찰"," awards"),
      t("평균 낙찰률","Avg. rate"), mobile.matches ? t("평균 참가","Avg. bidders") : t("평균 참가업체 수","Avg. bidders")];
    $("summary").innerHTML = [rows.length,avg("rate"),avg("count")].map((v,i) =>
      `<div>${names[i]}<br><strong>${failed ? missing : v}</strong><span>${failed || v===missing ? "" : [t("건",""),"%",t("곳","")][i]}</span></div>`).join("");
  }

  function link(row, label) {
    if (row.url && /^https:\/\/(?:(?:[\w-]+\.)*g2b\.go\.kr|chinabidding\.mofcom\.gov\.cn|api\.p-portal\.go\.jp)\//i.test(row.url))
      return `<a href="${escape(row.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    return missing;
  }

  function formatAmount({amount, currency, status}) {
    if (status === "failed") return missing;
    const hidden = t("비공개", "Undisclosed");
    if (!currency || !/^\d+(?:\.\d+)?$/.test(String(amount))) return hidden;
    const [whole, fraction] = String(amount).split(".");
    const n = BigInt(whole);
    const group = value => value.toLocaleString("en-US");
    if (currency !== "KRW" || en || (fraction && /[1-9]/.test(fraction))) {
      const decimals = (fraction || "").replace(/0+$/, "");
      return escape(currency) + " " + group(n) + (decimals ? "." + decimals : "");
    }
    const parts = [];
    if (n >= 100000000n) parts.push(group(n / 100000000n) + "억");
    const man = n / 10000n % 10000n;
    if (man) parts.push(group(man) + "만");
    if (n % 10000n || !n) parts.push(group(n % 10000n));
    return parts.join(" ") + " 원";
  }

  function rowValues(row) {
    const title = escape(value(row,"title")), org = escape(value(row,"org"));
    const stamp = row.date.replaceAll("-",".");
    const date = (mobile.matches ? stamp : stamp.slice(5)) || missing;
    const url = link(row,mobile.matches && !spec ? t("원문 보기","View source") : t("보기","View"));
    if (spec) return [date,title,org,row.budget == null ? missing : row.budget.toLocaleString("en-US")+t("원"," KRW"),row.deadline?.replaceAll("-",".") || missing,url];
    const category = fields()[row.field] || t('장비','Equipment');
    const review = row.status === "review";
    const status = review ? t("개찰 완료(심사 중)","Under review")
      : row.status === "failed" ? t("유찰","Unsuccessful") : t("최종 낙찰","Awarded");
    const code = countries.indexOf(row.country);
    const country = countryNames()[code-1] || missing;
    const flag = code > 0 ? `<img class="country-flag" src="assets/flags/${row.country.toLowerCase()}.svg" width="20" height="15" alt="${mobile.matches ? country : ""}">` : "";
    const meta = (v) => v ? `<small>${v}</small>` : "";
    const role = review ? t("1순위 업체","First bidder") : t("낙찰업체","Winner");
    const name = escape(value(row,review?"first":"winner"));
    const supplier = row.status==="failed" ? missing : meta(role)+name+meta(escape(row.reading || ""));
    const rate = review ? row.bidRate : row.rate;
    const label = review ? t("투찰률 ","Bid rate ") : t("낙찰률 ","Award rate ");
    const amount = formatAmount(row);
    const priceLabel = review ? t("1순위 투찰가","First bid")
      : row.amountSource === "winnerBid" ? t("낙찰업체 투찰가","Winning bid") : "";
    const price = meta(priceLabel) + amount;
    const percent = rate == null ? missing : (review ? meta(label) : "") + rate + "%";
    const mobilePrice = price + (rate == null ? "" : meta(label+rate+"%"));
    const state = `<span class="state ${review?"review":row.status==="failed"?"unsold":"final"}">${status}</span>`;
    const info = meta(escape(row.bidNo) + (row.scope ? " · "+escape(row.scope) : ""));
    const location = flag+country;
    const dateLabel = row.scheduled ? t("예정일 ","Scheduled ") : "";
    const count = row.count == null ? missing : row.count+t("곳","");
    if (mobile.matches) return [dateLabel+stamp,state+"<br>"+flag+title+info,org,category,supplier,mobilePrice,count,url];
    return [location+meta(dateLabel+date), state+" "+title+info,org+meta(category),supplier,percent,price,count,url];
  }

  function results(rows) {
    const headers = spec ? t(["등록일","품명","수요기관","배정예산","의견 마감일","규격서"],["Posted","Product","Buyer","Budget","Deadline","File"])
      : mobile.matches ? t(["결과일","공고명","수요기관","분야","업체","금액","참가업체 수","원문"],["Date","Notice","Buyer","Field","Supplier","Price","Bidders","Link"])
      : t(["국가·일자","상태 · 공고명","수요기관 · 분야","업체","낙찰률","낙찰 금액","참가","원문"],["Country · Date","Status · Notice","Buyer · Field","Supplier","Rate","Award price","Bids","Link"]);
    const widths = spec ? [82,0,190,160,130,66] : [86,0,"15%","17%",78,172,58,56];
    const style = i => i === headers.length-1 ? "source" : spec ? (i===3 ? "number" : i===4 ? "deadline" : "") : ["","","","","number","number rate","number"][i];
    const start = mobile.matches ? 0 : page*10, end = Math.min(rows.length,(page+1)*10);
    const items = rows.slice(start,end).map(rowValues);
    const listing = $("listing");
    if (mobile.matches) {
      listing.innerHTML = items.map(c => `<div class="card"><button aria-expanded="false">
        <b>${c[1]}</b><span class="pair"><span>${c[spec?2:4]}</span><b>${c[spec?3:5]}</b></span></button>
        <div class="detail" hidden>${(spec?[0,4,5]:[2,0,3,6,7]).map(i =>
          `<div class="pair"><span>${headers[i]}</span><strong>${c[i]}</strong></div>`).join("")}</div></div>`).join("");
      listing.querySelectorAll(".card button").forEach(btn => btn.onclick = () => {
        const open = btn.nextElementSibling.hidden;
        listing.querySelectorAll(".card button").forEach(b => {
          b.nextElementSibling.hidden = !(b === btn && open);
          b.setAttribute("aria-expanded",String(!b.nextElementSibling.hidden));
        });
      });
    } else {
      listing.innerHTML = `<table><colgroup>${widths.map(w=>w?`<col style="width:${typeof w==="number"?w+"px":w}">`:"<col>").join("")}</colgroup>
        <thead><tr>${headers.map((v,i)=>`<th class="${style(i)}">${v}</th>`).join("")}</tr></thead>
        <tbody>${items.map(c=>"<tr>"+c.map((v,i)=>`<td class="${style(i)}">${v}</td>`).join("")+"</tr>").join("")}</tbody></table>`;
    }
    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = failed ? t("지금 자료를 불러오지 못했어요.\n잠시 뒤 다시 확인해 주세요.","Unable to load data.\nPlease try again later.")
        : spec ? t("지금 의견을 받는 장비 사전규격이 없어요.","No preliminary specifications are open for comments.")
        : period === 1 && !filters.some((v,i)=>v!==defaults[i]) && !$("query").value ? t("최근 30일 장비 낙찰 결과 없음","No equipment awards in the last 30 days")
        : t("선택한 조건에 일치하는 장비 결과가 없습니다.","No matching results.");
      if (!failed && !spec && (!period || filters.some((v,i)=>v!==defaults[i]) || $("query").value)) {
        const btn = document.createElement("button");
        btn.textContent = !period ? t("최근 30일로 보기","Show last 30 days") : t("조건 지우기","Clear filters");
        btn.onclick = () => {
          if (!period) period = 1;
          else { filters = [...defaults]; $("query").value = ""; }
          render();
        };
        empty.append(btn);
      }
      listing.append(empty);
      return;
    }
    const paging = document.createElement("div");
    paging.id = "paging";
    if (!mobile.matches) paging.innerHTML = `<span>${t(total(rows.length)+" 중 ","")}${start+1}-${end}${t(""," of "+rows.length)}</span>`;
    const buttons = document.createElement("div");
    function step(label,delta) {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.onclick = () => { page += delta; results(rows); };
      buttons.append(btn);
    }
    if (start) step(t("이전 10건","Previous 10"),-1);
    if (end < rows.length) step(mobile.matches ? t("더 보기","More")+` (${end}/${total(rows.length)})` : t("다음 10건","Next 10"),1);
    paging.append(buttons);
    if (buttons.childElementCount || !mobile.matches) listing.append(paging);
  }

  function choices(id,labels,active,change) {
    $(id).replaceChildren(...labels.map((label,i) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.setAttribute("aria-pressed",String(i===active));
      b.onclick = () => { change(i); render(); $(id).children[i].focus({preventScroll:true}); };
      return b;
    }));
  }

  function update() {
    page = 0;
    const awards = data.awards.filter(r=>matches(r,false));
    summary(awards);
    results(spec ? data.specs.filter(r=>matches(r,true)) : awards);
  }

  function render() {
    const small = mobile.matches;
    document.documentElement.lang = en ? "en":"ko";
    document.querySelectorAll("[data-ko][data-en]").forEach(el=>el.textContent=el.dataset[document.documentElement.lang]);
    document.querySelectorAll(".language-btn").forEach(b=>{
      const active = b.dataset.locale === document.documentElement.lang;
      b.classList.toggle("active",active);
      b.setAttribute("aria-pressed",String(active));
    });
    document.title = document.querySelector("#awards h2").textContent = t("장비 낙찰 결과","Award Results");
    $("subtitle").textContent = t((small?"":"반도체·디스플레이·TGV ")+"장비 공공구매, 누가 얼마에 낙찰받았나","Public equipment purchases, winners and rates");
    $("stamp").replaceChildren();
    $("stamp").append(t("자료 시점 ","Collected ")+(data.collected?.slice(small?5:0) || missing)+(small?"":t(" 수집","")));
    $("tabs").hidden = !data.specs.length;
    choices("period",periods(),period,i=>period=i);
    $("query").placeholder = t("공고명·기관·업체 검색","Search notices, buyers, winners");
    $("query").setAttribute("aria-label",$("query").placeholder);
    $("conditions").textContent = t("조건","Filters");
    $("done").textContent = t("적용","Apply");
    if (!small) $("sheet").close();
    (small ? $("sheet") : $("tools")).insertBefore($("filters"),small ? $("sheet").querySelector("form") : $("query"));
    const options = [spec ? fields().slice(0,3) : fields(),t(["대학","연구기관","공기업","기타"],["University","Research","Public enterprise","Other"]),
      t(["85% 미만","85~90%","90% 이상"],["Below 85%","85–90%","90% and up"]),
      t(["최종 낙찰","심사 중","유찰"],["Awarded","Under review","Unsuccessful"]),countryNames()];
    $("filters").replaceChildren(...t(["분야","수요기관","낙찰률","상태","국가"],["Field","Buyer","Rate","Status","Country"]).slice(0,spec?2:5).map((name,i)=>{
      const label = document.createElement("label"), select = document.createElement("select");
      label.append(name,select);
      [t("전체","All"),...options[i]].forEach((v,index)=>{
        if (i === 4 && countries[index] === "JP" && !data.awards.some(row=>row.country === "JP")) return;
        select.add(new Option(v));
      });
      select.selectedIndex = filters[i];
      label.classList.toggle("selected",!!filters[i]);
      select.onchange = () => {
        filters[i] = select.selectedIndex;
        label.classList.toggle("selected",!!filters[i]);
        update();
      };
      return label;
    }));
    const credit = t("자료 제공처는 나라장터, 중국 상무부 국제입찰망, 일본 정부조달포털입니다.","Sources include KONEPS, MOFCOM and Japan Procurement Portal.");
    $("notes").innerHTML = (small ? [t("낙찰률: 예정가격 대비 낙찰 금액 비율","Rate = winning price / estimated price"),credit,t("한 달 정리본(엑셀)은 크몽에서 볼 수 있어요.","Monthly Excel reports are available on Kmong.")]
      : [t("낙찰률은 예정가격 대비 낙찰 금액의 비율입니다.","The award rate is the winning price divided by the estimated price."),
        t("한 달 전체 정리본(엑셀 분야별 비교·다음 달 사전규격 목록)은 크몽에서 받아 볼 수 있어요.","Monthly Excel comparisons by field and next month’s preliminary specifications are available on Kmong."),credit]).join("<br>");
    $("notes").prepend(t("국내 유찰은 표시된 예정일, 그 외 국내는 개찰일, 중국은 공시일, 일본은 낙찰일 기준입니다. 평균은 최종 낙찰 중 해당 값이 공개된 건만 포함합니다. —는 미공개 또는 해당 없음입니다.", "Dates reflect Korean opening dates (scheduled where marked), Chinese publications and Japanese awards. Averages use published final values only."), document.createElement("br"));
    update();
  }

  document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>location.href="index.html#/"+b.dataset.tab);
  document.querySelectorAll(".language-btn").forEach(b=>b.onclick=()=>{
    en = b.dataset.locale === "en";
    try { localStorage.setItem("g2b-alert-locale",b.dataset.locale); } catch {}
    render();
  });
  $("conditions").onclick = ()=>$("sheet").showModal();
  $("query").oninput = update;
  mobile.onchange = render;
  try {
    en = localStorage.getItem("g2b-alert-locale")==="en";
    data.collected = localStorage.getItem(cacheKey);
  } catch {}
  fetch(source,{cache:"no-store"}).then(async response=>{
    if (!response.ok) throw Error();
    const payload = await response.json();
    if (!payload.collected || !Array.isArray(payload.awards) || !Array.isArray(payload.specs)) throw Error();
    for (const list of [payload.awards,payload.specs]) list.sort((a,b)=>b.date.localeCompare(a.date));
    data = payload;
    failed = !!data.failed;
    try { localStorage.setItem(cacheKey,data.collected); } catch {}
  }).catch(()=>{ failed = true; }).finally(render);
})();
