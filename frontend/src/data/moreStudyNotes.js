const c = (title, explanation, example, question, answer) => ({ title, explanation, example, question, answer })

export const extendedChapters = {
  dbms: [
    c('Lossless decomposition', 'A decomposition is lossless when joining the resulting relations produces exactly the original relation. Functional dependencies can help establish this property.', 'For R(A,B,C) with A → B, decompose into R1(A,B) and R2(A,C). The shared attribute A determines R1.', 'What is a spurious tuple?', 'A row introduced by a join that was absent from the original relation.'),
    c('Transaction schedules', 'A schedule interleaves operations from transactions. Conflicting operations access the same item and at least one writes. A precedence graph can test conflict serializability.', 'If T1 writes X before T2 reads X, draw an edge T1 → T2. A cycle means the schedule is not conflict serializable.', 'What is a serial schedule?', 'Each transaction completes before the next starts.'),
    c('Database design exercise', 'Identify entities, choose keys, model relationships and then check dependencies. Validate the model using representative queries and updates.', 'For a library, separate Book, Member and Loan. Loan references a particular book copy and member.', 'Why might BookCopy be separate from Book?', 'Several physical copies can share bibliographic information.'),
  ],
  'operating-systems': [
    c('Process states', 'A process can be ready, running or waiting. A scheduler dispatches ready processes. An I/O request can move a running process to waiting until completion.', 'A task waiting for disk data becomes ready when the read completes.', 'Can a waiting process use the CPU?', 'It must first become ready and be dispatched.'),
    c('Semaphores', 'A semaphore maintains a count of available permits. An acquire operation waits until a permit is available, and release returns one.', 'A pool of three printers can use a semaphore initialized to three.', 'What happens when no permits remain?', 'An acquiring task waits until a permit becomes available.'),
    c('File allocation', 'Contiguous allocation stores a file in adjacent blocks. Linked and indexed approaches allow noncontiguous blocks. Metadata tracks how to locate file data.', 'An indexed file can map logical block numbers to physical blocks.', 'What is a trade-off of contiguous allocation?', 'It supports efficient sequential access but can complicate growth.'),
  ],
  'computer-networks': [
    c('Packet delay calculation', 'End-to-end delay can include processing, queueing, transmission and propagation. Transmission time is packet bits divided by link rate.', 'An 8,000-bit packet on a 10 Mbit/s link takes 0.8 ms to transmit.', 'Does doubling the link rate halve propagation delay?', 'No. Propagation depends on distance and signal speed.'),
    c('TCP flow control', 'A receiver advertises available buffer space. A sender limits unacknowledged data using that window and its congestion window.', 'If the receiver advertises 4 KiB and congestion allows 8 KiB, the receiver window is the tighter bound.', 'What is the purpose of a receive window?', 'To keep the sender from overwhelming receiver buffers.'),
    c('HTTP request lifecycle', 'An HTTP request has a method, target and headers, and may have a body. A server returns a status, headers and possibly a response body.', 'A GET request for a course page can return 200 with HTML.', 'What does a 201 response indicate?', 'A resource was created.'),
  ],
  sql: [
    c('Top rows per group', 'A window function can rank rows within each group. A surrounding query can filter the ranks.', 'WITH ranked AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY score DESC, id) AS rn FROM result) SELECT * FROM ranked WHERE rn = 1;', 'Why include id in the ordering?', 'It makes ties deterministic if id is unique.'),
    c('Conditional aggregation', 'A CASE expression can produce a value for each row inside an aggregate. This allows multiple counts in one grouped query.', "SELECT course_id, SUM(CASE WHEN score >= 50 THEN 1 ELSE 0 END) AS passed FROM result GROUP BY course_id;", 'What does ELSE 0 contribute?', 'Rows that do not meet the condition contribute zero.'),
    c('Transaction exercise', 'A transaction groups related statements. Commit makes the changes permanent; rollback cancels uncommitted changes.', 'BEGIN; UPDATE inventory SET quantity = quantity - 1 WHERE id = 3; COMMIT;', 'What should happen if a related update fails?', 'Roll back the transaction according to the application’s error handling.'),
  ],
  'machine-learning': [
    c('Gradient descent calculation', 'Gradient descent updates parameters by subtracting the learning rate times the gradient of the loss. Repeated updates can reduce the loss locally.', 'For L(w) = w², w = 3 and learning rate 0.1, the gradient is 6 and the next w is 2.4.', 'What if the learning rate is too large?', 'Updates can overshoot and training may diverge.'),
    c('Cross-validation', 'In k-fold cross-validation, split data into k parts. Train on k−1 parts and validate on the remaining part, rotating the held-out fold.', 'Five folds yield five validation scores for a model setting.', 'When should time-ordered data use a different split?', 'When random folds would allow future observations to inform past predictions.'),
    c('Feature scaling', 'Scaling changes numeric feature ranges. Standardization subtracts a training mean and divides by a training standard deviation.', 'A distance-based model can otherwise be dominated by a feature measured in thousands.', 'Where should scaling parameters be fitted?', 'On the training data.'),
  ],
  'artificial-intelligence': [
    c('A* worked example', 'A* orders candidates by f(n) = g(n) + h(n), where g is cost so far and h estimates remaining cost. Correctness depends on the heuristic and search implementation.', 'If A has g=4,h=3 and B has g=2,h=6, A has priority 7 versus 8 for B.', 'What does g represent?', 'The cost of the path already traveled.'),
    c('Bayesian reasoning', 'Bayes’ rule combines a prior and likelihood: P(A|B) = P(B|A)P(A)/P(B). The denominator normalizes the posterior.', 'If P(A)=0.2, P(B|A)=0.8 and P(B)=0.4, then P(A|B)=0.4.', 'What is a likelihood?', 'The probability of evidence under a proposed hypothesis.'),
    c('Retrieval-augmented generation', 'A retrieval stage selects relevant passages. A generator uses the question and passages to form an answer. Retrieval quality influences the evidence available.', 'A study assistant retrieves a database chapter before answering a normalization question.', 'Why inspect retrieved passages?', 'They may be irrelevant or incomplete.'),
  ],
}

export const extraSubjects = [
  { id: 'linear-algebra', title: 'Linear Algebra', description: 'Vectors, matrices and transformations.', chapters: [
    c('Vectors', 'A vector is an ordered collection of components. Addition combines corresponding components. A dot product sums products of corresponding components.', '[1,2] · [3,4] = 11.', 'What is [1,2] + [3,4]?', '[4,6].'),
    c('Matrices', 'A matrix is a rectangular array. Multiplication combines rows of the first matrix with columns of the second.', 'A 2×3 matrix times a 3×4 matrix produces a 2×4 matrix.', 'Must matrix multiplication commute?', 'No. AB can differ from BA.'),
    c('Linear independence', 'Vectors are independent when no nonzero combination of them equals zero.', '[1,0] and [0,1] are independent.', 'Are [1,2] and [2,4] independent?', 'No. The second is twice the first.'),
  ] },
  { id: 'distributed-systems', title: 'Distributed Systems', description: 'Communication, replication and coordination.', chapters: [
    c('Messages', 'Distributed processes communicate by sending messages. Delays and failures make remote interactions uncertain.', 'A client can time out even when the server completed its work.', 'What is a partial failure?', 'One component fails while others continue.'),
    c('Replication', 'Replication keeps copies of data on multiple nodes. The design chooses how updates propagate and which reads may observe them.', 'A follower can lag behind a leader after a write.', 'What is replica lag?', 'Delay before a replica receives an update.'),
    c('Consistency models', 'A consistency model describes allowed observations of concurrent operations. Stronger guarantees can require additional coordination.', 'A read after a write may see an older value under some models.', 'What is eventual consistency?', 'Replicas converge when updates stop and propagation completes.'),
  ] },
  { id: 'nlp', title: 'Natural Language Processing', description: 'Text representation and language tasks.', chapters: [
    c('Tokenization', 'Tokenization splits text into units for a model. Subword methods can represent rare words using smaller pieces.', 'A tokenizer may split an uncommon word into several tokens.', 'Why use subwords?', 'They help represent words outside a fixed vocabulary.'),
    c('Embeddings', 'An embedding maps an item to a vector. Learned vectors can capture patterns of use in context.', 'Compare document vectors with cosine similarity.', 'What does cosine similarity compare?', 'The angle between vectors.'),
    c('Text classification', 'A classifier maps text to categories. Evaluate on held-out examples and inspect errors across categories.', 'Classify a course comment as a question or a suggestion.', 'What is a label?', 'The target category for an example.'),
  ] },
  { id: 'data-warehousing', title: 'Data Warehousing', description: 'Analytical schemas and data pipelines.', chapters: [
    c('Facts and dimensions', 'A fact table records measurable events. Dimension tables describe related entities and provide grouping attributes.', 'A sales fact records quantity and references product and date dimensions.', 'What is the grain?', 'The meaning of one fact row.'),
    c('Star schemas', 'A star schema places a fact table at the center of related dimension tables. Queries group measures by dimension attributes.', 'Sum revenue by product category and month.', 'Why define grain first?', 'It keeps measures and dimensions consistent.'),
    c('Data pipelines', 'An analytical pipeline extracts data, transforms it and loads a target. Track freshness and reconcile counts between stages.', 'Load daily order totals after checking missing dates.', 'What is an incremental load?', 'A load of changes since a previous run.'),
  ] },
]
