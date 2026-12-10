export const additionalQuestions = [
  {
    "title": "Round-robin service",
    "description": "Three jobs each need 4 ms. With a 2 ms quantum, all arrive at time zero. At what time in ms does the first job finish?",
    "type": "NUMERICAL" as const,
    "categoryId": "os",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 8",
    "options": [
      {
        "text": "8",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Page offset",
    "description": "A system uses 8 KiB pages and byte addresses. How many bits specify the offset?",
    "type": "NUMERICAL" as const,
    "categoryId": "os",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 13",
    "options": [
      {
        "text": "13",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Disk blocks",
    "description": "How many 4 KiB blocks are required to store a 17 KiB file without compression?",
    "type": "NUMERICAL" as const,
    "categoryId": "os",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 5",
    "options": [
      {
        "text": "5",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Working set",
    "description": "A process accesses pages 2, 3, 2, 5, 3 in its last five references. What is the working-set size?",
    "type": "NUMERICAL" as const,
    "categoryId": "os",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 3",
    "options": [
      {
        "text": "3",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Address translation",
    "description": "Page 3 maps to frame 7. With a page size of 256 bytes and offset 12, what is the physical byte address?",
    "type": "NUMERICAL" as const,
    "categoryId": "os",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 1804",
    "options": [
      {
        "text": "1804",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Subnet hosts",
    "description": "How many usable host addresses are in a conventional IPv4 /27 subnet?",
    "type": "NUMERICAL" as const,
    "categoryId": "cn",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 30",
    "options": [
      {
        "text": "30",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Packet serialization",
    "description": "How many milliseconds does it take to serialize 1500 bytes at 12 megabits per second (decimal)?",
    "type": "NUMERICAL" as const,
    "categoryId": "cn",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 1",
    "options": [
      {
        "text": "1",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Window throughput",
    "description": "A sender transmits at most 6000 bytes per 30 ms round trip. What is its limit in bytes per second?",
    "type": "NUMERICAL" as const,
    "categoryId": "cn",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 200000",
    "options": [
      {
        "text": "200000",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Prefix split",
    "description": "How many /28 subnets fit in a /24 IPv4 network?",
    "type": "NUMERICAL" as const,
    "categoryId": "cn",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 16",
    "options": [
      {
        "text": "16",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Directed edges",
    "description": "What is the maximum number of edges in a simple directed graph with 7 vertices and no self-loops?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 42",
    "options": [
      {
        "text": "42",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Tree leaves",
    "description": "A full binary tree has 17 internal nodes. How many leaves does it have?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 18",
    "options": [
      {
        "text": "18",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Heap parent",
    "description": "In a zero-indexed binary heap, what is the parent index of index 24?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 11",
    "options": [
      {
        "text": "11",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Hash load",
    "description": "A table has 40 buckets and 30 stored entries. What is its load factor?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 0.75",
    "options": [
      {
        "text": "0.75",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Loop count",
    "description": "A loop visits i from 1 through 6. For each i, a second loop runs i times. How many inner iterations occur?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 21",
    "options": [
      {
        "text": "21",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Graph traversal",
    "description": "A connected undirected tree has 19 vertices. If every edge is traversed once in each direction, how many traversals occur?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 36",
    "options": [
      {
        "text": "36",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Cartesian join",
    "description": "Two tables have 7 and 9 rows. How many rows does their CROSS JOIN return?",
    "type": "NUMERICAL" as const,
    "categoryId": "dbms",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 63",
    "options": [
      {
        "text": "63",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Grouped count",
    "description": "A table contains groups A,A,B,C,C,C. How many rows remain after GROUP BY group_key HAVING COUNT(*) >= 2?",
    "type": "NUMERICAL" as const,
    "categoryId": "dbms",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 2",
    "options": [
      {
        "text": "2",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Nullable column",
    "description": "For the values NULL, 4, NULL, 0, 8, what does COUNT(value) return?",
    "type": "NUMERICAL" as const,
    "categoryId": "dbms",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 3",
    "options": [
      {
        "text": "3",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Matching rows",
    "description": "For a single join key, the left table has 3 matching rows and the right table has 4. How many inner join rows result?",
    "type": "NUMERICAL" as const,
    "categoryId": "dbms",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 12",
    "options": [
      {
        "text": "12",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Discount sequence",
    "description": "An item priced at 800 receives successive discounts of 10% and 25%. What is its final price?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 540",
    "options": [
      {
        "text": "540",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Worker capacity",
    "description": "Six workers complete a job in 15 days. At the same per-worker rate, how many days do ten workers need?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 9",
    "options": [
      {
        "text": "9",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Relative speed",
    "description": "Two cyclists travel toward each other at 12 and 18 km/h. Starting 75 km apart, after how many hours do they meet?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 2.5",
    "options": [
      {
        "text": "2.5",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Weighted mean",
    "description": "Eight scores average 70 and twelve average 80. What is the combined mean?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 76",
    "options": [
      {
        "text": "76",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Committee selection",
    "description": "How many distinct unordered three-person committees can be chosen from eight people?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 56",
    "options": [
      {
        "text": "56",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Clock angle",
    "description": "What is the smaller angle in degrees between the hands of a clock at 3:30?",
    "type": "NUMERICAL" as const,
    "categoryId": "reasoning",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 75",
    "options": [
      {
        "text": "75",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Bit parity",
    "description": "In the 8-bit representation of decimal 173, how many bits are set to one?",
    "type": "NUMERICAL" as const,
    "categoryId": "reasoning",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 5",
    "options": [
      {
        "text": "5",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Map transform",
    "description": "Starting with 3, repeatedly apply x = 2x + 1. What is x after four applications?",
    "type": "NUMERICAL" as const,
    "categoryId": "reasoning",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 63",
    "options": [
      {
        "text": "63",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Queue trace",
    "description": "An empty FIFO queue enqueues 4, 8, 2, dequeues twice, then enqueues 7. What value is at the front?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 2",
    "options": [
      {
        "text": "2",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Stack trace",
    "description": "Push 2, push 5, pop once, push 9, then pop once. What value remains at the top?",
    "type": "NUMERICAL" as const,
    "categoryId": "dsa",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 2",
    "options": [
      {
        "text": "2",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Parity count",
    "description": "How many even integers lie in the closed interval from 13 to 57?",
    "type": "NUMERICAL" as const,
    "categoryId": "aptitude",
    "topic": "Applied problems",
    "difficulty": "MEDIUM" as const,
    "marks": 4,
    "negativeMarks": 0,
    "explanation": "Answer: 22",
    "options": [
      {
        "text": "22",
        "isCorrect": true,
        "order": 1
      }
    ]
  },
  {
    "title": "Run lengths",
    "description": "For one nonempty line of lowercase letters, output the lengths of consecutive equal-character runs, separated by spaces.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "aaabbc",
        "expectedOutput": "3 2 1",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "a",
        "expectedOutput": "1",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "abbbaa",
        "expectedOutput": "1 3 2",
        "isHidden": true,
        "points": 1
      }
    ]
  },
  {
    "title": "First missing positive",
    "description": "Given space-separated integers, output the smallest positive integer absent from the list.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "3 4 -1 1",
        "expectedOutput": "2",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "1 2 3",
        "expectedOutput": "4",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "-2 0 2",
        "expectedOutput": "1",
        "isHidden": true,
        "points": 1
      }
    ]
  },
  {
    "title": "Stable distinct values",
    "description": "Given space-separated integers, output each distinct value once in first-appearance order.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "2 1 2 5",
        "expectedOutput": "2 1 5",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "7 7",
        "expectedOutput": "7",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "0 -1 0 4",
        "expectedOutput": "0 -1 4",
        "isHidden": true,
        "points": 1
      }
    ]
  },
  {
    "title": "Adjacent changes",
    "description": "Given one nonempty lowercase string, count positions whose character differs from the preceding character.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "abba",
        "expectedOutput": "2",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "z",
        "expectedOutput": "0",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "abab",
        "expectedOutput": "3",
        "isHidden": true,
        "points": 1
      }
    ]
  },
  {
    "title": "Prefix balances",
    "description": "Given space-separated signed integers, output all cumulative sums separated by spaces.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "2 -4 3",
        "expectedOutput": "2 -2 1",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "0",
        "expectedOutput": "0",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "-1 -3 9",
        "expectedOutput": "-1 -4 5",
        "isHidden": true,
        "points": 1
      }
    ]
  },
  {
    "title": "Second distinct largest",
    "description": "Given at least two distinct space-separated integers, print the second largest distinct value.",
    "type": "PROGRAMMING" as const,
    "categoryId": "dsa",
    "topic": "Programming",
    "difficulty": "MEDIUM" as const,
    "marks": 10,
    "negativeMarks": 0,
    "explanation": "",
    "testCases": [
      {
        "input": "4 4 2 3",
        "expectedOutput": "3",
        "isHidden": false,
        "points": 1
      },
      {
        "input": "-2 -8",
        "expectedOutput": "-8",
        "isHidden": true,
        "points": 1
      },
      {
        "input": "0 9 9 -1",
        "expectedOutput": "0",
        "isHidden": true,
        "points": 1
      }
    ]
  }
]
