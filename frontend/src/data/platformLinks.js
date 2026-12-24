const leetCode = {
  'pair-target-indices': 'two-sum',
  'best-single-trade': 'best-time-to-buy-and-sell-stock',
  'balanced-symbols': 'valid-parentheses',
  'longest-distinct-segment': 'longest-substring-without-repeating-characters',
  'first-sorted-match': 'find-first-and-last-position-of-element-in-sorted-array',
  'maximum-segment-sum': 'maximum-subarray',
  'rotate-sequence-right': 'rotate-array',
  'normalized-palindrome': 'valid-palindrome',
  'product-except-position': 'product-of-array-except-self',
  'minimum-coin-count': 'coin-change',
  'staircase-ways': 'climbing-stairs',
  'island-count': 'number-of-islands',
  'top-k-frequency': 'top-k-frequent-elements',
  'next-greater-values': 'next-greater-element-i',
  'shortest-cover-window': 'minimum-window-substring',
  'merge-sorted-streams': 'merge-sorted-array',
  'longest-common-start': 'longest-common-prefix',
  'anagram-family-count': 'group-anagrams',
  'grid-shortest-route': 'shortest-path-in-binary-matrix',
  'minimum-room-count': 'meeting-rooms-ii',
  'daily-price-span': 'online-stock-span',
  'bracket-maximum-depth': 'maximum-nesting-depth-of-the-parentheses',
  'count-target-segments': 'subarray-sum-equals-k',
  'kth-largest-value': 'kth-largest-element-in-an-array',
  'unique-difference-pairs': 'k-diff-pairs-in-an-array',
  'first-missing-positive': 'first-missing-positive',
  'longest-shared-subsequence': 'longest-common-subsequence',
  'sliding-window-maximum': 'sliding-window-maximum',
  'range-totals': 'range-sum-query-immutable',
  'rising-streak': 'longest-continuous-increasing-subsequence',
  'run-compression': 'string-compression',
  'matrix-transpose': 'transpose-matrix',
  'binary-ones': 'number-of-1-bits',
  'sorted-intersection': 'intersection-of-two-arrays',
  'interval-union': 'merge-intervals',
  'shortest-network-path': 'network-delay-time',
  'inversion-total': 'count-of-smaller-numbers-after-self',
  'sequence-climb': 'longest-increasing-subsequence',
  'edit-steps': 'edit-distance',
  'minimum-jumps': 'jump-game-ii',
  'subarray-divisibility': 'subarray-sums-divisible-by-k',
  'grid-path-count': 'unique-paths-ii',
  'task-order': 'course-schedule-ii',
}

const gfg = {
  'pair-target-indices': 'key-pair5616/1',
  'best-single-trade': 'buy-stock-2/1',
  'minimum-coin-count': 'number-of-coins1824/1',
  'island-count': 'find-the-number-of-islands/1',
  'top-k-frequency': 'top-k-frequent-elements-in-array/1',
  'next-greater-values': 'next-larger-element-1587115620/1',
  'daily-price-span': 'stock-span-problem-1587115621/1',
  'kth-largest-value': 'kth-largest-element5034/1',
  'matrix-transpose': 'transpose-of-matrix-1587115621/1',
  'sorted-intersection': 'intersection-of-two-sorted-array-1587115620/1',
  'edit-steps': 'edit-distance3702/1',
  'subarray-divisibility': 'sub-array-sum-divisible-by-k2617/1',
  'grid-path-count': 'unique-paths-in-a-grid--170647/1',
  'task-order': 'course-schedule-i/1',
}

const codeforces = {
  'range-totals': '474/B',
  'shortest-cover-window': '279/B',
}
const codechef = { 'digit-mirror-sum': 'FLOW006' }

function searchUrl(query) {
  return 'https://www.google.com/search?q=' + encodeURIComponent(query)
}

export function platformOptions(question) {
  const { slug, title } = question
  const searchTerm = leetCode[slug]?.replaceAll('-', ' ') || title
  return [
    { name: 'LeetCode', url: leetCode[slug] ? 'https://leetcode.com/problems/' + leetCode[slug] + '/' : 'https://leetcode.com/problemset/?search=' + encodeURIComponent(title), search: !leetCode[slug] },
    { name: 'GeeksforGeeks', url: gfg[slug] ? 'https://www.geeksforgeeks.org/problems/' + gfg[slug] : searchUrl('site:geeksforgeeks.org/problems ' + searchTerm), search: !gfg[slug] },
    { name: 'Codeforces', url: codeforces[slug] ? 'https://codeforces.com/problemset/problem/' + codeforces[slug] : searchUrl('site:codeforces.com/problemset/problem ' + searchTerm), search: !codeforces[slug] },
    { name: 'CodeChef', url: codechef[slug] ? 'https://www.codechef.com/problems/' + codechef[slug] : searchUrl('site:codechef.com/problems ' + searchTerm), search: !codechef[slug] },
  ]
}
