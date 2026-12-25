const levels = ['Beginner', 'Intermediate', 'Advanced', 'Challenge']
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'))

function makeQuestion(category, level, topic, variant, question, answer, distractors, explanation) {
  const options = [...new Set([answer, ...distractors].map(String))]
  if (options.length !== 4) throw new Error('Question options must be distinct')
  const shift = (variant + level) % 4
  const ordered = [...options.slice(shift), ...options.slice(0, shift)]
  return { id: category + '-graded-' + level + '-' + topic + '-' + variant, category, level: levels[level],
    topic, question, options: ordered, answer: ordered.indexOf(String(answer)), explanation }
}

function numberQuestion(add, topic, question, answer, explanation) {
  add(topic, question, answer, [answer + 1, answer + 3, answer + 7], explanation)
}

function quantitative(level, n, add) {
  const a = n + 10
  const number = (topic, question, answer, explanation) => numberQuestion(add, topic, question, answer, explanation)
  if (level === 0) {
    number('Percentages', `A class earns 20% of ${a * 10} available points. How many points is that?`, a * 2, `Multiply ${a * 10} by 0.2.`)
    number('Averages', `Find the mean of ${a}, ${a + 2}, and ${a + 4}.`, a + 2, 'The middle value is the mean of three equally spaced values.')
    number('Ratios', `Two amounts are in the ratio 2:3 and total ${a * 5}. Find the smaller amount.`, a * 2, 'Divide the total by five, then multiply by two.')
    number('Speed', `A cyclist travels ${a} km in 2 hours. What is the average speed in km/h?`, a / 2, 'Divide distance by time.')
    number('Profit', `A shop buys an item for ₹${a * 10} and sells it for ₹${a * 10 + 25}. Find the profit in rupees.`, 25, 'Subtract the cost from the selling price.')
  } else if (level === 1) {
    number('Discounts', `A ₹${a * 100} item is discounted by 15%. What is the sale price?`, a * 85, 'Multiply the marked price by 0.85.')
    number('Work rates', `One worker finishes a task in ${a * 2} days. How many days would two equally productive workers need?`, a, 'Two workers double the daily rate.')
    number('Simple interest', `Find the interest on ₹${a * 100} at 8% per year for 3 years, in rupees.`, a * 24, 'Use principal × 0.08 × 3.')
    number('Mixtures', `A mixture has ${a * 3} litres of water and ${a} litres of juice. How many litres is the mixture?`, a * 4, 'Add the component volumes.')
    number('Linear equations', `If 3x + ${a} = ${a + 3 * a}, what is x?`, a, 'Subtract the constant, then divide by three.')
  } else if (level === 2) {
    number('Compound growth', `A population of ${a * 100} grows 10% each year for 2 years. What is the final population?`, a * 121, 'Multiply by 1.1 twice.')
    number('Weighted means', `A test score of ${a} has weight 2 and a score of ${a + 6} has weight 1. What is the weighted mean?`, a + 2, 'Divide 2a + (a + 6) by three.')
    number('Probability', `A bag has ${a} red and ${a} blue balls. In a sample of ${a * 2} equally likely draws with replacement, how many red draws are expected?`, a, 'The probability of red is one half; multiply by the number of draws.')
    number('Relative speed', `Two trains approach each other at ${a} and ${a + 10} km/h. They are ${2 * a + 10} km apart. How many hours until they meet?`, 1, 'Add the speeds and divide the distance by the sum.')
    number('Successive changes', `A quantity starts at ${a * 100}, rises 20%, then falls 25%. What is the result?`, a * 90, 'Multiply by 1.2 and then by 0.75.')
  } else {
    number('Combinations', `A team of 3 is chosen from ${a} students. How many distinct teams are possible?`, a * (a - 1) * (a - 2) / 6, 'Choose three without regard to order: n(n−1)(n−2)/6.')
    number('Work rates', `A fills a tank in ${3 * a} hours and B in ${6 * a} hours. How many hours do they need together?`, 2 * a, 'Add the rates: 1/(3a) + 1/(6a) = 1/(2a), then invert.')
    number('Sequences', `A sequence has term n² + 3n. What is the ${ordinal(a)} term?`, a * a + 3 * a, 'Substitute the term index for n.')
    add('Probability', `A bag holds ${a} red and ${a} blue balls. Two are drawn without replacement. What is the probability both are red?`,
      `${a - 1}/${2 * (2 * a - 1)}`, ['1/4', '1/2', `${a}/${2 * a - 1}`], 'Multiply a/(2a) by (a−1)/(2a−1).')
    number('Linear equations', `Two numbers sum to ${a * 3} and differ by ${a}. What is the larger number?`, a * 2, 'Add the sum and difference, then divide by two.')
  }
}

function reasoning(level, n, add) {
  const a = n + 5
  const number = (topic, question, answer, explanation) => numberQuestion(add, topic, question, answer, explanation)
  const choice = (topic, q, answer, wrong, why) => add(topic, q, answer, wrong, why)
  const names = ['Mira', 'Arun', 'Leena', 'Dev', 'Nisha'][n % 5]
  if (level === 0) {
    number('Series', `Find the next term: ${a}, ${a + 3}, ${a + 6}, ${a + 9}, ?`, a + 12, 'Add three each time.')
    number('Ranking', `${names} is ${a}th from the top and 4th from the bottom. How many people are there?`, a + 3, 'Add both ranks and subtract one.')
    number('Directions', `A walker moves ${a} km east and 2 km west. How far east are they now?`, a - 2, 'Subtract the westward distance.')
    choice('Ordering', `In round ${n}, A finishes before B, and B before C. Who finishes first?`, 'A', ['B', 'C', 'Cannot be determined'], 'The order is A, B, C.')
    choice('Deduction', `Group ${n} contains only blue or green cards. A card is not blue. What color is it?`, 'Green', ['Blue', 'Red', 'Unknown'], 'The two stated colors exhaust the possibilities.')
  } else if (level === 1) {
    number('Series', `Find the next term: ${a}, ${a * 2}, ${a * 4}, ${a * 8}, ?`, a * 16, 'Each term doubles.')
    number('Ranking', `In a group of ${a + 8}, ${names} is 9th from the top. What is the rank from the bottom?`, a, 'Subtract the top rank from the total and add one.')
    number('Directions', `A walker goes ${a} km north, 3 km east, then ${a} km south. How far east are they?`, 3, 'North and south cancel.')
    choice('Syllogism', `In set ${n}, all roses are flowers and all flowers are plants. What follows?`, 'All roses are plants', ['All plants are roses', 'No roses are plants', 'All plants are flowers'], 'Set inclusion is transitive.')
    choice('Ordering', `For task ${n}, P is before Q, R is after Q, and S is before P. Which order is valid?`, 'S, P, Q, R', ['P, S, Q, R', 'S, Q, P, R', 'R, S, P, Q'], 'The constraints give S before P before Q before R.')
  } else if (level === 2) {
    number('Series', `Find the next term: ${a}, ${a + 2}, ${a + 6}, ${a + 12}, ?`, a + 20, 'The differences are 2, 4, 6, then 8.')
    number('Ranking', `A is ${a}th from the top. B is 3 places below A and 7th from the bottom. How many people are there?`, a + 9, 'B is a+3 from the top; add 7 and subtract one.')
    number('Directions', `A walker moves ${a} km north then 4 km south. How far north of the start are they?`, a - 4, 'Subtract the southward distance.')
    choice('Conditional logic', `Rule ${n}: if a report is approved, it is archived. It is not archived. What follows?`, 'It was not approved', ['It was approved', 'It was rejected', 'It was archived'], 'The contrapositive rules out approval; rejection is not guaranteed.')
    choice('Deduction', `In batch ${n}, some analysts are writers. All writers are readers. What follows?`, 'Some analysts are readers', ['All analysts are readers', 'No analysts are readers', 'All readers are writers'], 'The analysts who are writers must also be readers.')
  } else {
    number('Series', `Find the next term: ${a}, ${a + 1}, ${a + 4}, ${a + 9}, ${a + 16}, ?`, a + 25, 'Add successive squares: 1, 4, 9, 16, 25.')
    number('Ranking', `In a list of ${a + 15}, P is 5th from the top and Q is ${a + 5}th from the bottom. How many positions separate P and Q, excluding both?`, 5, 'Q is 11th from the top; positions 6 through 10 lie between them, giving 5.')
    number('Directions', `A walker goes ${a} km east, then 2 km west, then 3 km east. How far east of the start are they?`, a + 1, 'Compute a − 2 + 3.')
    choice('Conditional logic', `Rule set ${n}: P implies Q; Q implies R. R is false. Which statement must hold?`, 'P is false', ['P is true', 'Q is true', 'R is true'], 'Apply the contrapositive twice.')
    choice('Deduction', `Panel ${n} contains exactly one of A or B, and B implies C. C is false. What must be true?`, 'A is present', ['B is present', 'Neither is present', 'Both are present'], 'C false implies B absent, so A must be present.')
  }
}

const subjects = [
  ['The analyst', 'The analysts'], ['The researcher', 'The researchers'], ['The editor', 'The editors'],
  ['The student', 'The students'], ['The designer', 'The designers'], ['The reviewer', 'The reviewers'],
  ['The planner', 'The planners'], ['The instructor', 'The instructors'], ['The manager', 'The managers'],
  ['The candidate', 'The candidates'],
]
const contexts = [
  ['the survey', 'reviewed'], ['the proposal', 'discussed'], ['the schedule', 'updated'],
  ['the summary', 'prepared'], ['the report', 'checked'],
]

function verbal(level, n, add) {
  const [single, plural] = subjects[n % subjects.length]
  const [object, past] = contexts[Math.floor(n / subjects.length)]
  const choose = (topic, question, answer, wrong, why) => add(topic, question, answer, wrong, why)
  if (level === 0) {
    choose('Agreement', `Choose the correct word. ${single} ___ ready for ${object}.`, 'is', ['are', 'were', 'have'], 'A singular subject takes “is” in the present tense.')
    choose('Agreement', `Choose the correct word. ${plural} ___ ready for ${object}.`, 'are', ['is', 'was', 'has'], 'A plural subject takes “are” in the present tense.')
    choose('Articles', `${single} wrote ___ original note about ${object}. Choose the article.`, 'an', ['a', 'no', 'some'], '“Original” begins with a vowel sound.')
    choose('Prepositions', `${single} finished ${object} ___ Monday. Choose the preposition.`, 'on', ['at', 'in', 'by the'], 'Use “on” with a named day.')
    choose('Tense', `Choose the past-tense sentence about ${single.toLowerCase()} and ${object}.`, `${single} ${past} ${object}.`, [`${single} will ${past} ${object}.`, `${single} is ${past} ${object}.`, `${single} has ${object}.`], 'The regular past-tense verb is used in the first sentence.')
  } else if (level === 1) {
    choose('Agreement', `Each of ${plural.toLowerCase()} ___ prepared for ${object}.`, 'is', ['are', 'have', 'were'], '“Each” is singular here.')
    choose('Tense', `By tomorrow, ${single.toLowerCase()} ___ finished ${object}.`, 'will have', ['has', 'was', 'had been'], 'Future perfect describes completion by a future point.')
    choose('Concision', `Which sentence expresses the idea most concisely? ${single} ${past} ${object}.`, `${single} ${past} ${object}.`, [`${single} ${past} ${object} in the past previously.`, `${single} ${past} ${object} at this point in time now.`, `${single} ${past} ${object} in a manner that was a manner.`], 'Remove redundant phrases.')
    choose('Inference', `${single} ${past} ${object} before the meeting. The meeting started at noon. What must be true?`, 'The work finished before noon', ['The work began at noon', 'The meeting was cancelled', 'The work took an hour'], 'The work preceded the noon meeting.')
    choose('Connectors', `${single} ${past} ${object}, ___ the team could discuss it. Which connector expresses purpose?`, 'so that', ['although', 'unless', 'whereas'], '“So that” introduces a purpose.')
  } else if (level === 2) {
    choose('Conditionals', `If ${single.toLowerCase()} had more time to review ${object}, they ___ examine it again. Choose the best completion.`, 'would', ['will have', 'has', 'are'], 'A hypothetical present condition commonly takes “would” in the result.')
    choose('Inference', `Only people who reviewed ${object} may vote. ${single} voted. What follows?`, 'The person reviewed it', ['Everyone voted', 'The person chaired the meeting', 'Everyone reviewed it'], 'Voting requires having reviewed it.')
    choose('Agreement', `Neither ${single.toLowerCase()} nor the assistants ___ available to discuss ${object}.`, 'are', ['is', 'has', 'was'], 'With “neither … nor”, agreement commonly follows the nearer plural subject.')
    choose('Evidence', `${single} ${past} ${object} and saw that scores rose. Which claim needs more evidence?`, 'The review caused the rise', ['Scores rose', 'A review occurred', 'The reviewer observed the scores'], 'A sequence of events alone does not establish causation.')
    choose('Precision', `In ${single.toLowerCase()}'s report about ${object}, which phrase expresses uncertainty without overstating evidence?`, 'The results suggest a possible link', ['The results prove the only cause', 'The results guarantee the outcome', 'The results eliminate all doubt'], '“Suggest” and “possible” preserve uncertainty.')
  } else {
    choose('Argument', `${single} ${past} ${object} and recommends repeating the process because scores rose. Which fact most weakens the argument that the process caused the rise?`, 'A separate change occurred at the same time', ['Scores were recorded accurately', 'The process had a written schedule', 'The reviewer attended the meeting'], 'A simultaneous change provides an alternative explanation.')
    choose('Logic', `${single}'s note about ${object} says “Not every reviewer agreed.” Which statement is equivalent?`, 'At least one reviewer did not agree', ['No reviewer agreed', 'Every reviewer agreed', 'Exactly one reviewer agreed'], 'Negating a universal statement implies at least one exception.')
    choose('Scope', `${single} wrote about ${object} that “All reports reviewed on Monday were complete.” Which claim is unsupported?`, 'All reports on Tuesday were complete', ['Every Monday-reviewed report was complete', 'The statement concerns Monday reviews', 'The statement says nothing about Tuesday'], 'The scope is limited to Monday-reviewed reports.')
    choose('Assumption', `${single} ${past} ${object} and argues the process works for every team because it worked once. What assumption is required?`, 'The example represents other teams', ['The example occurred on Monday', 'Every team has the same name', 'The reviewer wrote a long report'], 'Generalizing from one case requires representativeness.')
    choose('Inference', `${single}'s policy for ${object} says “Approval is sufficient for publication.” Approval is absent. What can be concluded?`, 'Publication is not established', ['Publication is impossible', 'Publication occurred', 'Approval was granted'], 'A sufficient condition is not necessarily a necessary condition.')
  }
}

export function buildGradedBank() {
  const result = []
  for (const [category, generate] of [['quantitative', quantitative], ['reasoning', reasoning], ['verbal', verbal]]) {
    for (let level = 0; level < 4; level++) {
      for (let variant = 0; variant < 50; variant++) {
        let ordinal = 0
        const add = (topic, question, answer, wrong, why) =>
          result.push(makeQuestion(category, level, topic.replaceAll(' ', '-') + '-' + ordinal++, variant, question, answer, wrong, why))
        generate(level, variant, add)
      }
    }
  }
  return result
}
