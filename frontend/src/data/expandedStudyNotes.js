// Original explanations and worked examples.
const chapters = {
  dbms: [
    ['Attribute closure', 'The closure X+ contains all attributes implied by X under the given functional dependencies. Repeatedly apply dependencies until no attribute can be added.', 'For A → B and B → C, the closure of A is {A,B,C}.', 'Can A determine C?', 'Yes, by transitivity.'],
    ['Isolation anomalies', 'Concurrent transactions can observe different data depending on isolation. A nonrepeatable read occurs when a row read twice changes between reads.', 'A balance read as 100 and later as 120 within one transaction illustrates a nonrepeatable read.', 'What changes between the two reads?', 'The value of an existing row.'],
  ],
  'operating-systems': [
    ['Round-robin scheduling', 'Round robin gives each ready task a time slice. Unfinished tasks return to the ready queue, allowing interactive tasks to make progress.', 'With quantum 2, tasks A=3 and B=2 run A for 2, B for 2, then A for 1.', 'What does the quantum control?', 'The maximum duration of one turn before preemption.'],
    ['Virtual address translation', 'A virtual address contains a page number and offset. A page table maps the page number to a physical frame while the offset stays unchanged.', 'With 4 KiB pages, address 4100 has page number 1 and offset 4.', 'How many offset bits are needed for 4 KiB?', 'Twelve bits.'],
  ],
  'computer-networks': [
    ['Transmission delay', 'Transmission delay is packet length in bits divided by link rate in bits per second. Propagation delay depends on distance and signal speed.', 'A 12,000-bit packet on a 10 Mb/s link takes 1.2 ms to transmit.', 'Does doubling distance double transmission delay?', 'No. It affects propagation delay.'],
    ['Subnet boundaries', 'A subnet mask separates network bits from host bits. Addresses in the same subnet share the network prefix.', 'A /24 network beginning 192.0.2.0 spans 192.0.2.0 through 192.0.2.255.', 'How many addresses are in a /25 block?', '128.'],
  ],
  sql: [
    ['Window frames', 'Window functions calculate values across related rows while retaining each row. A frame specifies the subset used for an aggregate at each row.', 'SUM(amount) OVER (PARTITION BY customer_id ORDER BY order_date ROWS UNBOUNDED PRECEDING) computes a running total.', 'Does a window aggregate collapse rows?', 'No. Each input row remains in the result.'],
    ['Anti-joins', 'An anti-join returns rows without a match in another relation. NOT EXISTS expresses this directly and avoids the null behavior of NOT IN.', 'SELECT c.id FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);', 'What does the query return?', 'Customers without matching orders.'],
  ],
  'machine-learning': [
    ['Learning curves', 'A learning curve compares training and validation performance as training data grows. A large gap can indicate overfitting.', 'If training accuracy is 99% and validation accuracy is 72%, inspect model complexity and data leakage.', 'What can more data help with?', 'It can reduce variance when the model is overfitting.'],
    ['Threshold selection', 'A classifier can turn a probability into a label using a threshold. Changing the threshold trades precision against recall.', 'Lowering a fraud threshold flags more transactions and may increase false positives.', 'Should thresholds always be 0.5?', 'No. Choose based on validation results and error costs.'],
  ],
  'artificial-intelligence': [
    ['Search frontiers', 'A search frontier contains generated states awaiting expansion. Breadth-first search uses a queue; uniform-cost search prioritizes accumulated cost.', 'For equal edge costs, breadth-first search finds a path with the fewest edges.', 'When can the cheapest path use more edges?', 'When edge costs differ.'],
    ['Decision making under uncertainty', 'Expected utility combines the probability of each outcome with its value. Compare actions by summing probability times utility.', 'An action with utility 10 at probability 0.6 and 0 otherwise has expected utility 6.', 'What assumptions matter?', 'The estimated probabilities and utilities.'],
  ],
  'data-structures': [
    ['Heap operations', 'A binary heap is a complete tree with a heap-order property. Insertion and removal of the root restore the property by moving along a path.', 'In a min-heap, inserting 2 below a parent 5 can swap them.', 'What is root removal complexity?', 'O(log n) for a binary heap.'],
    ['Hash table load', 'The load factor is the number of stored entries divided by bucket count. Higher load can increase collisions depending on the collision strategy.', '75 entries in 100 buckets give a load factor of 0.75.', 'Why resize a table?', 'To manage load and maintain efficient operations.'],
  ],
  oop: [
    ['Composition', 'Composition builds behavior by combining objects. A class delegates a task to a collaborator, making it possible to replace that collaborator.', 'A report generator can use a formatter object for either HTML or text output.', 'What does delegation mean?', 'Passing responsibility for a task to another object.'],
    ['Polymorphism', 'Polymorphism allows code to use a common interface while different implementations supply behavior.', 'A shape interface can expose area(), implemented differently by circles and rectangles.', 'What can callers depend on?', 'The interface contract.'],
  ],
  python: [
    ['Iterators and generators', 'An iterator yields values one at a time. A generator function uses yield to suspend execution and retain its state.', 'A generator yielding squares can process a long sequence without storing every square.', 'What does next() do?', 'It requests the next value from an iterator.'],
    ['Mutable defaults', 'Default arguments are evaluated when a function is defined. A mutable default can therefore be shared across calls.', 'Use items=None and create a new list inside the function when items is None.', 'Why can a default list be surprising?', 'Later calls can observe changes made by earlier calls.'],
  ],
  java: [
    ['Collection contracts', 'A List preserves order and permits duplicates. A Set represents distinct elements according to its equality rules.', 'Use a HashSet to count distinct course codes.', 'Must a HashSet preserve insertion order?', 'No. LinkedHashSet provides insertion order.'],
    ['Streams', 'A stream describes a pipeline of operations on a data source. Intermediate operations are lazy; a terminal operation triggers processing.', 'A filter followed by count() counts only elements passing the predicate.', 'Can a consumed stream be reused?', 'No. Create another stream from the source.'],
  ],
  cpp: [
    ['Value and reference', 'A value parameter creates a separate object. A reference parameter aliases an existing object and can avoid a copy.', 'Pass const std::string& to read a string without copying it.', 'Can a non-const reference modify the original?', 'Yes.'],
    ['RAII', 'Resource acquisition is initialization ties resource lifetime to an object. Destructors release owned resources when the object leaves scope.', 'A std::unique_ptr releases its owned allocation when destroyed.', 'What does unique ownership prevent?', 'Two unique_ptr objects owning the same allocation.'],
  ],
  architecture: [
    ['Cache locality', 'Temporal locality means recently used data may be used again. Spatial locality means nearby addresses may be accessed soon.', 'Scanning a contiguous array often benefits from cache lines.', 'Which locality does a sequential scan exploit?', 'Spatial locality.'],
    ['Pipeline stalls', 'A processor pipeline overlaps instruction stages. A dependency may force a stall until a required value is available.', 'An instruction using a just-loaded register may wait for the load.', 'What can forwarding help with?', 'Providing a produced value to a later stage sooner.'],
  ],
  'software-engineering': [
    ['Acceptance criteria', 'Acceptance criteria describe observable conditions for a feature. Good criteria are specific enough to verify.', 'For a search feature, specify that clearing the query restores the unfiltered list.', 'Why make criteria observable?', 'So the team can determine whether the feature meets them.'],
    ['Regression testing', 'Regression tests check that previously working behavior remains correct after changes. Prioritize critical paths and past failures.', 'After changing a parser, rerun tests for empty input and multiple separators.', 'Does a passing test prove absence of defects?', 'No. It covers the tested cases.'],
  ],
  statistics: [
    ['Confidence intervals', 'A confidence interval is produced by a procedure with a stated long-run coverage rate under its assumptions.', 'A sample mean of 50 with standard error 2 has an approximate 95% interval of 46.08 to 53.92 under a normal approximation.', 'What does 95% coverage describe?', 'The long-run performance of the interval procedure.'],
    ['Conditional probability', 'P(A|B) is P(A and B) divided by P(B), when P(B) is positive.', 'If 20 of 50 students study SQL and 8 of those also study Python, P(Python|SQL)=8/20.', 'What is the denominator?', 'The number or probability of cases satisfying B.'],
  ],
  'discrete-math': [
    ['Induction', 'Mathematical induction proves a statement for integers by establishing a base case and an implication from k to k+1.', 'For the sum 1+…+n, use the induction hypothesis n(n+1)/2 and add n+1.', 'What does the inductive step establish?', 'If the statement holds for k, it holds for k+1.'],
    ['Graph degree', 'The degree of a vertex in an undirected graph counts incident edge ends. The sum of degrees equals twice the number of edges.', 'Degrees 2, 2, 1, 1 sum to 6, so there are 3 edges.', 'Can the sum of degrees be odd?', 'No, for an undirected graph.'],
  ],
  'data-science': [
    ['Missing values', 'Missingness can arise from collection failures or genuine absence. Inspect patterns before choosing deletion or imputation.', 'A missing income value may be imputed with a training-set median for a baseline.', 'Why fit imputation on training data?', 'To avoid leaking validation information.'],
    ['Data validation', 'A validation rule checks expected types, ranges and relationships. Record rejected rows for investigation.', 'A purchase quantity should be positive and an order date should parse consistently.', 'What can a range check detect?', 'Values outside the permitted interval.'],
  ],
  'web-development': [
    ['Browser rendering', 'A browser parses HTML into a document tree and applies CSS to determine presentation. Layout computes positions before painting.', 'Changing an element width can trigger layout; changing a text color generally does not.', 'What is layout?', 'The calculation of element sizes and positions.'],
    ['React state updates', 'State represents values that affect rendering. A functional update uses the previous state when the next value depends on it.', 'setCount(c => c + 1) increments using the latest queued value.', 'Why use the functional form?', 'It avoids relying on a stale captured value.'],
  ],
  'compiler-design': [
    ['Lexical analysis', 'A lexer groups characters into tokens such as identifiers, numbers and operators. A parser then checks their grammatical structure.', 'The input x + 12 becomes identifier, plus, integer.', 'What is a token?', 'A classified unit of the input.'],
    ['Abstract syntax trees', 'An AST captures the meaningful structure of an expression while omitting many punctuation details.', 'For 2+3*4, the root is addition and its right child is multiplication.', 'Why is multiplication deeper?', 'It binds more tightly than addition.'],
  ],
  'deep-learning': [
    ['Backpropagation', 'Backpropagation applies the chain rule through a computation graph to obtain gradients of a loss with respect to parameters.', 'For y=w×x, the derivative of y with respect to w is x.', 'What uses the gradients?', 'An optimizer updates parameters to reduce the loss.'],
    ['Batch size', 'A batch is a group of training examples used to estimate a gradient for one update.', 'With 1,000 examples and batches of 100, an epoch has 10 updates if all examples are used once.', 'What is an epoch?', 'One pass through the training dataset.'],
  ],
  'system-design': [
    ['Capacity estimation', 'Estimate average requests per second from daily volume, then consider peaks and growth separately.', '864,000 requests per day average 10 requests per second.', 'Why estimate peaks?', 'Average traffic can hide short periods of high demand.'],
    ['Queue backpressure', 'Backpressure limits incoming work when consumers cannot keep up. Bounded queues make overload visible.', 'A producer can pause when a queue reaches its capacity.', 'What happens with an unbounded queue?', 'Memory use can grow as work accumulates.'],
  ],
  cloud: [
    ['Elastic capacity', 'Elastic systems add or remove resources as demand changes. Scaling policies depend on metrics and stabilization windows.', 'A service adds instances when sustained CPU utilization rises.', 'Why use a stabilization window?', 'To reduce repeated scaling in response to brief fluctuations.'],
    ['Object storage', 'Object storage holds data under keys in buckets or containers. It is well suited to large files and immutable assets.', 'Store a report under reports/2026/summary.pdf.', 'What identifies an object?', 'Its key within the bucket.'],
  ],
  'digital-logic': [
    ['Boolean simplification', 'Boolean algebra can reduce a logic expression while preserving its truth table.', 'A·B + A·¬B = A·(B+¬B) = A.', 'What is B OR NOT B?', 'True.'],
    ['Flip-flops', 'A flip-flop stores a bit and changes state according to its inputs and clock behavior.', 'A D flip-flop samples D at its active clock edge.', 'How many bits does one D flip-flop store?', 'One bit.'],
  ],
  aptitude: [
    ['Weighted averages', 'A weighted average divides the sum of weighted values by the sum of weights.', 'Scores 60 and 90 with weights 2 and 1 give (120+90)/3=70.', 'Why not divide by two?', 'The weights sum to three.'],
    ['Conditional counting', 'Count valid outcomes after applying all stated conditions. Keep track of whether order matters.', 'Choosing two of five people gives 5×4/2=10 pairs.', 'Why divide by two?', 'Each pair was counted in both orders.'],
  ],
  reasoning: [
    ['Constraint ordering', 'Represent ordering clues as directed edges. A valid order respects every edge.', 'If A precedes B and B precedes C, A must precede C.', 'What does a directed cycle imply?', 'No strict ordering satisfies all those clues.'],
    ['Necessary conditions', 'If P implies Q, Q is necessary for P. Observing Q alone does not establish P.', 'If a ticket is required for entry, a ticket holder may still choose not to enter.', 'Does having a ticket prove entry?', 'No.'],
  ],
  verbal: [
    ['Parallel structure', 'Items in a list should use comparable grammatical forms to make relationships clear.', 'Write “collecting, checking and reporting data” for parallel gerunds.', 'What is parallel in that example?', 'The three -ing forms.'],
    ['Inference versus fact', 'An inference follows from evidence and assumptions. Distinguish what a passage states from what it merely suggests.', '“Sales rose after a campaign” does not alone prove the campaign caused the rise.', 'What extra evidence helps?', 'A comparison that accounts for other explanations.'],
  ],
  'linear-algebra': [
    ['Matrix dimensions', 'For AB, the number of columns in A must equal the number of rows in B. The result has the outer dimensions.', 'A 3×2 matrix times a 2×4 matrix yields a 3×4 matrix.', 'Can 3×2 multiply 3×4?', 'No. The inner dimensions differ.'],
    ['Eigenvectors', 'An eigenvector is a nonzero vector whose direction is preserved by a linear transformation up to scaling.', 'For diag(2,3), [1,0] is an eigenvector with eigenvalue 2.', 'Can zero be an eigenvector?', 'No.'],
  ],
  'distributed-systems': [
    ['Idempotent operations', 'An idempotent operation has the same intended effect when repeated as when performed once.', 'Setting a preference to dark twice leaves it dark.', 'Why are retries useful with idempotency?', 'They can recover from uncertain responses without duplicating effects.'],
    ['Logical clocks', 'A logical clock orders events according to causality without requiring synchronized wall clocks.', 'A process advances its clock when it receives a message with a later timestamp.', 'Does a smaller timestamp prove causation?', 'Not by itself for a Lamport clock.'],
  ],
  nlp: [
    ['Text normalization', 'Normalization can standardize whitespace or letter case. Choose transformations based on the task because case can carry meaning.', 'Lowercasing merges “Apple” and “apple”.', 'When might case matter?', 'When distinguishing names from common words.'],
    ['Sequence evaluation', 'Sequence tasks often compare predicted tokens or spans with annotated references. Precision and recall reveal different errors.', 'For entity extraction, a correct span must satisfy the evaluation convention.', 'Why specify span matching?', 'Different matching rules yield different scores.'],
  ],
  'data-warehousing': [
    ['Slowly changing dimensions', 'A type 2 dimension keeps history by creating a new row when selected attributes change.', 'A customer moving cities gets a new dimension row with a validity period.', 'What does a fact reference?', 'The dimension version appropriate to the event.'],
    ['Aggregate tables', 'An aggregate table stores precomputed measures at a coarser grain to accelerate common queries.', 'Daily sales totals can be summed into monthly totals.', 'What must be checked before summing?', 'That the measure is additive across the chosen dimension.'],
  ],
}

export function expandSubjectNotes(subjects) {
  for (const subject of subjects) {
    for (const [title, explanation, example, question, answer] of chapters[subject.id] || []) {
      subject.chapters.push({ title, explanation, example, question, answer })
    }
  }
}
