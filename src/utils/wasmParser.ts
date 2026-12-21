import { Predictor } from '../../pkg/momors_wasm';

import type {
  BrailleData,
  SubCellData,
  BrailleCode,
  brailleHex,
} from '../types/braille';

import { hexToDots } from './hexToDots';
import { hexToBraille } from './hexToBraille';
import { hiraganaTable, alphabetTable, brailleCodes } from '../data/table';
import {
  createDakuonData,
  createYouonData,
  createSpecialData,
  dakuonList,
  handakuonList,
  youonList,
  youdakuonList,
  youhandakuonList,
  specialPatterns,
} from '../data/brailleMappings';

// スラッシュや括弧などの記号用マップ
const symbolBrailleMap: Record<string, { hex: brailleHex; dots: BrailleCode }> =
  {
    // 【アルファベットの符号】
    // アクセント符：アキュート・アクセント（´）、グレイヴ・アクセント（`）
    '´': { hex: 0x08, dots: [4] },
    '`': { hex: 0x08, dots: [4] },
    ',': { hex: 0x02, dots: [2] },
    ';': { hex: 0x06, dots: [2, 3] },
    ':': { hex: 0x12, dots: [2, 5] },
    // ".": { hex: 0x32, dots: [2, 5, 6] },
    '!': { hex: 0x16, dots: [2, 3, 5] },
    '?': { hex: 0x26, dots: [2, 3, 6] },
    // アポストロフィ
    "'": { hex: 0x04, dots: [3] },
    _: { hex: 0x24, dots: [3, 6] },
    '(': { hex: 0x36, dots: [2, 3, 5, 6] },
    ')': { hex: 0x36, dots: [2, 3, 5, 6] },

    // 【日本語の符号】
    '。': { hex: 0x32, dots: [2, 5, 6] },
    '？': { hex: 0x26, dots: [2, 3, 6] },
    '！': { hex: 0x16, dots: [2, 3, 5] },
    // "、": { hex: 0x30, dots: [5, 6] },
    // "・": { hex: 0x10, dots: [5] },
    '「': { hex: 0x24, dots: [3, 6] },
    '」': { hex: 0x24, dots: [3, 6] },
    '（': { hex: 0x36, dots: [2, 3, 5, 6] },
    '）': { hex: 0x36, dots: [2, 3, 5, 6] },
  };

const A_AND_RA_GYO = new Set([
  ...['あ', 'い', 'う', 'え', 'お'],
  ...['ら', 'り', 'る', 'れ', 'ろ'],
]);

export function parseTextToBrailleCells(
  predictor: Predictor,
  input: string
): { kana: string; brailleCells: BrailleData[] } {
  const predResult = predictor.predict(input);
  try {
    const kanaEiSuu = predResult.kana.replace(/[\u30a1-\u30f6]/g, (match) =>
      String.fromCharCode(match.charCodeAt(0) - 0x60)
    );

    const results: BrailleData[] = [];
    let i = 0;

    while (i < kanaEiSuu.length) {
      const char = kanaEiSuu[i];

      // 1. スペースや読点の処理
      if (char === ' ' || char === ' ' || char === '、' || char === '､') {
        results.push({
          character: '␣（間）',
          subCells: [
            {
              character: ' ',
              brailleChar: '⠀',
              dots: [],
            },
          ],
        });
        i++;
        continue;
      }

      // 2. 連続するアルファベット（英単語）の処理
      if (/[a-zA-Z]/.test(char)) {
        let alphaWord = '';
        let j = i;
        while (j < kanaEiSuu.length && /[a-zA-Z]/.test(kanaEiSuu[j])) {
          alphaWord += kanaEiSuu[j];
          j++;
        }

        // 外字符 ＋ 各アルファベットのサブセルを生成
        const subCells: SubCellData[] = [
          {
            character: '外字符',
            brailleChar: hexToBraille(brailleCodes.gaijiFu),
            dots: hexToDots(brailleCodes.gaijiFu),
            colorType: 'kigou',
          },
          ...alphaWord.split('').map((c) => {
            const lower = c.toLowerCase();
            const hex = alphabetTable[lower] ?? 0x00;
            return {
              character: c,
              brailleChar: hexToBraille(hex),
              dots: hexToDots(hex),
              colorType: 'alphabet',
            } satisfies SubCellData;
          }),
        ];

        results.push({
          character: alphaWord,
          subCells,
          columnSpan: subCells.length,
          comment: `英語・外来語: ${alphaWord}`,
        });

        i = j;
        continue;
      }

      // 2.5. 連続する数字の処理
      // 2.5. 連続する数字の処理
      if (/[0-9]/.test(char)) {
        let numWord = '';
        let j = i;
        while (j < kanaEiSuu.length && /[0-9]/.test(kanaEiSuu[j])) {
          numWord += kanaEiSuu[j];
          j++;
        }

        // 数符 ＋ 各数字のサブセルを生成（点字の数字1〜9,0は a〜j に対応）
        const subCells: SubCellData[] = [
          {
            character: '数符',
            brailleChar: hexToBraille(brailleCodes.suFu),
            dots: hexToDots(brailleCodes.suFu),
            colorType: 'number',
          },
          ...numWord.split('').map((c) => {
            const mapChar =
              c === '0' ? 'j' : String.fromCharCode(96 + parseInt(c, 10));
            const hex = alphabetTable[mapChar] ?? 0x00;
            return {
              character: c,
              brailleChar: hexToBraille(hex),
              dots: hexToDots(hex),
              colorType: 'number',
            } satisfies SubCellData;
          }),
        ];

        results.push({
          character: numWord,
          subCells,
          columnSpan: subCells.length,
          comment: `数字: ${numWord}`,
        });

        // 数字の直後にあ行・ら行が続く場合は独立したセルとしてつなぎ符 [3,6] を追加
        const nextChar = kanaEiSuu[j];
        if (nextChar && A_AND_RA_GYO.has(nextChar)) {
          results.push({
            character: 'つなぎ符',
            brailleChar: hexToBraille(brailleCodes.tsunagiFu),
            dots: hexToDots(brailleCodes.tsunagiFu),
            colorType: 'kigou',
            comment: '数字の後にあ行・ら行が続くためつなぎ符を挿入',
          });
        }

        i = j;
        continue;
      }

      // 3. 記号（スラッシュ、括弧など）の処理
      if (symbolBrailleMap[char]) {
        const sym = symbolBrailleMap[char];
        results.push({
          character: char,
          subCells: [
            {
              character: char,
              brailleChar: hexToBraille(sym.hex),
              dots: sym.dots as any,
            },
          ],
        });
        i++;
        continue;
      }

      // 4. 2文字のパターン（拗音・特殊音）をチェック
      let matched = false;
      if (i + 1 < kanaEiSuu.length) {
        const twoChars = kanaEiSuu.slice(i, i + 2);

        // 4-A. 拗音の判定と処理
        if (
          youonList.includes(twoChars) ||
          youdakuonList.includes(twoChars) ||
          youhandakuonList.includes(twoChars)
        ) {
          results.push(createYouonData(twoChars));
          i += 2;
          matched = true;
          continue;
        }

        // 4-B. 特殊音の判定と処理
        if (specialPatterns.includes(twoChars)) {
          results.push(createSpecialData(twoChars));
          i += 2;
          matched = true;
          continue;
        }
      }

      if (matched) continue;

      // 5. 1文字の濁音・半濁音をチェック
      if (dakuonList.includes(char) || handakuonList.includes(char)) {
        results.push(createDakuonData(char));
        i++;
        continue;
      }

      // 6. 通常の清音・記号などの処理
      const hexCode = hiraganaTable[char];
      if (hexCode !== undefined) {
        results.push({
          character: char,
          subCells: [
            {
              character: char,
              brailleChar: hexToBraille(hexCode),
              dots: hexToDots(hexCode),
            },
          ],
        });
      } else {
        results.push({
          character: char,
          subCells: [
            {
              character: char,
              brailleChar: '',
              dots: [],
            },
          ],
        });
      }
      i++;
    }

    return {
      kana: kanaEiSuu,
      brailleCells: results,
    };
  } finally {
    predResult.free();
  }
}
