// 系統固定版本號（由系統維護，非使用者填寫）
export const SYSTEM_VERSION = "2026/10/05 版本";

// 發包目的選項 (表單按鈕、摘要標籤、A4 表頭共用)
// label：按鈕與表頭簡稱；hint：補充說明 (顯示於標的性質列)；nature：標的性質說明
// cycleLabel：項序 2 週期名稱 (場地外租為向廠商收取租金，故為收款週期)
export const PURPOSE_OPTIONS = {
  asset:   { label: '維護特定標的', hint: '固定資產',     nature: '固定資產設備全責保養', cycleLabel: '付款週期' },
  service: { label: '一般勞務',     hint: '如清潔、專利', nature: '一般勞務承攬',         cycleLabel: '付款週期' },
  rental:  { label: '場地外租',     hint: '如攤商、機台', nature: '校內場地外租經營',     cycleLabel: '收款週期' },
};

// 取得發包目的設定 (未知值回退為維護特定標的)
export const getPurpose = (purposeType) => PURPOSE_OPTIONS[purposeType] || PURPOSE_OPTIONS.asset;

// 初始空白資料 (新建案件時清空為此狀態)
export const INITIAL_FORM_DATA = {
  // 基本公文資訊 (空白待填)
  projectName: "",
  department: "",
  outsourceType: "renew", // 預設續外包重新發包
  purposeType: "asset",   // 預設維護特定標的
  fillDate: "",

  // 共同項目 1~7
  item1_time_checked: true,
  item1_delay_reason: "", // 若未符合則必須填寫延遲原因
  
  item2_payment_checked: true,
  item3_legal_letter_checked: true,
  item4_legal_opinion_checked: true,
  item5_contract_checked: true,
  
  // 固定資產建檔證明 (資產類為必填，預設提供一筆空白欄位供填寫)
  item6_asset_checked: true,
  item6_assets: [
    { no: "", value: "" }
  ],
  
  item7_safety_checked: true,

  // 獨立/專屬項目
  // 外包期間
  item9_checked: true,

  // 外包到期提示單 (續外包必選)
  item10_checked: true,

  // 現狀外包單價 (續外包必選)
  item11_checked: true,

  // 擬外包資料 (單選：預設與前案一致)
  item12_type: "same",

  // 保固證明 (綁定資產類；非資產類直接隱藏掠過)
  item13_checked: true,

  // 報價單
  item14_annual_fee: "",
  item14_ratio: "",
  item14_renew_type: "same",
  item14_diff_reason: "",

  // 其他事項 (預設不勾選、空白)
  item15_enabled: false,
  item15_notes: "",

  // 經辦人員 (空白待填)
  operator: ""
};

// 預設範本一：首次外包 + 維護特定標的 (資產類)
export const PRESET_INITIAL_ASSET = {
  projectName: "新建置精密質譜儀設備全責維護保養案",
  department: "研發處檢驗中心",
  outsourceType: "initial",
  purposeType: "asset",
  fillDate: "2026-10-05",

  item1_time_checked: true,
  item1_delay_reason: "",
  item2_payment_checked: true,
  item3_legal_letter_checked: true,
  item4_legal_opinion_checked: true,
  item5_contract_checked: true,
  item6_asset_checked: true,
  item6_assets: [
    { no: "E90123", value: "2,500,000" }
  ],
  item7_safety_checked: true,

  item9_checked: true,
  item10_checked: false,
  item11_checked: false,
  item12_type: "same",
  item13_checked: true, // 資產類首次外包需保固證明
  item14_annual_fee: "312,500",
  item14_ratio: "12.5%", // 312,500 / 2,500,000 = 12.5%
  item14_renew_type: "same",
  item14_diff_reason: "",
  
  item15_enabled: true,
  item15_notes: "本案為原廠新購設備保固屆滿後之首度外包維護案，維護費用率為 12.5%，符合資產折舊維護標準。",

  operator: "張廷甄"
};

// 預設範本二：續外包重新發包 + 維護特定標的（參考公文範本範例）
export const PRESET_RENEW_ASSET = {
  projectName: "校園核心網路骨幹設備維護續約案",
  department: "圖書資訊處",
  outsourceType: "renew",
  purposeType: "asset",
  fillDate: "2026-03-16",

  item1_time_checked: true,
  item1_delay_reason: "",
  item2_payment_checked: true,
  item3_legal_letter_checked: true,
  item4_legal_opinion_checked: true,
  item5_contract_checked: true,
  item6_asset_checked: true,
  item6_assets: [
    { no: "H402V0", value: "1,420,000" },
    { no: "K40261", value: "285,200" }
  ],
  item7_safety_checked: true,

  item9_checked: true,
  item10_checked: true,
  item11_checked: true,
  item12_type: "same",
  item13_checked: false,
  item14_annual_fee: "352,800",
  item14_ratio: "20.7%", // 352,800 / 1,705,200 = 20.6896... -> 20.7%
  item14_renew_type: "diff",
  item14_diff_reason: "因原廠零組件調漲及通膨調整，經議價後符合市場行情合理漲幅。",
  
  item15_enabled: true,
  item15_notes: "廠商因回饋老客戶，故於此次維護 保養續約提出贈送 2027 年 1 月 18 日至 2027 年 1 月 31 日無償保養。新合約起算日期更改為 2027/2/1 至 2030/1/31 日止。",

  operator: "張廷甄"
};

// 預設範本三：純勞務外包（環境清潔或駐點人力）
export const PRESET_LABOR = {
  projectName: "全校辦公大樓清潔與行政勞務承攬案",
  department: "總務處保管事務組",
  outsourceType: "renew",
  purposeType: "service",
  fillDate: "2026-10-05",

  item1_time_checked: true,
  item1_delay_reason: "",
  item2_payment_checked: true,
  item3_legal_letter_checked: true,
  item4_legal_opinion_checked: true,
  item5_contract_checked: true,
  item6_asset_checked: false,
  item6_assets: [],
  item7_safety_checked: true,

  item9_checked: true,
  item10_checked: true,
  item11_checked: true,
  item12_type: "same",
  item13_checked: false,
  item14_annual_fee: "",
  item14_ratio: "",
  item14_renew_type: "same",
  item14_diff_reason: "",
  
  item15_enabled: false, // 純勞務預設無其他補充事項，PDF 直接隱藏掠過
  item15_notes: "",

  operator: "李專員"
};
