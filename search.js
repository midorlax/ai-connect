/**
 * 社員検索処理（ここだけ後からAI検索に差し替えやすい）
 *
 * 今はキーワード一致のシンプル検索です。
 * 将来は searchExperts の中身を意味検索に変更できます。
 */

const STOP_WORDS = new Set([
  "例",
  "について",
  "詳しい",
  "人",
  "探しています",
  "探してます",
  "探したい",
  "教えて",
  "ください",
  "です",
  "ます",
  "業務",
  "困った",
  "困っています",
  "こと",
  "もの",
  "ため",
  "さん",
  "社員",
  "経験者",
  "相談",
  "詳しい人",
  "知りたい",
]);

function extractKeywords(text) {
  const source = String(text || "");
  const englishWords = source.match(/[A-Za-z0-9][A-Za-z0-9./+-]*/g) || [];
  const japaneseWords = source
    .split(
      /について|として|という|など|から|まで|より|[A-Za-z0-9./+-]+|[のはがをにでともへや、。,.!！?？\s]+/
    )
    .map((word) => word.trim())
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));

  return [...new Set([...englishWords, ...japaneseWords])];
}

function countMatches(haystack, keyword) {
  const lowerHaystack = haystack.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  if (!lowerHaystack.includes(lowerKeyword)) {
    return 0;
  }
  return 1;
}

/**
 * @param {string} query ユーザー入力
 * @param {Array<object>} employees CSVから読み込んだ社員一覧
 * @returns {Array<object>} 関連性が高い順に最大3件
 */
function searchExperts(query, employees) {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) {
    return [];
  }

  const ranked = employees
    .map((employee) => {
      const searchable = [
        employee.experience,
        employee.skills,
        employee.self_introduction,
      ]
        .join(" ")
        .toLowerCase();

      const matchedKeywords = keywords.filter(
        (keyword) => countMatches(searchable, keyword) > 0
      );

      const matchRate = matchedKeywords.length / keywords.length;
      const score = Math.round(matchRate * 100);

      return {
        employee,
        matchedKeywords,
        score,
      };
    })
    .filter((item) => item.matchedKeywords.length > 0)
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.matchedKeywords.length - a.matchedKeywords.length;
    })
    .slice(0, 3);

  return ranked.map((item) => {
    const keywordText = item.matchedKeywords
      .map((keyword) => `『${keyword}』`)
      .join("、");

    return {
      ...item.employee,
      matchScore: item.score,
      reason: `入力された${keywordText}と、${item.employee.name}さんの経験が一致しています。`,
    };
  });
}
