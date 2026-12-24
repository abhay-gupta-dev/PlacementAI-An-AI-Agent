// Additional worked examples for the core subjects.
export const noteWalkthroughs = {
  dbms: {
    Normalization: [
      'Start with Enrollment(student_id, student_name, course_id, course_name, grade). Assume a student can take a course once and the pair (student_id, course_id) identifies an enrollment.',
      'Student_name depends only on student_id. Course_name depends only on course_id. Move those attributes into Student and Course respectively.',
      'Keep Enrollment(student_id, course_id, grade). Its grade depends on the full pair. Check that joining the three tables reconstructs the original facts.',
    ],
    'Transactions and ACID': [
      'Suppose a balance of 500 is transferred from account A to B. Begin a transaction, subtract 500 from A and add 500 to B.',
      'If the second update fails, roll back the first. Commit only after both updates succeed.',
      'Check the total across both accounts before and after. A successful transfer preserves the total.',
    ],
    'Indexes and query plans': [
      'Consider a table with a million enrollments and a query filtering by student_id. An index on student_id can locate matching entries.',
      'Compare the estimated plan with and without the index. A query returning most rows may favor a sequential scan.',
      'Account for write overhead and storage before adding an index.',
    ],
  },
  'operating-systems': {
    'CPU scheduling': [
      'Assume three tasks arrive together with CPU bursts 2, 4 and 6. First-come first-served in that order finishes them at times 2, 6 and 12.',
      'Their waiting times are 0, 2 and 6. The mean waiting time is 8/3 time units.',
      'Round robin with a small quantum interleaves work. Recalculate waiting and response times using the timeline.',
    ],
    'Virtual memory': [
      'With 4 KiB pages, the low 12 bits of an address are the offset. The remaining bits identify the virtual page.',
      'The page table maps the virtual page to a physical frame. Add the offset to the frame base to obtain a physical address.',
      'If the mapping is absent, the operating system handles a page fault and may load a page before resuming.',
    ],
    Deadlocks: [
      'Task A holds a printer and waits for a scanner. Task B holds the scanner and waits for the printer.',
      'Neither can continue while both keep their resources. A fixed acquisition order can prevent this cycle.',
      'Draw a wait-for graph with A → B and B → A to visualize the dependency.',
    ],
  },
  'computer-networks': {
    'Subnet calculation': [
      'For 192.0.2.0/26, the prefix leaves 6 address bits. The block contains 2^6 = 64 addresses.',
      'The first block spans 192.0.2.0 through 192.0.2.63. The next begins at 192.0.2.64.',
      'In a conventional IPv4 subnet, the first and last addresses are reserved for network and broadcast, leaving 62 host addresses.',
    ],
    'TCP and UDP': [
      'A TCP sender divides a byte stream into segments. Sequence numbers allow the receiver to reconstruct order.',
      'Acknowledgments and retransmission help recover missing data. Flow control limits outstanding data according to receiver capacity.',
      'UDP preserves datagram boundaries. An application using UDP must decide how to handle loss or reordering.',
    ],
    Routing: [
      'Suppose routes include 192.0.2.0/24 and 192.0.2.128/25. A packet for 192.0.2.150 matches both.',
      'The /25 is more specific, so longest-prefix matching chooses it.',
      'For 192.0.2.20, only the /24 matches among these routes.',
    ],
  },
  sql: {
    Joins: [
      'Student contains (1, Asha) and (2, Ravi). Enrollment contains (1, Math) and (1, Art). Join on student ID.',
      'An inner join returns two rows for Asha. A left join also returns Ravi with a NULL course.',
      'A WHERE condition on a right-side column can remove that unmatched row. Consider the ON clause when preserving left rows.',
    ],
    'Grouping and aggregates': [
      'Suppose orders have customer IDs 1, 1 and 2 with amounts 10, 20 and 15.',
      'Grouping by customer and summing amount yields totals 30 and 15.',
      'HAVING SUM(amount) > 20 keeps customer 1. WHERE amount > 20 would filter individual orders first.',
    ],
    'Window functions': [
      'For scores 90, 90 and 75, RANK() OVER (ORDER BY score DESC) produces ranks 1, 1 and 3.',
      'DENSE_RANK() instead produces 1, 1 and 2. Both retain one output row per input row.',
      'Add PARTITION BY class_id to rank separately within each class.',
    ],
  },
  'machine-learning': {
    Classification: [
      'A classifier predicts 10 positives. Eight are correct and two are false positives. There are also four missed positives.',
      'Precision is 8/10 = 0.8. Recall is 8/12 ≈ 0.667.',
      'F1 is 2 × precision × recall / (precision + recall), about 0.727.',
    ],
    'Data preparation': [
      'Split examples into training, validation and test sets before learning preprocessing parameters.',
      'Calculate scaling means and variances on training data. Apply those same values to the other splits.',
      'Use validation to choose model settings and reserve the test set for final evaluation.',
    ],
    Generalization: [
      'A model with near-zero training error but much higher validation error may be overfitting.',
      'Compare simpler models, regularization strengths or more representative training data.',
      'Choose settings using validation results and report final performance on held-out data.',
    ],
  },
  'artificial-intelligence': {
    Search: [
      'Consider a grid with a start, a goal and blocked cells. Each allowed move creates a neighboring state.',
      'Breadth-first search explores states in layers of equal step count. Record predecessors to reconstruct a path.',
      'A* also considers a heuristic estimate of remaining distance. Manhattan distance is admissible for unit-cost four-direction movement.',
    ],
    Uncertainty: [
      'Suppose 20% of days are rainy. A sensor reports rain on 90% of rainy days and 10% of dry days.',
      'The chance of a report is 0.2 × 0.9 + 0.8 × 0.1 = 0.26.',
      'Given a report, the probability of rain is 0.18 / 0.26 ≈ 0.692.',
    ],
    'Language models': [
      'A tokenizer converts text into token IDs. A model processes token representations to estimate possible next tokens.',
      'Generation repeatedly selects a next token using the model’s output distribution.',
      'A retrieval system can supply relevant passages in the prompt. Check citations and factual claims against those passages.',
    ],
  },
}
