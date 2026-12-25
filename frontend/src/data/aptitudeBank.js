import { buildGradedBank } from './gradedAptitudeBank.js'

// Original, parameterized practice exercises. All numeric answers are calculated
// from the same values used in each prompt.
function numeric(id, category, topic, question, answer, explanation) {
  const values = [answer, answer + 2, Math.max(0, answer - 3), answer + 7]
  const options = [...new Set(values)]
  while (options.length < 4) options.push(Math.max(...options) + 1)
  const rotation = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4
  const ordered = [...options.slice(rotation), ...options.slice(0, rotation)]
  return { id, category, topic, question, options: ordered.map(String), answer: ordered.indexOf(answer), explanation }
}

const verbal = [
  ['Grammar', 'Choose the correct sentence.', ['The list of items is complete.', 'The list of items are complete.', 'The list of items were complete now.', 'The list of items be complete.'], 0, 'The subject “list” is singular, so it takes “is”.'],
  ['Grammar', 'Choose the word that completes the sentence. Neither of the two proposals ___ ready.', ['are', 'is', 'be', 'have'], 1, '“Neither” takes a singular verb in this sentence.'],
  ['Vocabulary', 'Which word is closest in meaning to “concise”?', ['Brief', 'Confused', 'Gradual', 'Formal'], 0, 'Concise means brief and clear.'],
  ['Vocabulary', 'Which word is opposite in meaning to “scarce”?', ['Rare', 'Abundant', 'Limited', 'Costly'], 1, 'Abundant describes something available in large quantities.'],
  ['Sentence correction', 'Choose the correct phrase: She has worked here ___ three years.', ['since', 'during', 'for', 'from'], 2, 'Use “for” with a duration.'],
  ['Grammar', 'Choose the correct word: The engineers checked ___ calculations twice.', ['their', 'there', 'they’re', 'them'], 0, '“Their” is the possessive determiner.'],
  ['Vocabulary', 'Which word best describes a plan that can be put into practice?', ['Feasible', 'Invisible', 'Fragile', 'Vague'], 0, 'Feasible means practical or possible.'],
  ['Sentence correction', 'Choose the correct phrase: The report was sent ___ Monday.', ['at', 'on', 'in', 'by the'], 1, 'Use “on” with a day of the week.'],
  ['Grammar', 'Choose the correct sentence.', ['They have finished the test.', 'They has finished the test.', 'They have finish the test.', 'They is finishing the test.'], 0, 'The plural subject “they” takes “have”.'],
  ['Vocabulary', 'Which word is closest in meaning to “verify”?', ['Confirm', 'Forget', 'Delay', 'Replace'], 0, 'To verify is to confirm accuracy.'],
  ['Sentence correction', 'Choose the correct word: This solution is better ___ the previous one.', ['then', 'than', 'that', 'from'], 1, 'Use “than” after a comparative adjective.'],
  ['Grammar', 'Choose the correct article: She is ___ experienced developer.', ['a', 'an', 'the an', 'no'], 1, '“Experienced” begins with a vowel sound.'],
  ['Reading', 'A team tested three prototypes. Only the second met the target. Which conclusion follows?', ['All met the target.', 'The second met the target.', 'The first met the target.', 'None met the target.'], 1, 'The passage explicitly identifies the second prototype.'],
  ['Reading', 'A workshop begins at noon and ends two hours later. When does it end?', ['10 a.m.', 'Noon', '2 p.m.', '4 p.m.'], 2, 'Two hours after noon is 2 p.m.'],
  ['Vocabulary', 'Which word is closest in meaning to “prudent”?', ['Cautious', 'Reckless', 'Hasty', 'Noisy'], 0, 'Prudent means showing careful judgment.'],
  ['Grammar', 'Choose the correct word: If the build fails, we ___ the logs.', ['reviewed', 'will review', 'reviewing', 'has review'], 1, 'The first conditional commonly uses “will” in the result clause.'],
  ['Sentence correction', 'Choose the correct phrase: The team consists ___ four people.', ['in', 'from', 'of', 'with'], 2, 'The standard expression is “consists of”.'],
  ['Vocabulary', 'Which word means “to make something simpler”?', ['Simplify', 'Multiply', 'Conceal', 'Expand'], 0, 'Simplify means to make less complex.'],
  ['Reading', 'A study found a correlation between sleep and test scores. What is established?', ['Sleep necessarily causes higher scores.', 'The variables are associated.', 'Scores cause sleep.', 'There is no relationship.'], 1, 'Correlation indicates association without establishing causation.'],
  ['Grammar', 'Choose the correct word: Each of the candidates ___ a notebook.', ['have', 'has', 'having', 'are'], 1, '“Each” takes a singular verb.'],
  ['Sentence correction', 'Choose the correct word: The instructions were clear ___ everyone could follow them.', ['although', 'so', 'unless', 'while'], 1, '“So” introduces the result in this sentence.'],
  ['Vocabulary', 'Which word is opposite in meaning to “temporary”?', ['Brief', 'Permanent', 'Immediate', 'Recent'], 1, 'Permanent means lasting indefinitely.'],
]

const vocabulary = [
  ['abundant', 'plentiful'], ['accurate', 'correct'], ['adapt', 'adjust to new conditions'],
  ['ambiguous', 'open to more than one interpretation'], ['beneficial', 'helpful'],
  ['candid', 'frank and honest'], ['coherent', 'logically connected'], ['compel', 'force someone to act'],
  ['credible', 'believable'], ['defer', 'postpone'], ['diligent', 'careful and hardworking'],
  ['distinct', 'clearly different'], ['elaborate', 'explain in greater detail'], ['evident', 'clear to see'],
  ['explicit', 'stated directly'], ['fragile', 'easily broken'], ['genuine', 'authentic'],
  ['impartial', 'fair to all sides'], ['inevitable', 'certain to happen'], ['innovative', 'introducing new ideas'],
  ['logical', 'based on sound reasoning'], ['maintain', 'keep in good condition'], ['novel', 'new or original'],
  ['obscure', 'difficult to understand'], ['precise', 'exact'], ['reluctant', 'unwilling'],
  ['resilient', 'able to recover after difficulty'], ['scarce', 'in short supply'], ['subtle', 'not immediately obvious'],
  ['tangible', 'able to be perceived or touched'], ['unanimous', 'agreed by everyone'],
  ['vague', 'lacking clear details'], ['versatile', 'able to serve several purposes'],
  ['vital', 'extremely important'], ['wary', 'cautious'], ['yield', 'produce a result'],
]

function buildLegacyBank() {
  const bank = []
  for (let n = 1; n <= 50; n++) {
    const base = 80 + 20 * n
    const rate = 5 + (n % 6) * 5
    const cost = 100 + 10 * n
    const add = (category, topic, question, answer, explanation) =>
      bank.push(numeric(`${category}-${topic}-${n}-${bank.length}`, category, topic, question, answer, explanation))
    add('quantitative', 'Percentages', `What is ${rate}% of ${base}?`, base * rate / 100,
      `${base} × ${rate}/100 = ${base * rate / 100}.`)
    add('quantitative', 'Profit and loss', `An item costs ₹${cost} and sells for ₹${cost * 6 / 5}. What is the profit in rupees?`, cost / 5,
      `Subtract cost from selling price: ${cost * 6 / 5} − ${cost} = ${cost / 5}.`)
    const speed = 20 + n
    add('quantitative', 'Speed and distance', `A vehicle travels at ${speed} km/h for 3 hours. How many kilometres does it cover?`, speed * 3,
      `Distance = speed × time = ${speed} × 3 = ${speed * 3} km.`)
    const start = 10 + n
    add('quantitative', 'Averages', `What is the mean of ${start}, ${start + 4} and ${start + 8}?`, start + 4,
      `The sum is ${3 * start + 12}; divide by 3 to get ${start + 4}.`)
    add('quantitative', 'Ratio', `Two amounts are in the ratio 2:3 and total ${5 * n}. What is the smaller amount?`, 2 * n,
      `Five ratio parts total ${5 * n}; each part is ${n}. Two parts equal ${2 * n}.`)
    add('quantitative', 'Simple interest', `What is the simple interest on ₹${cost * 10} at 5% per year for 2 years?`, cost,
      `Interest = principal × rate × time = ${cost * 10} × 0.05 × 2 = ${cost}.`)
    add('quantitative', 'Time and work', `A team completes a task in ${n * 2} days at a constant rate. How many days would twice as many equally productive workers take?`, n,
      `Doubling the workforce halves the time: ${n * 2} ÷ 2 = ${n} days.`)
    add('reasoning', 'Number series', `Find the next number: ${n}, ${n + 3}, ${n + 6}, ${n + 9}, ?`, n + 12,
      'The series increases by 3 each time.')
    add('reasoning', 'Number series', `Find the next number: ${n}, ${n + 5}, ${n + 10}, ${n + 15}, ?`, n + 20,
      'The series increases by 5 each time.')
    add('reasoning', 'Ranking', `Mira is ${n} places from the top and 4 places from the bottom. How many people are in the ranking?`, n + 3,
      `Add the two ranks and subtract 1 to avoid counting Mira twice: ${n} + 4 − 1 = ${n + 3}.`)
    add('quantitative', 'Discounts', `A price of ₹${cost * 2} is reduced by 25%. What is the sale price?`, cost * 3 / 2,
      `The sale price is 75% of ${cost * 2}, or ${cost * 3 / 2}.`)
    const denominator = n + 2
    const fractions = [denominator, denominator + 1, denominator + 2, denominator + 3]
    const shift = n % 4
    const choices = [...fractions.slice(shift), ...fractions.slice(0, shift)]
    bank.push({
      id: `quantitative-probability-${n}`, category: 'quantitative', topic: 'Probability',
      question: `A bag holds 1 red ball and ${n + 1} blue balls. What is the probability of drawing the red ball at random?`,
      options: choices.map(value => `1/${value}`), answer: choices.indexOf(denominator),
      explanation: `There is 1 favorable outcome among ${denominator} equally likely balls, so the probability is 1/${denominator}.`,
    })
    add('reasoning', 'Directions', `A walker goes ${n + 2} km east and then 2 km west. How many kilometres east of the start are they?`, n,
      `Subtract the westward distance: ${n + 2} − 2 = ${n} km.`)
  }
  verbal.forEach(([topic, question, options, answer, explanation], index) => {
    const prompt = index === 0 ? 'Choose the sentence with correct agreement for the subject “list”.' :
      index === 8 ? 'Choose the sentence with correct agreement for the subject “they”.' : question
    bank.push({ id: `verbal-${index}`, category: 'verbal', topic, question: prompt, options, answer, explanation })
  })
  vocabulary.forEach(([word, meaning], index) => {
    const definitions = [meaning, ...[1, 7, 13].map(step => vocabulary[(index + step) % vocabulary.length][1])]
    const shift = index % 4
    const options = [...definitions.slice(shift), ...definitions.slice(0, shift)]
    bank.push({
      id: `verbal-vocabulary-${index}`, category: 'verbal', topic: 'Vocabulary',
      question: `What does “${word}” most nearly mean?`, options, answer: options.indexOf(meaning),
      explanation: `“${word}” means ${meaning}.`,
    })
  })
  return bank
}

export function buildAptitudeBank() {
  const existing = buildLegacyBank().map(question => ({ ...question, level: 'Beginner' }))
  const graded = buildGradedBank()
  return ['quantitative', 'reasoning', 'verbal'].flatMap(category => {
    const previous = existing.filter(question => question.category === category)
    const remaining = 1000 - previous.length
    const levels = ['Beginner', 'Intermediate', 'Advanced', 'Challenge']
    return levels.flatMap((level, index) => [
      ...(index === 0 ? previous : []),
      ...graded.filter(question => question.category === category && question.level === level)
        .slice(0, Math.floor(remaining / 4) + (index < remaining % 4 ? 1 : 0)),
    ])
  })
}
