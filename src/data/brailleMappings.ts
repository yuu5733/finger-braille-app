// 1. コアライブラリ (※ 無し)

// 2. 型定義 (Type Imports)
import type {
  BrailleData,
  BrailleColorType,
  brailleHex,
} from '../types/braille';

// 3. サードパーティライブラリ (※ 無し)

// 4. プロジェクト内のモジュール / エイリアスパス
import { hexToDots } from '../utils/hexToDots';
import { hexToBraille } from '../utils/hexToBraille';

// 5. 相対パスによるインポート (※ 無し)

// 6. スタイルシート / アセット
import {
  dakuonMap,
  handakuonMap,
  hiraganaTable,
  hiraganaKigouTable,
  kigouTable_yubitenjiChart,
  numberTable,
  alphabetTable,
  brailleCodes,
} from './table';

// ----------------------------------------------------------------------
// 1つの点字で表現できる基本となるキー（ひらがな、ひらがな用の記号）のマッピングの定義
// ----------------------------------------------------------------------

// {
//   あ: 0x01,
//   い: 0x03,
//   …
// }
// スプレッド構文を使って二つのテーブルを結合する（ゑを除く）
const hiraganaTableCopy = { ...hiraganaTable };
delete hiraganaTableCopy['ゑ'];

const hiraganaAndKigouTable = {
  ...hiraganaTableCopy,
  ...hiraganaKigouTable,
};

// hiraganaTableCopyをもとにhiraganaAndKigouMappingsを生成（タイピング用）
// オブジェクトをキーと値のペアの配列に変換する（Object.entries）
export const hiraganaAndKigouMappings: BrailleData[] = Object.entries(
  hiraganaAndKigouTable
).map(([character, hexCode]) => {
  return {
    character: character, // ひらがな
    dots: hexToDots(hexCode), // 点の配列
    brailleChar: hexToBraille(hexCode), // Unicode点字文字
  };
});

// hiraganaAndKigouMappingsから逆引きのマッピングを作成
export const brailleToCharacterMap: { [key: string]: string } = {};
hiraganaAndKigouMappings.forEach((mapping) => {
  if (mapping.brailleChar) {
    brailleToCharacterMap[mapping.brailleChar] = mapping.character;
  }
});

// 文字に特定の色をあてる文字の辞書
const specialColorMap: Record<string, BrailleColorType> = {
  ん: 'wagyou',
  っ: 'kigou',
  ー: 'kigou',
};

// 点字表用（清音のマッピング）
export const seionMappings: BrailleData[] = Object.entries(hiraganaTable).map(
  ([character, hexCode]) => {
    return {
      character: character, // ひらがな
      dots: hexToDots(hexCode), // 点の配列
      brailleChar: hexToBraille(hexCode), // Unicode点字文字
      colorType: specialColorMap[character],
    };
  }
);

const commentMapHiraganaKigou: Record<string, string> = {
  '。(終止符)':
    '指点字ではそんなに使わない\n話が終わったと明確に示したいときに使う',
  '？(疑問符)': '疑問はモダリティ（確信、推量、許可など）\nなので大事',
  '「 or つなぎ符': '話者を示すときに使う\n例）たなか「',
  通訳者引用符:
    '補足・状況説明\n誰に対しての質問なのか。相手の様子（笑っている）など',
  '「」(第一カギ)': '3, 6点で最初と最後をくくる',
  丸カッコ: '2, 3, 5, 6点で最初と最後をくくる',
};

// 点字表用（記号のマッピング［ひらがな用］）
export const hiraganaKigouMappings: BrailleData[] = Object.entries(
  kigouTable_yubitenjiChart
).map(([character, hexCode]) => {
  return {
    character: character, // 記号
    dots: hexToDots(hexCode), // 点の配列
    brailleChar: hexToBraille(hexCode), // Unicode点字文字
    comment: commentMapHiraganaKigou[character], // コメント（覚えやすくするため）
  };
});

// dakuonMap (か -> が) から逆引きマップ 濁音・半濁音データ(が -> か、ぽ -> ほ) を自動生成
const baseHiraganaMap: Record<string, string> = {
  ...Object.fromEntries(Object.entries(dakuonMap).map(([k, v]) => [v, k])),
  ...Object.fromEntries(Object.entries(handakuonMap).map(([k, v]) => [v, k])),
};

export const createDakuonData = (char: string): BrailleData => {
  const isHandakuon = ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'].includes(char);
  const fuKey = isHandakuon ? '半濁音符' : '濁音符';
  const fuHex = isHandakuon ? brailleCodes.handakuonFu : brailleCodes.dakuonFu;

  const baseChar = baseHiraganaMap[char] || char;
  const baseHex = hiraganaTable[baseChar] ?? 0x00;

  const subCells = [
    {
      character: fuKey,
      brailleChar: hexToBraille(fuHex),
      dots: hexToDots(fuHex),
    },
    {
      character: baseChar,
      brailleChar: hexToBraille(baseHex),
      dots: hexToDots(baseHex),
    },
  ];

  return {
    character: char,
    subCells,
    columnSpan: subCells.length,
    comment: `「${fuKey} ＋ ${baseChar}」`,
  };
};

// 濁音リスト（が〜ぼ。ゔを除く）
export const dakuonList = Object.values(dakuonMap).filter(
  (char) => char !== 'ゔ'
);

// 半濁音リスト（ぱ〜ぽ）
export const handakuonList = Object.values(handakuonMap);

export const dakuonMappings: BrailleData[] = dakuonList.map((char) =>
  createDakuonData(char)
);
export const handakuonMappings: BrailleData[] = handakuonList.map((char) =>
  createDakuonData(char)
);

// --- 拗音・拗濁音・拗半濁音データの自動生成関数 ---
const youonBaseHiraganaMap: Record<string, string> = {
  // 拗音
  きゃ: 'か',
  きゅ: 'く',
  きょ: 'こ',
  しゃ: 'さ',
  しゅ: 'す',
  しょ: 'そ',
  ちゃ: 'た',
  ちゅ: 'つ',
  ちょ: 'と',
  にゃ: 'な',
  にゅ: 'ぬ',
  にょ: 'の',
  ひゃ: 'は',
  ひゅ: 'ふ',
  ひょ: 'ほ',
  みゃ: 'ま',
  みゅ: 'む',
  みょ: 'も',
  りゃ: 'ら',
  りゅ: 'る',
  りょ: 'ろ',
  // 拗濁音
  ぎゃ: 'か',
  ぎゅ: 'く',
  ぎょ: 'こ',
  じゃ: 'さ',
  じゅ: 'す',
  じょ: 'そ',
  ぢゃ: 'た',
  ぢゅ: 'つ',
  ぢょ: 'と',
  びゃ: 'は',
  びゅ: 'ふ',
  びょ: 'ほ',
  // 拗半濁音
  ぴゃ: 'は',
  ぴゅ: 'ふ',
  ぴょ: 'ほ',
};

const youdakuonSet = new Set([
  'ぎゃ',
  'ぎゅ',
  'ぎょ',
  'じゃ',
  'じゅ',
  'じょ',
  'ぢゃ',
  'ぢゅ',
  'ぢょ',
  'びゃ',
  'びゅ',
  'びょ',
]);
const youhandakuonSet = new Set(['ぴゃ', 'ぴゅ', 'ぴょ']);

export const createYouonData = (char: string): BrailleData => {
  let fuKey = '拗音符';
  let fuHex = brailleCodes.youonFu;

  if (youdakuonSet.has(char)) {
    fuKey = '拗濁音符';
    fuHex = brailleCodes.youdakuonFu;
  } else if (youhandakuonSet.has(char)) {
    fuKey = '拗半濁音符';
    fuHex = brailleCodes.youhandakuonFu;
  }

  const baseChar = youonBaseHiraganaMap[char] || char;
  const baseHex = hiraganaTable[baseChar] ?? 0x00;

  const subCells = [
    {
      character: fuKey,
      brailleChar: hexToBraille(fuHex),
      dots: hexToDots(fuHex),
    },
    {
      character: baseChar,
      brailleChar: hexToBraille(baseHex),
      dots: hexToDots(baseHex),
    },
  ];

  return {
    character: char,
    subCells,
    columnSpan: subCells.length,
    comment: `「${fuKey} ＋ ${baseChar}」`,
  };
};

export const youonList = [
  'きゃ',
  'きゅ',
  'きょ',
  'しゃ',
  'しゅ',
  'しょ',
  'ちゃ',
  'ちゅ',
  'ちょ',
  'にゃ',
  'にゅ',
  'にょ',
  'ひゃ',
  'ひゅ',
  'ひょ',
  'みゃ',
  'みゅ',
  'みょ',
  'りゃ',
  'りゅ',
  'りょ',
];
export const youdakuonList = [
  'ぎゃ',
  'ぎゅ',
  'ぎょ',
  'じゃ',
  'じゅ',
  'じょ',
  'ぢゃ',
  'ぢゅ',
  'ぢょ',
  'びゃ',
  'びゅ',
  'びょ',
];
export const youhandakuonList = ['ぴゃ', 'ぴゅ', 'ぴょ'];

export const youonMappings: BrailleData[] = youonList.map((char) =>
  createYouonData(char)
);
export const youdakuonMappings: BrailleData[] = youdakuonList.map((char) =>
  createYouonData(char)
);
export const youhandakuonMappings: BrailleData[] = youhandakuonList.map(
  (char) => createYouonData(char)
);

// --- 数字関連 ---
const numberTableWithSuFu = {
  // 数字符を先頭に追加（キーは識別のために '数符' とする）
  数符: brailleCodes.suFu,
  // 元の数字テーブルを展開
  ...numberTable,
  つなぎ符: brailleCodes.tsunagiFu,
  '小数点(.)': 0x02,
  '位取り点(,)': 0x04,
  // 'ｱﾎﾟｽﾄﾛﾌｨ(\')': 0x04,
} satisfies Record<string, brailleHex>;

// 文字（または数字）ごとのコメント（語呂合わせなど）を定義する辞書
const commentMapSuuji: Record<string, string> = {
  数符: '次に来る文字が、数字であることを示す\n数字が続く場合は、打たなくて良い',
  '小数点(.)': '促音の「っ」に同じ。\n例）たいおんが(間)[数符] 36.5ど',
  つなぎ符:
    '数字の後に、あ行・ら行が続く時に使用\n例）[数符] 50 [つなぎ符] えん',
  '位取り点(,)':
    '万(千)を使うので、基本的に使わない\n[数符] 1まん [数符] 5000にん',
  // 'ｱﾎﾟｽﾄﾛﾌｨ(\')': '位取り点と同じ。あまり使わない\n例）聞こえた通り「90ねん」。「\'90」としない',

  '1': 'ひらがなの「あ」に同じ\n【ゴロ】い(1)「あ」いあ！',
  '2': 'ひらがなの「い」に同じ\n【ゴロ】に(2)「い」にい',
  '3': 'ひらがなの「う」に同じ\n【ゴロ】さん(3)「う」',
  '4': 'ひらがなの「る」に同じ\n【ゴロ】し(4)「る」',
  '5': 'ひらがなの「ら」に同じ\n【ゴロ】コ(5)ー「ラ」',
  '6': 'ひらがなの「え」に同じ\n【ゴロ】ろく(6)「え」ん',
  '7': 'ひらがなの「れ」に同じ\n【ゴロ】な(7)「れ」',
  '8': 'ひらがなの「り」に同じ\n【ゴロ】は(8)「り」',
  '9': 'ひらがなの「お」に同じ\n【ゴロ】ク(9)「オ」カード',
  '0': 'ひらがなの「ろ」に同じ\n【ゴロ】ぜ「ろ」',
};

// 点字表用（数字用の記号のマッピング）
export const numberMappings: BrailleData[] = Object.entries(
  numberTableWithSuFu
).map(([character, hexCode]) => {
  return {
    character: character, // 数符、数字
    dots: hexToDots(hexCode), // 点の配列
    brailleChar: hexToBraille(hexCode), // Unicode点字文字
    comment: commentMapSuuji[character], // コメント（覚えやすくするため）
  };
});

const commentMapAlphabet: Record<string, string> = {
  外字符: '次に来る文字が、\nアルファベットであることを示す',
  つなぎ符: '複合語で用いる\n例）[外字符] SNS [つなぎ符] うんよう',
  大文字符:
    '大文字だと示す。指点字では使わないことも多い。\n2回使うとすべて大文字　例) [外][大][大]NHK',
  '外字引用符(開)':
    '外国語の文を引用するときなどに使う\n[外引開]nothing about us without us[外引閉]',
  '外字引用符(閉)':
    '外国語の文を引用するときなどに使う\n[外引開]Life is a daring adventure.[外引閉]',

  a: 'ひらがなの「あ」に同じ。\n数字の「1」と同じ',
  b: 'ひらがなの「い」に同じ。\n数字の「2」と同じ',
  c: 'ひらがなの「う」に同じ。\n数字の「3」と同じ',
  d: 'ひらがなの「る」に同じ。\n数字の「4」と同じ',
  e: 'ひらがなの「ら」に同じ。\n数字の「5」と同じ',

  f: 'ひらがなの「え」に同じ。\n数字の「6」と同じ',
  g: 'ひらがなの「れ」に同じ。\n数字の「7」と同じ',
  h: 'ひらがなの「り」に同じ。\n数字の「8」と同じ',
  i: 'ひらがなの「お」に同じ。\n数字の「9」と同じ',
  j: 'ひらがなの「ろ」に同じ。\n数字の「0」と同じ',

  k: 'ひらがなの「な」に同じ。\n「1」(=a) に3点。',
  l: 'ひらがなの「に」に同じ。\n「2」(=b) に3点。',
  m: 'ひらがなの「ぬ」に同じ。\n「3」(=c) に3点。',
  n: 'ひらがなの「つ」に同じ。\n「4」(=d) に3点。',
  o: 'ひらがなの「た」に同じ。\n「5」(=e) に3点。',

  p: 'ひらがなの「ね」に同じ。\n「6」(=f) に3点。',
  q: 'ひらがなの「て」に同じ。\n「7」(=g) に3点。',
  r: 'ひらがなの「ち」に同じ。\n「8」(=h) に3点。',
  s: 'ひらがなの「の」に同じ。\n「9」(=i) に3点。',
  t: 'ひらがなの「と」に同じ。\n「0」(=j) に3点。',

  u: 'ひらがなの「は」に同じ。\n「1」(=a) に3と6の点。',
  v: 'ひらがなの「ひ」に同じ。\n「2」(=b) に3と6の点。',
  w: '特殊。ひらがなの「そ」に同じ。\n「J」に6の点。',
  x: 'ひらがなの「ふ」に同じ。\n「3」(=c) に3と6の点。',
  y: 'ひらがなの「む」に同じ。\n「4」(=d) に3と6の点。',
  z: 'ひらがなの「ま」に同じ。\n「5」(=e) に3と6の点。',
};

const alphabetTableWithGaijiFu = {
  // 外字符を先頭に追加（キーは識別のために '外字符' とする）
  外字符: brailleCodes.gaijiFu,
  大文字符: brailleCodes.ohmojiFu,
  つなぎ符: brailleCodes.tsunagiFu,
  '外字引用符(開)': brailleCodes.gaijiinyoFu_kaishi,
  '外字引用符(閉)': brailleCodes.gaijiinyoFu_owari,
  // 元の数字テーブルを展開
  ...alphabetTable, //
};

// 点字表用（外字用の記号のマッピング）
export const alphabetMappings: BrailleData[] = Object.entries(
  alphabetTableWithGaijiFu
).map(([character, hexCode]) => {
  return {
    character: character, // 英語
    dots: hexToDots(hexCode), // 点の配列
    brailleChar: hexToBraille(hexCode), // Unicode点字文字
    comment: commentMapAlphabet[character], // コメント（覚えやすくするため）
  };
});

// --- 略語・外来語データの自動生成関連 ---

// ひらがなテーブルのHEXコードから文字を逆引きするマップを作成
const hexToHiraganaMap: Record<number, string> = Object.fromEntries(
  Object.entries(hiraganaTable).map(([char, hex]) => [hex, char])
);

/**
 * アルファベットの文字列から、対応する点字のひらがな読みを自動生成する関数
 */
export const generateRyakugoComment = (word: string): string => {
  const hiraganaStr = word
    .split('')
    .map((char) => {
      const lowerChar = char.toLowerCase();
      const hexCode = alphabetTable[lowerChar];
      return hexCode !== undefined ? hexToHiraganaMap[hexCode] || char : char;
    })
    .join('');

  return `ひらがなでは「${hiraganaStr}」`;
};

/**
 * 略語の文字列（例: "ATM", "JR"）から、外字符＋各文字の点字データを自動生成する
 */
export const createRyakugoData = (
  word: string,
  customComment?: string
): BrailleData => {
  // 1. 先頭に外字符を追加
  const subCells = [
    {
      character: '外字符',
      brailleChar: hexToBraille(brailleCodes.gaijiFu),
      dots: hexToDots(brailleCodes.gaijiFu),
    },
    // 2. 文字列の各文字をアルファベットテーブルから変換
    ...word.split('').map((char) => {
      const lowerChar = char.toLowerCase();
      const hexCode = alphabetTable[lowerChar] ?? 0x00;
      return {
        character: char,
        brailleChar: hexToBraille(hexCode),
        dots: hexToDots(hexCode),
      };
    }),
  ];

  // コメントが指定されていない場合は自動生成関数を使用
  const comment = customComment || generateRyakugoComment(word);

  return {
    character: word,
    subCells,
    columnSpan: subCells.length,
    comment,
  };
};

interface RyakugoItem {
  word: string;
  comment?: string; // 省略可能（省略時は自動生成）
}

// よく使う略語の一覧（コメントは、省略可能）
const ryakugoList: Set<RyakugoItem> = new Set([
  // 特によく使う
  { word: 'JR' },
  { word: 'ATM' },
  { word: 'NHK' },
  { word: 'AI' },
  { word: 'QR' },
  // IT
  { word: 'SNS' },
  { word: 'IT' },
  { word: 'URL' },
  { word: 'HP' },
  //{ word: 'Wi-Fi' },
  // 移動、乗り物
  { word: 'ETC' },
  { word: 'IC' },
  { word: 'GPS' },
  // 広報
  { word: 'PR' },
  { word: 'CM' },
  // 小物
  { word: 'CD' },
  { word: 'DVD' },
  // 医療
  { word: 'AED' },
  { word: 'CT' },
  { word: 'MRI' },
  // 障害
  //{ word: 'LiD/APD', comment: 'におる[4,5,6]点やあねる' },
  //{ word: 'ASD' },
  //{ word: 'ADHD' },
]);

// 各略語ごとに独立した行（category）としてデータを生成する
export const ryakugoMappings: BrailleData[] = Array.from(ryakugoList, (item) =>
  createRyakugoData(item.word, item.comment)
);

// --- 特殊音 ---
// 特殊音の構成情報を定義する型
interface SpecialBrailleConfig {
  fuKey: string; // 例: '疑問符', '濁音符', '拗音符' など
  fuHex: brailleHex; // 対応する点字コードのHEX
  baseChar: string; // ベースとなる文字
}

// 特殊音の文字をキーにした設定マップ（オブジェクト）
export const specialHiraganaMap: Record<string, SpecialBrailleConfig> = {
  // w系特殊音（疑問符 [2,6] ＋ 母音）
  うぃ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'い' },
  うぇ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'え' },
  うぉ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'お' },

  // kw系特殊音（疑問符 [2,6] ＋ か行）
  くぁ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'か' },
  くぃ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'き' },
  くぇ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'け' },
  くぉ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'こ' },

  // gw系特殊音（句点 [2,5,6] ＋ か行）
  ぐぁ: { fuKey: '句点', fuHex: 0x32, baseChar: 'か' },
  ぐぃ: { fuKey: '句点', fuHex: 0x32, baseChar: 'き' },
  ぐぇ: { fuKey: '句点', fuHex: 0x32, baseChar: 'け' },
  ぐぉ: { fuKey: '句点', fuHex: 0x32, baseChar: 'こ' },

  // tw系特殊音（疑問符 [2,6] ＋ た行）
  つぁ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'た' },
  つぃ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'ち' },
  つぇ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'て' },
  つぉ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'と' },

  // f系特殊音（疑問符 [2,6] ＋ は行）
  ふぁ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'は' },
  ふぃ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'ひ' },
  ふぇ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'へ' },
  ふぉ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'ほ' },

  // v系特殊音、有声唇摩擦音（濁音符）
  ゔ: { fuKey: '濁音符', fuHex: brailleCodes.dakuonFu, baseChar: 'う' },
  // v系特殊音、有声唇摩擦音（句点 [2,5,6] ＋ あ行）
  ゔぁ: { fuKey: '句点', fuHex: 0x32, baseChar: 'あ' },
  ゔぃ: { fuKey: '句点', fuHex: 0x32, baseChar: 'い' },
  ゔぇ: { fuKey: '句点', fuHex: 0x32, baseChar: 'え' },
  ゔぉ: { fuKey: '句点', fuHex: 0x32, baseChar: 'お' },

  // ye系特殊音（拗音符 ＋ エ段）
  いぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'え' },
  きぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'け' },
  しぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'せ' },
  じぇ: { fuKey: '拗濁音符', fuHex: brailleCodes.youdakuonFu, baseChar: 'せ' },
  ちぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'て' },
  にぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'ね' },
  ひぇ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'へ' },

  // swi、thi系特殊。音子音の取り替えなど
  すぃ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'し' },
  てぃ: { fuKey: '拗音符', fuHex: brailleCodes.youonFu, baseChar: 'ち' },
  ずぃ: { fuKey: '拗濁音符', fuHex: brailleCodes.youdakuonFu, baseChar: 'し' },
  でぃ: { fuKey: '拗濁音符', fuHex: brailleCodes.youdakuonFu, baseChar: 'ち' },

  // twu系特殊音（疑問符 [2,6] ＋ つ）
  とぅ: { fuKey: '疑問符', fuHex: 0x22, baseChar: 'つ' },
  どぅ: { fuKey: '句点', fuHex: 0x32, baseChar: 'つ' },

  // thu、fyu、fyo、dhu、系特殊音
  てゅ: {
    fuKey: '拗半濁音符',
    fuHex: brailleCodes.youhandakuonFu,
    baseChar: 'つ',
  },
  ふゅ: {
    fuKey: '拗半濁音符',
    fuHex: brailleCodes.youhandakuonFu,
    baseChar: 'ゆ',
  },
  ふょ: {
    fuKey: '拗半濁音符',
    fuHex: brailleCodes.youhandakuonFu,
    baseChar: 'よ',
  },
  でゅ: { fuKey: '[4,5,6点]', fuHex: 0x38, baseChar: 'つ' },
  ぶゅ: { fuKey: '[4,5,6点]', fuHex: 0x38, baseChar: 'ゆ' },
  ぶょ: { fuKey: '[4,5,6点]', fuHex: 0x38, baseChar: 'よ' },
};

// 特殊音の配列
// ['うぃ', 'うぇ', 'うぉ', 'くぁ', 'くぃ', ...]
export const specialPatterns = Object.keys(specialHiraganaMap);

export const createSpecialData = (char: string): BrailleData => {
  const config = specialHiraganaMap[char];

  // 定義されていない場合は通常の文字として処理
  if (!config) {
    const baseHex = hiraganaTable[char] ?? 0x00;
    return {
      character: char,
      brailleChar: hexToBraille(baseHex),
      dots: hexToDots(baseHex),
    };
  }

  const { fuKey, fuHex, baseChar } = config;
  const baseHex = hiraganaTable[baseChar] ?? 0x00;

  const subCells = [
    {
      character: fuKey,
      brailleChar: hexToBraille(fuHex),
      dots: hexToDots(fuHex),
    },
    {
      character: baseChar,
      brailleChar: hexToBraille(baseHex),
      dots: hexToDots(baseHex),
    },
  ];

  return {
    character: char,
    subCells,
    columnSpan: subCells.length,
    comment: `「${fuKey} ＋ ${baseChar}」`,
  };
};

// 一覧リストとマッピングの生成
const specialList = Object.keys(specialHiraganaMap);

export const specialMappings: BrailleData[] = specialList.map((char) =>
  createSpecialData(char)
);

// ----------------------------------------------------------------------
// 各種 Map
// ----------------------------------------------------------------------
// 指点字表用に独立した Map を作成する
// Map {
//   'あ' => { character: 'あ', dots: [1], brailleChar: '⠁' },
//   'い' => { character: 'い', dots: [1, 2], brailleChar: '⠃' },
//   'う' => { character: 'う', dots: [1, 4], brailleChar: '⠉' },
//   // ...
// }
export const seionMap = new Map(
  seionMappings.map((data) => [data.character, data])
);
export const kigouMap = new Map(
  hiraganaKigouMappings.map((data) => [data.character, data])
);
export const numberMap = new Map(
  numberMappings.map((data) => [data.character, data])
);
export const alphabetMap = new Map(
  alphabetMappings.map((data) => [data.character, data])
);
export const specialMap = new Map(
  specialMappings.map((data) => [data.character, data])
);

export const dakuonAndHandakuonMap = new Map(
  [...dakuonMappings, ...handakuonMappings].map((data) => [
    data.character,
    data,
  ])
);

export const youonMap = new Map(
  [...youonMappings, ...youdakuonMappings, ...youhandakuonMappings].map(
    (data) => [data.character, data]
  )
);
