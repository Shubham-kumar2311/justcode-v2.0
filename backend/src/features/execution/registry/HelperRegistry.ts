import { HelperName } from '../../problems/problem.model';

// ─── Helper Template Registry ─────────────────────────────────────────────────
//
// Maps helper name → language → source code string.
// These are injected BEFORE the user's Solution class during source composition.
// Each snippet must be self-contained and compile independently.
//
// Java  : compiles with Java 17
// C++   : compiles with C++17 (g++ -std=c++17)
// Python: runs on Python 3
// JS    : runs on Node.js

type LangMap = Record<string, string>;

const helpers: Record<HelperName, LangMap> = {

  // ── ListNode ────────────────────────────────────────────────────────────────
  ListNode: {
    java: [
      'class ListNode {',
      '    int val;',
      '    ListNode next;',
      '    ListNode() {}',
      '    ListNode(int val) { this.val = val; }',
      '    ListNode(int val, ListNode next) { this.val = val; this.next = next; }',
      '}',
    ].join('\n'),

    cpp: [
      'struct ListNode {',
      '    int val;',
      '    ListNode *next;',
      '    ListNode() : val(0), next(nullptr) {}',
      '    ListNode(int x) : val(x), next(nullptr) {}',
      '    ListNode(int x, ListNode *next) : val(x), next(next) {}',
      '};',
    ].join('\n'),

    python: [
      'class ListNode:',
      '    def __init__(self, val=0, next=None):',
      '        self.val = val',
      '        self.next = next',
    ].join('\n'),

    javascript: [
      'function ListNode(val, next) {',
      '    this.val = (val === undefined ? 0 : val);',
      '    this.next = (next === undefined ? null : next);',
      '}',
    ].join('\n'),
  },

  // ── TreeNode ────────────────────────────────────────────────────────────────
  TreeNode: {
    java: [
      'class TreeNode {',
      '    int val;',
      '    TreeNode left;',
      '    TreeNode right;',
      '    TreeNode() {}',
      '    TreeNode(int val) { this.val = val; }',
      '    TreeNode(int val, TreeNode left, TreeNode right) {',
      '        this.val = val;',
      '        this.left = left;',
      '        this.right = right;',
      '    }',
      '}',
    ].join('\n'),

    cpp: [
      'struct TreeNode {',
      '    int val;',
      '    TreeNode *left;',
      '    TreeNode *right;',
      '    TreeNode() : val(0), left(nullptr), right(nullptr) {}',
      '    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}',
      '    TreeNode(int x, TreeNode *left, TreeNode *right)',
      '        : val(x), left(left), right(right) {}',
      '};',
    ].join('\n'),

    python: [
      'class TreeNode:',
      '    def __init__(self, val=0, left=None, right=None):',
      '        self.val = val',
      '        self.left = left',
      '        self.right = right',
    ].join('\n'),

    javascript: [
      'function TreeNode(val, left, right) {',
      '    this.val = (val === undefined ? 0 : val);',
      '    this.left = (left === undefined ? null : left);',
      '    this.right = (right === undefined ? null : right);',
      '}',
    ].join('\n'),
  },

  // ── Node (N-ary Tree) ───────────────────────────────────────────────────────
  // Used by: N-ary Tree Preorder/Postorder, Serialize N-ary Tree, etc.
  Node: {
    java: [
      'class Node {',
      '    public int val;',
      '    public java.util.List<Node> children;',
      '    public Node() {}',
      '    public Node(int val) { this.val = val; }',
      '    public Node(int val, java.util.List<Node> children) {',
      '        this.val = val;',
      '        this.children = children;',
      '    }',
      '}',
    ].join('\n'),

    cpp: [
      'class Node {',
      'public:',
      '    int val;',
      '    std::vector<Node*> children;',
      '    Node() {}',
      '    Node(int _val) { val = _val; }',
      '    Node(int _val, std::vector<Node*> _children) {',
      '        val = _val;',
      '        children = _children;',
      '    }',
      '};',
    ].join('\n'),

    python: [
      'class Node:',
      '    def __init__(self, val=None, children=None):',
      '        self.val = val',
      '        self.children = children if children is not None else []',
    ].join('\n'),

    javascript: [
      'function Node(val, children) {',
      '    this.val = val;',
      '    this.children = children !== undefined ? children : [];',
      '}',
    ].join('\n'),
  },

  // ── RandomNode (Linked List with Random Pointer) ────────────────────────────
  // Used by: Copy List with Random Pointer (LeetCode 138)
  // NOTE: Class is named "Node" in the generated source (matches LeetCode standard)
  RandomNode: {
    java: [
      'class Node {',
      '    int val;',
      '    Node next;',
      '    Node random;',
      '    public Node(int val) {',
      '        this.val = val;',
      '        this.next = null;',
      '        this.random = null;',
      '    }',
      '}',
    ].join('\n'),

    cpp: [
      'class Node {',
      'public:',
      '    int val;',
      '    Node* next;',
      '    Node* random;',
      '    Node(int _val) {',
      '        val = _val;',
      '        next = nullptr;',
      '        random = nullptr;',
      '    }',
      '};',
    ].join('\n'),

    python: [
      'class Node:',
      '    def __init__(self, x: int, next=None, random=None):',
      '        self.val = int(x)',
      '        self.next = next',
      '        self.random = random',
    ].join('\n'),

    javascript: [
      'function Node(val, next, random) {',
      '    this.val = val;',
      '    this.next = next !== undefined ? next : null;',
      '    this.random = random !== undefined ? random : null;',
      '}',
    ].join('\n'),
  },

  // ── Interval ────────────────────────────────────────────────────────────────
  // Used by: Merge Intervals, Insert Interval, etc.
  Interval: {
    java: [
      'class Interval {',
      '    int start;',
      '    int end;',
      '    Interval() { start = 0; end = 0; }',
      '    Interval(int s, int e) { start = s; end = e; }',
      '}',
    ].join('\n'),

    cpp: [
      'struct Interval {',
      '    int start;',
      '    int end;',
      '    Interval() : start(0), end(0) {}',
      '    Interval(int s, int e) : start(s), end(e) {}',
      '};',
    ].join('\n'),

    python: [
      'class Interval:',
      '    def __init__(self, start=0, end=0):',
      '        self.start = start',
      '        self.end = end',
    ].join('\n'),

    javascript: [
      'function Interval(start, end) {',
      '    this.start = start !== undefined ? start : 0;',
      '    this.end = end !== undefined ? end : 0;',
      '}',
    ].join('\n'),
  },
};

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * Returns the helper class source code for a given helper name and language.
 * Returns an empty string if the helper or language is not found.
 */
export function getHelper(name: string, lang: string): string {
  return (helpers as Record<string, LangMap>)[name]?.[lang] ?? '';
}

/**
 * Returns source code for all required helpers joined by a blank line.
 * Order is preserved from the requiredHelpers array.
 */
export function getHelpers(names: string[], lang: string): string {
  return names
    .map((name) => getHelper(name, lang))
    .filter((code) => code.length > 0)
    .join('\n\n');
}
