import { RoadmapGroup, RoadmapItem, RoadmapPhase, RoadmapTrack, Tag } from './types.js';

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function makeItem(phasePrefix: string, groupSlug: string, label: string): RoadmapItem {
  return {
    id: `${phasePrefix}-${groupSlug}-${slugify(label)}`,
    label: label.trim(),
  };
}

function makeGroup(phasePrefix: string, title: string, tag: Tag, itemsRaw: string[]): RoadmapGroup {
  const gs = slugify(title);
  return {
    id: `${phasePrefix}-${gs}`,
    title,
    tag,
    items: itemsRaw.map((raw) => makeItem(phasePrefix, gs, raw)),
  };
}

function makePhase(
  id: string,
  shortPrefix: string,
  title: string,
  weeks: string,
  whyNote: string,
  selfTest: string,
  groupsRaw: Array<{ title: string; tag: Tag; items: string[] }>,
  extra?: { problemsTarget?: number; classicsNote?: string }
): RoadmapPhase {
  return {
    id,
    title,
    weeks,
    whyNote,
    selfTest,
    groups: groupsRaw.map((g) => makeGroup(shortPrefix, g.title, g.tag, g.items)),
    ...extra,
  };
}

const trackBPhases: RoadmapPhase[] = [
  makePhase(
    'b-phase-0',
    'p0',
    'Phase 0: Setup and Foundations',
    'Week 1-2',
    'Tools first, used everywhere',
    'merge vs rebase? what does chmod 755 mean?',
    [
      {
        title: 'Environment',
        tag: 'MUST',
        items: [
          'Pick ONE main language for DSA (Python)',
          'GitHub profile, LeetCode account, notes system',
          'Big-O time and space complexity',
        ],
      },
      {
        title: 'Git',
        tag: 'MUST',
        items: [
          'Branching, merging, rebasing, conflict resolution',
          'Feature branch and pull request workflow',
        ],
      },
      {
        title: 'Linux / Bash',
        tag: 'MUST',
        items: [
          'Basic commands, file permissions, process management',
          'Shell scripting, grep, awk, sed, pipes',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-1',
    'p1',
    'Phase 1: OOP and Design Patterns',
    'Week 3-4',
    'Easy and asked everywhere',
    'interface vs abstract class? thread-safe singleton?',
    [
      {
        title: '4 Pillars of OOP',
        tag: 'MUST',
        items: ['Encapsulation, Abstraction', 'Inheritance, Polymorphism'],
      },
      {
        title: 'SOLID',
        tag: 'MUST',
        items: [
          'Single Responsibility, Open/Closed',
          'Liskov Substitution, Interface Segregation',
          'Dependency Inversion',
        ],
      },
      {
        title: 'Design Patterns',
        tag: 'GOOD',
        items: [
          'Creational: Singleton, Factory',
          'Structural: Decorator, Adapter',
          'Behavioral: Observer, Strategy',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-2',
    'p2',
    'Phase 2: DBMS and SQL',
    'Week 3-7',
    'SQL first, then design, indexing, transactions, concurrency',
    'second highest salary query? clustered vs non-clustered?',
    [
      {
        title: 'SQL Fundamentals',
        tag: 'MUST',
        items: [
          'SELECT, JOINs (inner, left, right, full)',
          'GROUP BY, HAVING, aggregate functions',
          'Subqueries, nested queries',
          'Window functions (ROW_NUMBER, RANK, LAG, LEAD)',
          'UNION vs UNION ALL',
        ],
      },
      {
        title: 'Database Design',
        tag: 'MUST',
        items: [
          'Normalization (1NF, 2NF, 3NF)',
          'When to denormalize',
          'Primary, foreign, composite keys',
          'ER diagrams',
        ],
      },
      {
        title: 'Indexing',
        tag: 'MUST',
        items: [
          'What indexes are and how they work',
          'B-tree vs Hash index',
          'Clustered vs non-clustered index',
          'Composite indexes',
          'When indexes help vs hurt',
        ],
      },
      {
        title: 'Transactions and ACID',
        tag: 'MUST',
        items: [
          'Atomicity, Consistency, Isolation, Durability',
          'Isolation levels (4 types)',
          'Dirty, phantom, non-repeatable reads',
          'Commit, rollback, savepoints',
        ],
      },
      {
        title: 'Concurrency Control',
        tag: 'GOOD',
        items: [
          'Locking (shared, exclusive)',
          'Optimistic vs pessimistic locking',
          'N+1 query problem',
        ],
      },
      {
        title: 'SQL vs NoSQL',
        tag: 'GOOD',
        items: [
          'When to use which',
          'CAP theorem (basic)',
          'NoSQL types: Document, Key-Value, Column, Graph',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-3',
    'p3',
    'Phase 3: Operating Systems',
    'Week 5-9',
    'Processes, scheduling, concurrency (most important), memory, files',
    '4 conditions of deadlock? mutex vs semaphore?',
    [
      {
        title: 'Processes and Threads',
        tag: 'MUST',
        items: [
          'Process vs thread',
          'Context switching',
          'Process states (new, ready, running, waiting, terminated)',
          'Multithreading vs multiprocessing',
          'Thread synchronization basics',
        ],
      },
      {
        title: 'CPU Scheduling',
        tag: 'GOOD',
        items: [
          'FCFS, Round Robin, Priority scheduling',
          'Context switching overhead',
          'Preemptive vs non-preemptive',
        ],
      },
      {
        title: 'Concurrency',
        tag: 'MUST',
        items: [
          'Race conditions',
          'Deadlocks: necessary conditions and prevention',
          'Mutex vs Semaphore',
          'Critical section problem',
          'Producer-consumer problem',
        ],
      },
      {
        title: 'Memory Management',
        tag: 'MUST',
        items: [
          'Virtual memory',
          'Paging and segmentation (high level)',
          'Page replacement: LRU, FIFO',
          'Stack vs Heap',
          'Memory leaks and prevention',
        ],
      },
      {
        title: 'File Systems and IPC',
        tag: 'GOOD',
        items: [
          'Inodes, file permissions',
          'Hard vs soft links',
          'Pipes, shared memory, message queues, sockets',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-4',
    'p4',
    'Phase 4: Networks and Internet',
    'Week 7-11',
    'Internet, layers, TCP/UDP, DNS, then HTTP',
    'what happens when you type a URL in the browser? PUT vs PATCH?',
    [
      {
        title: 'How the Internet Works',
        tag: 'GOOD',
        items: [
          'Internet architecture and network layers',
          'Bandwidth, latency',
          'DNS, domain registration, hosting, CDN basics',
          'How browsers work and caching',
        ],
      },
      {
        title: 'OSI and TCP/IP',
        tag: 'MUST',
        items: ['7 layers of OSI', 'TCP/IP 4-layer model', 'Protocols at each layer'],
      },
      {
        title: 'TCP vs UDP',
        tag: 'MUST',
        items: ['Differences and use cases', 'Three-way handshake', 'ACK and retransmission'],
      },
      {
        title: 'DNS',
        tag: 'MUST',
        items: ['DNS resolution process', 'Record types (A, CNAME, MX)'],
      },
      {
        title: 'HTTP / HTTPS',
        tag: 'MUST',
        items: [
          'GET, POST, PUT, DELETE, PATCH',
          'Status codes (200, 201, 400, 401, 403, 404, 500)',
          'Headers (Authorization, Content-Type, Cache-Control)',
          'HTTP vs HTTPS, HTTP/1.1 vs HTTP/2',
          'Cookies, sessions, tokens',
        ],
      },
      {
        title: 'REST and Real-Time basics',
        tag: 'MUST',
        items: [
          'REST principles and statelessness',
          'Resource-based URLs and idempotency',
          'WebSockets and Server Sent Events',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-5',
    'p5',
    'Phase 5: Backend Development',
    'Week 9-14',
    'Turn theory into code; start Project 1 here',
    'JWT vs session? async def vs def in FastAPI?',
    [
      {
        title: 'Python Backend',
        tag: 'MUST',
        items: [
          'FastAPI or Django (pick one, go deep)',
          'Async programming (asyncio, async/await)',
          'ORM: SQLAlchemy or Django ORM',
          'Testing: pytest, unittest',
        ],
      },
      {
        title: 'REST API Design',
        tag: 'MUST',
        items: [
          'Resource naming conventions',
          'HTTP methods and status codes',
          'Swagger / OpenAPI docs',
        ],
      },
      {
        title: 'Authentication and Authorization',
        tag: 'MUST',
        items: ['JWT tokens', 'OAuth 2.0 flow', 'Session-based auth'],
      },
      {
        title: 'API Styles',
        tag: 'GOOD',
        items: [
          'REST (HATEOAS, JSON APIs)',
          'GraphQL',
          'gRPC and protocol buffers',
          'SOAP basics',
        ],
      },
      {
        title: 'Web Servers',
        tag: 'GOOD',
        items: [
          'Nginx, Apache, Caddy, IIS (Nginx in depth)',
          'Reverse proxy and load balancer role',
        ],
      },
      {
        title: 'Docker, CI/CD, Testing',
        tag: 'MUST',
        items: [
          'Docker: containers, Dockerfile, docker-compose',
          'Containerization vs Virtualization',
          'CI/CD basic pipeline (GitHub Actions)',
          'Test Driven Development',
        ],
      },
      {
        title: 'SQL Database Flavours',
        tag: 'BONUS',
        items: ['PostgreSQL, MySQL, MS SQL, Oracle, MariaDB differences'],
      },
      {
        title: 'Project 1',
        tag: 'MUST',
        items: ['Full-stack app with auth, CRUD, caching, Docker, deployed live'],
      },
    ]
  ),
  makePhase(
    'b-phase-6',
    'p6',
    'Phase 6: Security',
    'Week 13-15',
    'Right after learning auth',
    'CORS vs CSRF? why bcrypt and not SHA for passwords?',
    [
      {
        title: 'Hashing and Encryption',
        tag: 'MUST',
        items: ['MD5, SHA, bcrypt, scrypt, Argon2', 'SSL/TLS, HTTPS, end-to-end encryption'],
      },
      {
        title: 'Web Security',
        tag: 'MUST',
        items: [
          'OWASP Top 10',
          'CSRF, XSS, SQL injection prevention',
          'CORS',
          'CSP (Content Security Policy)',
        ],
      },
      {
        title: 'API and Server Security',
        tag: 'GOOD',
        items: [
          'Rate limiting, input validation',
          'Output encoding, API key management',
          'Secure headers',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-7',
    'p7',
    'Phase 7: Caching, DB Scaling and Messaging',
    'Week 14-18',
    'Foundation of system design',
    'what is a cache stampede? Kafka vs RabbitMQ? hash vs range sharding?',
    [
      {
        title: 'Caching',
        tag: 'MUST',
        items: [
          'Cache locations (client, CDN, server, DB, edge)',
          'Invalidation strategies',
          'Eviction policies (LRU, LFU)',
          'Cache warming',
          'Redis and Memcached basics',
        ],
      },
      {
        title: 'Database Scaling',
        tag: 'MUST',
        items: [
          'Replication: master-slave, master-master, read replicas',
          'Sharding: horizontal, hash-based, range-based',
          'Connection pooling',
          'Query optimization and index strategies',
          'CAP theorem in depth',
        ],
      },
      {
        title: 'NoSQL and Search',
        tag: 'GOOD',
        items: [
          'Key-Value: Redis, DynamoDB',
          'Document: MongoDB, CouchDB',
          'Graph: Neo4j',
          'Time Series: InfluxDB, TimescaleDB',
          'Column: Cassandra, HBase',
          'Real-time: Firebase, RethinkDB',
          'Search: Elasticsearch, Solr',
        ],
      },
      {
        title: 'Message Brokers',
        tag: 'MUST',
        items: [
          'RabbitMQ, Kafka',
          'Redis Pub/Sub',
          'Async processing, decoupling, event streaming',
        ],
      },
      {
        title: 'Real-Time Patterns',
        tag: 'GOOD',
        items: ['Short polling vs long polling', 'WebSockets and SSE', 'Pub/Sub patterns'],
      },
    ]
  ),
  makePhase(
    'b-phase-8',
    'p8',
    'Phase 8: System Design and Architecture',
    'Week 17-22',
    'Concepts, patterns, reliability, deployment',
    'design a URL shortener; what changes from 1M to 100M users?',
    [
      {
        title: 'Scalability',
        tag: 'MUST',
        items: [
          'Horizontal vs vertical scaling',
          'Load balancing (round robin, least connections)',
          'Stateless vs stateful services',
          'Scaling types: database, application, infrastructure, geographic',
        ],
      },
      {
        title: 'Architecture Patterns',
        tag: 'GOOD',
        items: [
          'Monolith vs Microservices, SOA',
          'Serverless, Service Mesh',
          'Event Sourcing, CQRS',
          'Twelve Factor Apps',
          'Domain Driven Design basics',
        ],
      },
      {
        title: 'Infrastructure',
        tag: 'GOOD',
        items: [
          'Infrastructure as Code',
          'Kubernetes basics',
          'Service discovery, rolling updates',
        ],
      },
      {
        title: 'Resilience',
        tag: 'GOOD',
        items: [
          'Circuit Breaker',
          'Graceful Degradation',
          'Throttling, Backpressure',
          'Loadshifting, Bulkhead Pattern',
        ],
      },
      {
        title: 'Migration and Deployment',
        tag: 'GOOD',
        items: [
          'Database migrations',
          'API versioning migrations',
          'Zero-downtime deployments',
          'Rollback strategies',
        ],
      },
      {
        title: 'Practice Designs on paper',
        tag: 'MUST',
        items: [
          'URL shortener',
          'Rate limiter',
          'Chat / notification system',
          'News feed',
          'File storage (Drive style)',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-9',
    'p9',
    'Phase 9: Observability',
    'Week 21-22',
    'Small phase, senior-level impression',
    'metrics vs logs vs traces?',
    [
      {
        title: 'Concepts',
        tag: 'GOOD',
        items: [
          'Metrics, Logging, Tracing',
          'Instrumentation and telemetry',
          'Distributed tracing, log aggregation',
        ],
      },
      {
        title: 'Tools',
        tag: 'BONUS',
        items: ['Prometheus, Grafana', 'ELK Stack, Jaeger', 'DataDog, New Relic'],
      },
    ]
  ),
  makePhase(
    'b-phase-10',
    'p10',
    'Phase 10: AI for Backend Engineers',
    'Week 17-24',
    'Integrate AI into production systems safely (not model training)',
    'how does RAG work? what if the LLM API goes down? what is prompt injection?',
    [
      {
        title: 'LLM Fundamentals',
        tag: 'NEW',
        items: [
          'Tokens, context window, temperature',
          'Embeddings and semantic similarity',
          'Prompt engineering (system prompt, few-shot)',
          'Hallucination and limitations',
          'Prompting vs RAG vs fine-tuning',
        ],
      },
      {
        title: 'Building with LLM APIs',
        tag: 'NEW',
        items: [
          'Call an LLM API from FastAPI',
          'Stream responses via SSE or WebSockets',
          'Structured output: JSON schema + Pydantic',
          'Tool / function calling',
          'Timeouts, retries, exponential backoff',
        ],
      },
      {
        title: 'RAG',
        tag: 'NEW',
        items: [
          'Document chunking',
          'Embedding generation and storage',
          'Vector DBs: pgvector, Qdrant, Pinecone, Chroma',
          'Similarity search: cosine, ANN, HNSW',
          'Hybrid search (keyword + vector) and reranking',
          'Project 2: chat with your documents',
        ],
      },
      {
        title: 'Agents and MCP',
        tag: 'NEW',
        items: [
          'Agent loop: reason, call tool, observe',
          'MCP basics: expose your API as tools',
          'Conversation memory and state',
        ],
      },
      {
        title: 'Production AI Backend',
        tag: 'NEW',
        items: [
          'Rate limiting and token quotas',
          'Cost tracking',
          'Semantic caching',
          'Queue long jobs (Celery / Kafka)',
          'Fallback model and circuit breaker',
          'LLM observability (Langfuse / LangSmith)',
          'Evals: small test set for quality',
        ],
      },
      {
        title: 'AI Security',
        tag: 'NEW',
        items: [
          'Prompt injection and mitigation',
          'PII and data privacy',
          'OWASP Top 10 for LLM apps',
        ],
      },
      {
        title: 'AI Tools While Coding',
        tag: 'NEW',
        items: [
          'Use AI coding tools but understand every line',
          'Write tests for AI-generated code',
          'Prepare answer: how do you use AI in your workflow?',
        ],
      },
      {
        title: 'AI System Design',
        tag: 'NEW',
        items: [
          'Design a ChatGPT-style chat backend',
          'Design a RAG document search',
          'Design an LLM gateway',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-11',
    'p11',
    'Phase 11: Full-Stack Layer',
    'Week 20-24',
    'Frontend revision and integration',
    'how does the event loop work? cookie vs localStorage token?',
    [
      {
        title: 'Frontend',
        tag: 'GOOD',
        items: [
          'JS / TypeScript core (promises, event loop)',
          'React or Next.js: components, hooks, state',
          'API fetching, loading and error states',
          'Frontend auth flow and CORS',
          'Streaming chat UI',
        ],
      },
      {
        title: 'Deployment',
        tag: 'GOOD',
        items: [
          'Deploy frontend (Vercel) and backend (Render / AWS)',
          'Env variables, secrets, HTTPS',
        ],
      },
    ]
  ),
  makePhase(
    'b-phase-12',
    'p12',
    'Phase 12: Projects, Resume and Launch',
    'Week 22-26',
    'Runs in parallel with DSA; start applying from week 16',
    'what was the hardest bug in your project and how did you fix it?',
    [
      {
        title: 'Projects',
        tag: 'MUST',
        items: [
          'Project 1 done and deployed',
          'Project 2 (AI) done with README and architecture diagram',
          'Can explain every design decision',
        ],
      },
      {
        title: 'Resume and Profiles',
        tag: 'MUST',
        items: [
          '1-page ATS resume with quantified impact',
          'GitHub pinned projects',
          'LinkedIn optimised',
        ],
      },
      {
        title: 'Interview Skills',
        tag: 'MUST',
        items: [
          '5 STAR stories ready',
          'Tell me about yourself and Why this company',
          'Mock interviews (DSA, system design, CS)',
          'Online assessment practice',
        ],
      },
      {
        title: 'Off-Campus Applications',
        tag: 'MUST',
        items: [
          'Apply on LinkedIn, Naukri, Wellfound, company career pages',
          'Referral messages to alumni and seniors',
          'Application tracker maintained',
        ],
      },
    ]
  ),
];

const trackAPhases: RoadmapPhase[] = [
  makePhase(
    'a-s1',
    's1',
    'S1 Arrays and Strings',
    'Week 1-3',
    'Tier 1 MUST — foundational patterns asked in almost every round',
    'When do you pick sliding window vs two pointers?',
    [
      {
        title: 'Tier 1: Arrays and Strings',
        tag: 'MUST',
        items: ['Two pointers technique', 'Sliding window', 'Prefix sums', "Kadane's algorithm"],
      },
    ],
    {
      problemsTarget: 25,
      classicsNote:
        'Two Sum, Best Time to Buy and Sell Stock, Maximum Subarray, 3Sum, Container With Most Water, Longest Substring Without Repeating',
    }
  ),
  makePhase(
    'a-s2',
    's2',
    'S2 Hash Tables',
    'Week 3-4',
    'Tier 1 MUST — O(1) lookup trades space for speed',
    'How does open addressing differ from separate chaining?',
    [
      {
        title: 'Tier 1: Hash Tables',
        tag: 'MUST',
        items: ['Collision handling', 'When to use hash tables', 'Time complexity analysis'],
      },
    ],
    {
      problemsTarget: 12,
      classicsNote:
        'Group Anagrams, Top K Frequent, Subarray Sum Equals K, Longest Consecutive Sequence, LRU Cache',
    }
  ),
  makePhase(
    'a-s3',
    's3',
    'S3 Binary Search',
    'Week 4-5',
    'Tier 1 MUST — monotonic predicates unlock O(log n) solutions',
    'How do you avoid infinite loops with mid = left + (right - left) // 2?',
    [
      {
        title: 'Tier 1: Binary Search',
        tag: 'MUST',
        items: [
          'Binary search on arrays',
          'Rotated arrays',
          'Binary search on answer space',
        ],
      },
    ],
    {
      problemsTarget: 10,
      classicsNote:
        'Search in Rotated Array, Find Minimum in Rotated Array, Koko Eating Bananas',
    }
  ),
  makePhase(
    'a-s4',
    's4',
    'S4 Linked Lists',
    'Week 5-6',
    'Tier 1 MUST — pointer discipline and in-place manipulation',
    'Why does Floyd cycle detection find the cycle entrance?',
    [
      {
        title: 'Tier 1: Linked Lists',
        tag: 'MUST',
        items: ['Reversal', 'Cycle detection', 'Dummy nodes', 'Fast / slow pointers'],
      },
    ],
    {
      problemsTarget: 10,
      classicsNote: 'Reverse List, Detect Cycle, Merge Two Sorted Lists, Remove Nth From End',
    }
  ),
  makePhase(
    'a-s5',
    's5',
    'S5 Stacks and Queues',
    'Week 6-7',
    'Tier 1 MUST — next greater element & sliding window extrema',
    'Why is a monotonic deque O(n) amortized for sliding window max?',
    [
      {
        title: 'Tier 1: Stacks and Queues',
        tag: 'MUST',
        items: ['Monotonic stack', 'Deque operations'],
      },
    ],
    {
      problemsTarget: 10,
      classicsNote: 'Valid Parentheses, Min Stack, Daily Temperatures, Sliding Window Maximum',
    }
  ),
  makePhase(
    'a-s6',
    's6',
    'S6 Trees',
    'Week 7-9',
    'Tier 1 MUST — recursive thinking and traversals',
    'How do you validate a BST without using extra O(n) space?',
    [
      {
        title: 'Tier 1: Trees',
        tag: 'MUST',
        items: [
          'Binary trees',
          'Binary Search Trees (BST)',
          'In-order traversal (recursive and iterative)',
          'Pre-order traversal (recursive and iterative)',
          'Post-order traversal (recursive and iterative)',
          'Level-order traversal',
        ],
      },
    ],
    {
      problemsTarget: 20,
      classicsNote:
        'Max Depth, Invert Tree, Validate BST, Lowest Common Ancestor, Diameter of Binary Tree',
    }
  ),
  makePhase(
    'a-s7',
    's7',
    'S7 Recursion and Backtracking',
    'Week 9-10',
    'Tier 1 MUST — decision trees and pruning',
    'How do you handle duplicates in subsets/combination sum?',
    [
      {
        title: 'Tier 1: Recursion and Backtracking',
        tag: 'MUST',
        items: ['Subsets', 'Permutations', 'Combinations'],
      },
    ],
    {
      problemsTarget: 8,
      classicsNote: 'Subsets, Permutations, Combination Sum, Generate Parentheses',
    }
  ),
  makePhase(
    'a-s8',
    's8',
    'S8 Graph Basics',
    'Week 10-11',
    'Tier 1 MUST — grids, dependencies, shortest unweighted paths',
    'When do you prefer BFS over DFS?',
    [
      {
        title: 'Tier 1: Graph Basics',
        tag: 'MUST',
        items: [
          'Adjacency list representation',
          'Adjacency matrix representation',
          'DFS',
          'BFS',
          'DFS for connected components',
          'BFS for shortest path',
        ],
      },
    ],
    {
      problemsTarget: 10,
      classicsNote: 'Number of Islands, Clone Graph, Rotting Oranges, Course Schedule',
    }
  ),
  makePhase(
    'a-s9',
    's9',
    'S9 DP 1D',
    'Week 11-13',
    'Tier 1 MUST — state definition + transition + base cases',
    'How do you convert top-down memoization to bottom-up tabulation?',
    [
      {
        title: 'Tier 1: DP 1D',
        tag: 'MUST',
        items: ['Climbing stairs', 'House robber', 'Coin change'],
      },
    ],
    {
      problemsTarget: 10,
      classicsNote: 'Longest Increasing Subsequence, Word Break, Decode Ways',
    }
  ),
  makePhase(
    'a-s10',
    's10',
    'S10 Heaps and Top-K',
    'Week 13-14',
    'Tier 2 GOOD — streaming medians and priority scheduling',
    'Why is heapify O(n) instead of O(n log n)?',
    [
      {
        title: 'Tier 2: Heaps and Top-K',
        tag: 'GOOD',
        items: ['Min heap', 'Max heap', 'Heapify operation', 'Top K problems'],
      },
    ],
    {
      problemsTarget: 8,
      classicsNote: 'Kth Largest Element, Merge K Sorted Lists, Median from Data Stream',
    }
  ),
  makePhase(
    'a-s11',
    's11',
    'S11 Greedy and Intervals',
    'Week 14-15',
    'Tier 2 GOOD — sort by start or end time and prove locally optimal choice',
    'When do you sort intervals by end time vs start time?',
    [
      {
        title: 'Tier 2: Greedy and Intervals',
        tag: 'GOOD',
        items: ['Interval problems', 'Activity selection'],
      },
    ],
    {
      problemsTarget: 8,
      classicsNote: 'Merge Intervals, Meeting Rooms II, Jump Game',
    }
  ),
  makePhase(
    'a-s12',
    's12',
    'S12 Sorting',
    'Week 15',
    'Tier 2 GOOD — divide-and-conquer sorting guarantees and tradeoffs',
    'QuickSort worst case vs MergeSort space complexity?',
    [
      {
        title: 'Tier 2: Sorting',
        tag: 'GOOD',
        items: [
          'Quicksort',
          'Mergesort',
          'Time complexity analysis',
          'Space complexity analysis',
        ],
      },
    ],
    {
      problemsTarget: 3,
    }
  ),
  makePhase(
    'a-s13',
    's13',
    'S13 DP 2D and Topological Sort',
    'Week 15-17',
    'Tier 2 GOOD — 2-sequence DP tables and Kahn DAG ordering',
    "How does Kahn's algorithm detect a cycle in a directed graph?",
    [
      {
        title: 'Tier 2: DP 2D and Topological Sort',
        tag: 'GOOD',
        items: ['Longest common subsequence', 'Knapsack problem', 'Topological sort'],
      },
    ],
    {
      problemsTarget: 10,
    }
  ),
  makePhase(
    'a-s14',
    's14',
    'S14 Optional',
    'Week 18+',
    'Tier 3 BONUS — stretch topics once Tier 1 and Tier 2 are solid',
    'When does Dijkstra fail, and how does Union-Find path compression work?',
    [
      {
        title: 'Tier 3: Optional',
        tag: 'BONUS',
        items: [
          'Tries: basic implementation and prefix searching',
          'Edit distance',
          "Dijkstra's algorithm",
          'Union-Find',
        ],
      },
    ]
  ),
];

export const SEED_ROADMAP_TRACKS: RoadmapTrack[] = [
  {
    id: 'trackB',
    name: 'CS, Backend and AI',
    shortName: 'Track B',
    description:
      'Systems, databases, backend engineering, security, distributed scaling, and production AI.',
    phases: trackBPhases,
  },
  {
    id: 'trackA',
    name: 'DSA',
    shortName: 'Track A',
    description: 'Frequency-ordered coding interview patterns (~145 problems across 3 tiers).',
    phases: trackAPhases,
    skipNote:
      'Segment trees, Fenwick trees, heavy math / number theory, Floyd-Warshall, Bellman-Ford, advanced competitive programming.',
  },
];

export const HOW_TO_USE_POINTS = [
  'Tick a topic only when you can explain it without looking.',
  'Daily plan: 2 hrs DSA + 1.5 hrs CS/Backend + 45 min AI or project work + 30 min revision.',
  'Revise on day 1, 7 and 30.',
  'Start applying off-campus from week 16.',
];

export const SCRAPBOOK_AVATARS = [
  { id: 'sticker:owl', label: 'Night Owl', glyph: '🦉', bg: '#f2b134' },
  { id: 'sticker:rocket', label: 'Launch', glyph: '🚀', bg: '#e4572e' },
  { id: 'sticker:coffee', label: 'Espresso', glyph: '☕', bg: '#d9c3a0' },
  { id: 'sticker:terminal', label: 'Shell', glyph: '⌨️', bg: '#2a9d8f' },
  { id: 'sticker:notebook', label: 'Journal', glyph: '📓', bg: '#4ea8de' },
  { id: 'sticker:sparkles', label: 'AI Builder', glyph: '✨', bg: '#8e6bbf' },
  { id: 'sticker:cat', label: 'Debug Cat', glyph: '🐱', bg: '#f4a7b9' },
  { id: 'sticker:compass', label: 'Explorer', glyph: '🧭', bg: '#2a9d8f' },
];
