/**
 * サイト設定（必要に応じて編集してください）
 */
const SITE_CONFIG = {
  // YouTube Data API v3 キー（任意）
  // 設定すると、YouTubeのタイトル・投稿日・サムネイルを公式APIからより確実に取得できます。
  // 空欄のままでも、oEmbed やメタ情報から自動取得を試みます。
  youtubeApiKey: "",

  // CORS制限のあるサイト（ニコニコ動画・YouTube投稿日・一般サイト）から
  // ブラウザ上でメタデータを取得するためのプロキシURL候補
  corsProxyUrls: [
    "https://api.allorigins.win/raw?url=",
    "https://corsproxy.io/?url="
  ],

  // 取得したタイトル・日付・サムネイル情報のブラウザキャッシュ時間（時間）
  // 0 にすると毎回新しく取得します。
  cacheHours: 24
};

/**
 * 動画サムネイル・ギャラリー データファイル
 * ------------------------------------------------------------
 * 【各項目の説明】
 * - url         : 動画ページのURL（YouTube / ニコニコ動画 / Vimeo / その他）。
 *                 ※ 互換性のため従来の customUrl や id だけの指定にも対応しています。
 * - customImage : 自分で用意したサムネイル画像のパス（例: "images/thumb01.png"）。
 *                 指定されている場合は URL 先からの自動取得より最優先で表示します。
 *                 空欄 "" の場合、URL 先からサムネイルを自動取得します。
 * - title       : 動画タイトル。空欄 "" の場合は URL 先から自動取得します。
 *                 手動で文字を入力した場合は、入力したタイトルが優先されます。
 * - date        : 投稿日。空欄 "" の場合は URL 先から自動取得します。
 *                 手動で文字を入力した場合は、入力した日付が優先されます。
 * - memo        : 制作メモ（任意。空欄 "" の場合はモーダルに表示されません）
 * - genres      : ジャンル（配列・任意）。複数指定できます（例: ["山城", "城郭"]）。
 *                 空配列 [] や項目自体を省略してもエラーにならず正常に表示されます。
 * - id          : （任意）YouTube の動画IDを直接書く場合に使用します。url がある場合は省略可能です。
 */

const VIDEOS = [
  {
    url: "https://youtu.be/WP1gSyxQh1A",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭", "山城","滋賀県"],
    memo: "【初投稿】（滋賀県彦根市）荒神山に存在する日夏城について、縄張りを用いて解説する。"
  },
  {
    url: "https://youtu.be/vu_qdgSWfmg",
    customImage: "",
    title: "",
    date: "",
    genres: ["山城","城郭","滋賀県"],
    memo: "（滋賀県彦根市）石田三成の居城として有名な佐和山城。そこに瓦を探し求めて踏査する。"
  },
  {
    url: "https://youtu.be/DkpJGfAXPFc",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭", "山城","滋賀県","GIS"],
    memo: "（滋賀県彦根市）日夏城をCS立体図という視点から捉えなおし、解説する。"
  },
  {
    url: "https://youtu.be/CohRW0gLDIE",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭","岐阜県"],
    memo: "（岐阜県大垣市）大垣城の城下町をぶらぶら歩きながら、水害、街道、外堀などの様々な視点から探索する。"
  },
  {
    url: "https://youtu.be/jmQnnQEUTo0",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭","岐阜県","歴史"],
    memo: "（岐阜県大垣市）大地震、関ケ原の戦い、天守の建築などに至るまで、大垣城の全ての歴史を解説する。"
  },
  {
    url: "https://youtu.be/k4V9hZE2qqA",
    customImage: "",
    title: "",
    date: "",
    genres: ["自転車旅","城郭","滋賀県"],
    memo: "（滋賀県彦根市・長浜市・高島市・大津市）日本最大の湖「琵琶湖」を自転車で一周しながら、城巡りに挑戦する。"
  },
  {
    url: "https://youtu.be/IpfLG39QMWk",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭","滋賀県"],
    memo: "（滋賀県彦根市）彦根城に存在する「謎の石材」。これをホラー番組風に紹介する。果たしてあなたはいくつ見つけられるか。"
  },
  {
    url: "https://youtu.be/FKRkGPcgA7E",
    customImage: "",
    title: "",
    date: "",
    genres: ["陶磁器","岡山県"],
    memo: "（岡山県備前市）"
  },
 {
    url: "https://youtu.be/UGxiGfO3RbI",
    customImage: "",
    title: "",
    date: "",
    genres: ["古墳","奈良県"],
    memo: "（奈良県）"
  },
  {
    url: "https://youtu.be/3bshHkM8siI",
    customImage: "",
    title: "",
    date: "",
    genres: ["自然地形","滋賀県"],
    memo: "(滋賀県多賀町)日本最大の洞窟「河内の風穴」に潜入する。河内の風穴の歴史や地理、周辺洞窟で出土した遺物などを解説する"
  },
  {
    url: "https://youtu.be/2DTBgBJK2YY",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭","滋賀県"],
    memo: "（滋賀県彦根市）"
  },
  {
    url: "",
    customImage: "images/SnapShot(19).jpg",
    title: "膳所城（未投稿）",
    date: "",
    genres: ["未投稿"],
    memo: "（滋賀県大津市）"
  },
  {
    url: "",
    customImage: "images/SnapShot(44).jpg",
    title: "秋田城・多賀城（未投稿）",
    date: "",
    genres: ["未投稿","東北旅行"],
    memo: "（秋田県秋田市・宮城県多賀城市）"
  },
  {
    url: "",
    customImage: "images/SnapShot(49).jpg",
    title: "北陸ライド５日目（未投稿）",
    date: "",
    genres: ["未投稿","北陸ライド"],
    memo: "（）"
  },
  {
    url: "",
    customImage: "images/SnapShot(61).jpg",
    title: "北陸ライド４日目（未投稿）",
    date: "",
    genres: ["未投稿","北陸ライド"],
    memo: "（）"
  },
  {
    url: "",
    customImage: "images/SnapShot(54).jpg",
    title: "北陸ライド３日目（未投稿）",
    date: "",
    genres: ["未投稿","北陸ライド"],
    memo: "（）"
  },
  {
    url: "",
    customImage: "images/SnapShot(58).jpg",
    title: "北陸ライド２日目（未投稿）",
    date: "",
    genres: ["未投稿","北陸ライド"],
    memo: "（）"
  },
  {
    url: "",
    customImage: "images/SnapShot(59).jpg",
    title: "北陸ライド１日目（未投稿）",
    date: "",
    genres: ["未投稿","北陸ライド"],
    memo: "（）"
  },
  {
    url: "",
    customImage: "images/SnapShot(55).jpg",
    title: "男鬼入谷城（未投稿）",
    date: "",
    genres: ["未投稿"],
    memo: "（）次の次に作る予定"
  },
  {
    url: "",
    customImage: "images/SnapShot(67).jpg",
    title: "甲賀忍者の城（未投稿）",
    date: "",
    genres: ["未投稿"],
    memo: "（）"
  },
  {
    url: "https://youtu.be/vAaG1M131Cw",
    customImage: "",
    title: "",
    date: "",
    genres: ["考古学解説"],
    memo: "（）"
  }
];
