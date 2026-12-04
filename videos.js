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
    genres: ["山城", "城郭"],
    memo: "URLのみを指定したパターンです。サムネイル・タイトル・投稿日をすべてURL先から自動取得します。"
  },
  {
    url: "https://youtu.be/vu_qdgSWfmg",
    customImage: "",
    title: "",
    date: "",
    genres: ["山城"],
    memo: "自分でアップロードした画像（customImage）を優先しつつ、タイトルと投稿日はニコニコ動画のURL先から自動取得するパターンです。"
  },
  {
    url: "https://youtu.be/DkpJGfAXPFc",
    customImage: "",
    title: "",
    date: "",
    genres: ["城郭", "歴史"],
    memo: "短縮URL（youtu.be）からの自動取得テスト。動画IDを自動抽出して高解像度サムネイルとタイトル・投稿日を取得します。"
  },
  {
    url: "https://youtu.be/CohRW0gLDIE",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "YouTube動画でも customImage を指定すればローカル画像が最優先で表示され、タイトル・日付だけ自動取得されます。"
  },
  {
    url: "https://youtu.be/jmQnnQEUTo0",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "ニコニコ動画のURLのみを指定したパターン。サムネイル・タイトル・投稿日をURL先から自動取得します。"
  },
  {
    url: "https://youtu.be/k4V9hZE2qqA",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "maxresdefault.jpg が存在しない古い動画で、自動的に hqdefault.jpg へフォールバックする確認用です。"
  },
  {
    url: "https://youtu.be/IpfLG39QMWk",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "URLを指定せず、ローカル画像とタイトル・日付を直接管理するパターンです。「動画を見る」ボタンは非表示になります。"
  },
  {
    url: "https://youtu.be/FKRkGPcgA7E",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "title や date を手動で入力しておくと、URL先の情報より手動入力が優先されます。"
  },
 {
    url: "https://youtu.be/UGxiGfO3RbI",
    customImage: "",
    title: "",
    date: "",
    genres: [],
    memo: "title や date を手動で入力しておくと、URL先の情報より手動入力が優先されます。"
  },
  {
    url: "https://youtu.be/3bshHkM8siI",
    customImage: "",
    title: "",
    date: "",
    memo: "title や date を手動で入力しておくと、URL先の情報より手動入力が優先されます。"
  },
  {
    url: "https://youtu.be/2DTBgBJK2YY",
    customImage: "",
    title: "",
    date: "",
    memo: "title や date を手動で入力しておくと、URL先の情報より手動入力が優先されます。"
  }
];
