import { IProblemMetadata, IProblemParameter } from '../../problems/problem.model';

// ─── Type Normalization ────────────────────────────────────────────────────────

/**
 * Normalises a metadata type string to a canonical form used in switch cases.
 * Handles Java generics, C++ templates, and Python type hints.
 */
function normalizeType(type: string): string {
  const t = type.trim();
  const aliases: Record<string, string> = {
    // Java boxed types
    Integer:                  'int',
    Long:                     'long',
    Double:                   'double',
    Float:                    'float',
    Boolean:                  'boolean',
    Character:                'char',
    // Java generic lists → array form
    'List<Integer>':          'int[]',
    'List<Long>':             'long[]',
    'List<Double>':           'double[]',
    'List<String>':           'String[]',
    'List<Character>':        'char[]',
    'List<List<Integer>>':    'int[][]',
    'List<List<String>>':     'String[][]',
    'ArrayList<Integer>':     'int[]',
    'ArrayList<String>':      'String[]',
    // C++ vector types
    'vector<int>':            'int[]',
    'vector<long>':           'long[]',
    'vector<long long>':      'long[]',
    'vector<double>':         'double[]',
    'vector<string>':         'String[]',
    'vector<bool>':           'boolean[]',
    'vector<vector<int>>':    'int[][]',
    'vector<vector<string>>': 'String[][]',
    // Python type hints
    'List[int]':              'int[]',
    'List[str]':              'String[]',
    'List[List[int]]':        'int[][]',
    'Optional[int]':          'int',
    'Optional[str]':          'String',
  };
  return aliases[t] ?? t;
}

// ─── Helpers Needed Detection ─────────────────────────────────────────────────

function needsList(params: IProblemParameter[], ret: string): boolean {
  const all = [...params.map((p) => p.type), ret];
  return all.some((t) => normalizeType(t) === 'ListNode');
}

function needsTree(params: IProblemParameter[], ret: string): boolean {
  const all = [...params.map((p) => p.type), ret];
  return all.some((t) => normalizeType(t) === 'TreeNode');
}

// ─── Java Driver ──────────────────────────────────────────────────────────────

function javaParamRead(p: IProblemParameter): string {
  const nt = normalizeType(p.type);
  const n = p.name;
  switch (nt) {
    case 'int':
      return `            int ${n} = Integer.parseInt(br.readLine().trim());`;
    case 'long':
      return `            long ${n} = Long.parseLong(br.readLine().trim());`;
    case 'double':
    case 'float':
      return `            double ${n} = Double.parseDouble(br.readLine().trim());`;
    case 'boolean':
      return `            boolean ${n} = Boolean.parseBoolean(br.readLine().trim());`;
    case 'String':
    case 'string':
      return `            String ${n} = br.readLine();`;
    case 'char':
      return `            char ${n} = br.readLine().trim().charAt(0);`;
    case 'char[]':
      return `            char[] ${n} = br.readLine().trim().toCharArray();`;
    case 'int[]':
      return [
        `            int _${n}_len = Integer.parseInt(br.readLine().trim());`,
        `            int[] ${n} = new int[_${n}_len];`,
        `            if (_${n}_len > 0) {`,
        `                String[] _${n}_parts = br.readLine().trim().split("\\\\s+");`,
        `                for (int i = 0; i < _${n}_len; i++) ${n}[i] = Integer.parseInt(_${n}_parts[i]);`,
        `            }`,
      ].join('\n');
    case 'long[]':
      return [
        `            int _${n}_len = Integer.parseInt(br.readLine().trim());`,
        `            long[] ${n} = new long[_${n}_len];`,
        `            if (_${n}_len > 0) {`,
        `                String[] _${n}_parts = br.readLine().trim().split("\\\\s+");`,
        `                for (int i = 0; i < _${n}_len; i++) ${n}[i] = Long.parseLong(_${n}_parts[i]);`,
        `            }`,
      ].join('\n');
    case 'double[]':
      return [
        `            int _${n}_len = Integer.parseInt(br.readLine().trim());`,
        `            double[] ${n} = new double[_${n}_len];`,
        `            if (_${n}_len > 0) {`,
        `                String[] _${n}_parts = br.readLine().trim().split("\\\\s+");`,
        `                for (int i = 0; i < _${n}_len; i++) ${n}[i] = Double.parseDouble(_${n}_parts[i]);`,
        `            }`,
      ].join('\n');
    case 'String[]':
      return [
        `            int _${n}_len = Integer.parseInt(br.readLine().trim());`,
        `            String[] ${n} = new String[_${n}_len];`,
        `            for (int i = 0; i < _${n}_len; i++) ${n}[i] = br.readLine();`,
      ].join('\n');
    case 'int[][]':
      return [
        `            String[] _${n}_dims = br.readLine().trim().split("\\\\s+");`,
        `            int _${n}_rows = Integer.parseInt(_${n}_dims[0]);`,
        `            int _${n}_cols = Integer.parseInt(_${n}_dims[1]);`,
        `            int[][] ${n} = new int[_${n}_rows][_${n}_cols];`,
        `            for (int i = 0; i < _${n}_rows; i++) {`,
        `                String[] _${n}_row = br.readLine().trim().split("\\\\s+");`,
        `                for (int j = 0; j < _${n}_cols; j++) ${n}[i][j] = Integer.parseInt(_${n}_row[j]);`,
        `            }`,
      ].join('\n');
    case 'ListNode':
      return `            ListNode ${n} = _buildList(br);`;
    case 'TreeNode':
      return `            TreeNode ${n} = _buildTree(br);`;
    default:
      return `            // TODO: unsupported param type "${p.type}" for "${n}"`;
  }
}

function javaPrint(returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void')      return '            // void — no output';
  if (nt === 'int[]')     return '            System.out.println(java.util.Arrays.toString(_result));';
  if (nt === 'long[]')    return '            System.out.println(java.util.Arrays.toString(_result));';
  if (nt === 'double[]')  return '            System.out.println(java.util.Arrays.toString(_result));';
  if (nt === 'String[]')  return '            System.out.println(java.util.Arrays.toString(_result));';
  if (nt === 'int[][]')   return '            System.out.println(java.util.Arrays.deepToString(_result));';
  if (nt === 'String[][]')return '            System.out.println(java.util.Arrays.deepToString(_result));';
  if (nt === 'ListNode')  return '            System.out.println(_listToStr(_result));';
  if (nt === 'TreeNode')  return '            System.out.println(_treeToStr(_result));';
  if (nt === 'boolean')   return '            System.out.println(_result);';
  return                         '            System.out.println(_result);';
}

function composeJavaDriver(meta: IProblemMetadata): string {
  const { functionName, returnType, parameters } = meta;
  const nt = normalizeType(returnType);
  const hasVoid = nt === 'void';
  const callArgs = parameters.map((p) => p.name).join(', ');
  const callLine = hasVoid
    ? `            solution.${functionName}(${callArgs});`
    : `            ${returnType} _result = solution.${functionName}(${callArgs});`;

  const paramReads = parameters.map(javaParamRead).join('\n');
  const printLine = hasVoid ? '' : javaPrint(returnType);

  const wantsListUtil = needsList(parameters, returnType);
  const wantsTreeUtil = needsTree(parameters, returnType);

  const listUtils = wantsListUtil ? [
    '    private static ListNode _buildList(java.io.BufferedReader br) throws Exception {',
    '        int n = Integer.parseInt(br.readLine().trim());',
    '        if (n == 0) return null;',
    '        String[] vals = br.readLine().trim().split("\\\\s+");',
    '        ListNode dummy = new ListNode(0), cur = dummy;',
    '        for (String v : vals) { cur.next = new ListNode(Integer.parseInt(v)); cur = cur.next; }',
    '        return dummy.next;',
    '    }',
    '    private static String _listToStr(ListNode head) {',
    '        StringBuilder sb = new StringBuilder();',
    '        while (head != null) { if (sb.length() > 0) sb.append("->"); sb.append(head.val); head = head.next; }',
    '        return sb.toString();',
    '    }',
  ].join('\n') : '';

  const treeUtils = wantsTreeUtil ? [
    '    private static TreeNode _buildTree(java.io.BufferedReader br) throws Exception {',
    '        int n = Integer.parseInt(br.readLine().trim());',
    '        if (n == 0) return null;',
    '        String[] vals = br.readLine().trim().split("\\\\s+");',
    '        if (vals[0].equals("null")) return null;',
    '        TreeNode root = new TreeNode(Integer.parseInt(vals[0]));',
    '        java.util.Queue<TreeNode> q = new java.util.LinkedList<>();',
    '        q.offer(root);',
    '        int i = 1;',
    '        while (!q.isEmpty() && i < vals.length) {',
    '            TreeNode node = q.poll();',
    '            if (i < vals.length && !vals[i].equals("null")) { node.left = new TreeNode(Integer.parseInt(vals[i])); q.offer(node.left); } i++;',
    '            if (i < vals.length && !vals[i].equals("null")) { node.right = new TreeNode(Integer.parseInt(vals[i])); q.offer(node.right); } i++;',
    '        }',
    '        return root;',
    '    }',
    '    private static String _treeToStr(TreeNode root) {',
    '        if (root == null) return "[]";',
    '        StringBuilder sb = new StringBuilder("[");',
    '        java.util.Queue<TreeNode> q = new java.util.LinkedList<>();',
    '        q.offer(root);',
    '        while (!q.isEmpty()) {',
    '            TreeNode nd = q.poll();',
    '            if (nd == null) { sb.append("null,"); continue; }',
    '            sb.append(nd.val).append(",");',
    '            q.offer(nd.left); q.offer(nd.right);',
    '        }',
    '        String s = sb.toString().replaceAll("(,?null)*,$", "");',
    '        return s + "]";',
    '    }',
  ].join('\n') : '';

  const utils = [listUtils, treeUtils].filter(Boolean).join('\n');

  return [
    'public class Main {',
    utils ? utils : '',
    '    public static void main(String[] args) throws Exception {',
    '        java.io.BufferedReader br = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));',
    '        int T = Integer.parseInt(br.readLine().trim());',
    '        Solution solution = new Solution();',
    '        for (int _t = 0; _t < T; _t++) {',
    paramReads,
    callLine,
    printLine,
    '        }',
    '    }',
    '}',
  ].filter((l) => l !== '').join('\n');
}

// ─── C++ Driver ───────────────────────────────────────────────────────────────

function cppParamRead(p: IProblemParameter): string {
  const nt = normalizeType(p.type);
  const n = p.name;
  switch (nt) {
    case 'int':      return `        int ${n}; cin >> ${n};`;
    case 'long':     return `        long long ${n}; cin >> ${n};`;
    case 'double':
    case 'float':    return `        double ${n}; cin >> ${n};`;
    case 'boolean':  return `        string _${n}_s; cin >> _${n}_s; bool ${n} = (_${n}_s == "true");`;
    case 'String':
    case 'string':   return `        string ${n}; cin >> ${n};`;
    case 'char':     return `        char ${n}; cin >> ${n};`;
    case 'int[]':
      return [
        `        int _${n}_len; cin >> _${n}_len;`,
        `        vector<int> ${n}(_${n}_len);`,
        `        for (int i = 0; i < _${n}_len; i++) cin >> ${n}[i];`,
      ].join('\n');
    case 'long[]':
      return [
        `        int _${n}_len; cin >> _${n}_len;`,
        `        vector<long long> ${n}(_${n}_len);`,
        `        for (int i = 0; i < _${n}_len; i++) cin >> ${n}[i];`,
      ].join('\n');
    case 'double[]':
      return [
        `        int _${n}_len; cin >> _${n}_len;`,
        `        vector<double> ${n}(_${n}_len);`,
        `        for (int i = 0; i < _${n}_len; i++) cin >> ${n}[i];`,
      ].join('\n');
    case 'String[]':
      return [
        `        int _${n}_len; cin >> _${n}_len;`,
        `        vector<string> ${n}(_${n}_len);`,
        `        for (int i = 0; i < _${n}_len; i++) cin >> ${n}[i];`,
      ].join('\n');
    case 'int[][]':
      return [
        `        int _${n}_rows, _${n}_cols; cin >> _${n}_rows >> _${n}_cols;`,
        `        vector<vector<int>> ${n}(_${n}_rows, vector<int>(_${n}_cols));`,
        `        for (int i = 0; i < _${n}_rows; i++) for (int j = 0; j < _${n}_cols; j++) cin >> ${n}[i][j];`,
      ].join('\n');
    case 'ListNode':
      return [
        `        int _${n}_len; cin >> _${n}_len;`,
        `        ListNode* ${n} = nullptr;`,
        `        if (_${n}_len > 0) {`,
        `            ListNode* _${n}_dummy = new ListNode(0), *_${n}_cur = _${n}_dummy;`,
        `            for (int i = 0; i < _${n}_len; i++) { int v; cin >> v; _${n}_cur->next = new ListNode(v); _${n}_cur = _${n}_cur->next; }`,
        `            ${n} = _${n}_dummy->next;`,
        `        }`,
      ].join('\n');
    case 'TreeNode':
      return [
        `        int _${n}_cnt; cin >> _${n}_cnt;`,
        `        TreeNode* ${n} = nullptr;`,
        `        if (_${n}_cnt > 0) {`,
        `            vector<string> _${n}_vals(_${n}_cnt);`,
        `            for (int i = 0; i < _${n}_cnt; i++) cin >> _${n}_vals[i];`,
        `            ${n} = _${n}_vals[0] == "null" ? nullptr : new TreeNode(stoi(_${n}_vals[0]));`,
        `            queue<TreeNode*> _${n}_q;`,
        `            if (${n}) _${n}_q.push(${n});`,
        `            int i = 1;`,
        `            while (!_${n}_q.empty() && i < _${n}_cnt) {`,
        `                TreeNode* nd = _${n}_q.front(); _${n}_q.pop();`,
        `                if (i < _${n}_cnt && _${n}_vals[i] != "null") { nd->left = new TreeNode(stoi(_${n}_vals[i])); _${n}_q.push(nd->left); } i++;`,
        `                if (i < _${n}_cnt && _${n}_vals[i] != "null") { nd->right = new TreeNode(stoi(_${n}_vals[i])); _${n}_q.push(nd->right); } i++;`,
        `            }`,
        `        }`,
      ].join('\n');
    default:
      return `        // TODO: unsupported type "${p.type}" for "${n}"`;
  }
}

function cppPrint(returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void')     return '        // void — no output';
  if (nt === 'boolean')  return '        cout << (_result ? "true" : "false") << "\\n";';
  if (nt === 'int[]')    return '        cout << "["; for(int i=0;i<(int)_result.size();i++){if(i)cout<<", ";cout<<_result[i];} cout<<"]\\n";';
  if (nt === 'String[]') return '        cout << "["; for(int i=0;i<(int)_result.size();i++){if(i)cout<<", ";cout<<_result[i];} cout<<"]\\n";';
  if (nt === 'int[][]')  return '        cout<<"[";for(int i=0;i<(int)_result.size();i++){if(i)cout<<", ";cout<<"[";for(int j=0;j<(int)_result[i].size();j++){if(j)cout<<", ";cout<<_result[i][j];}cout<<"]";}cout<<"]\\n";';
  if (nt === 'ListNode') return '        for(ListNode* _n=_result;_n;_n=_n->next){if(_n!=_result)cout<<"->";cout<<_n->val;} cout<<"\\n";';
  return '        cout << _result << "\\n";';
}

function composeCppDriver(meta: IProblemMetadata): string {
  const { functionName, returnType, parameters } = meta;
  const nt = normalizeType(returnType);
  const hasVoid = nt === 'void';
  const callArgs = parameters.map((p) => p.name).join(', ');

  const cppReturnType = returnType
    .replace('int[]', 'vector<int>')
    .replace('String[]', 'vector<string>')
    .replace('int[][]', 'vector<vector<int>>')
    .replace('String', 'string')
    .replace('boolean', 'bool');

  const callLine = hasVoid
    ? `        solution.${functionName}(${callArgs});`
    : `        ${cppReturnType} _result = solution.${functionName}(${callArgs});`;

  const paramReads = parameters.map(cppParamRead).join('\n');
  const printLine = hasVoid ? '' : cppPrint(returnType);

  return [
    'int main() {',
    '    ios_base::sync_with_stdio(false);',
    '    cin.tie(NULL);',
    '    int T; cin >> T;',
    '    Solution solution;',
    '    for (int _t = 0; _t < T; _t++) {',
    paramReads,
    callLine,
    printLine,
    '    }',
    '    return 0;',
    '}',
  ].filter((l) => l !== '').join('\n');
}

// ─── Python Driver ────────────────────────────────────────────────────────────

function pyParamRead(p: IProblemParameter): string {
  const nt = normalizeType(p.type);
  const n = p.name;
  switch (nt) {
    case 'int':      return `        ${n} = int(input())`;
    case 'long':     return `        ${n} = int(input())`;
    case 'double':
    case 'float':    return `        ${n} = float(input())`;
    case 'boolean':  return `        ${n} = input().strip() == 'true'`;
    case 'String':
    case 'string':   return `        ${n} = input()`;
    case 'char':     return `        ${n} = input().strip()[0]`;
    case 'char[]':   return `        ${n} = list(input().strip())`;
    case 'int[]':
      return [
        `        _${n}_len = int(input())`,
        `        ${n} = list(map(int, input().split())) if _${n}_len > 0 else []`,
      ].join('\n');
    case 'long[]':
      return [
        `        _${n}_len = int(input())`,
        `        ${n} = list(map(int, input().split())) if _${n}_len > 0 else []`,
      ].join('\n');
    case 'double[]':
      return [
        `        _${n}_len = int(input())`,
        `        ${n} = list(map(float, input().split())) if _${n}_len > 0 else []`,
      ].join('\n');
    case 'String[]':
      return [
        `        _${n}_len = int(input())`,
        `        ${n} = [input() for _ in range(_${n}_len)]`,
      ].join('\n');
    case 'int[][]':
      return [
        `        _${n}_dims = list(map(int, input().split()))`,
        `        ${n} = [list(map(int, input().split())) for _ in range(_${n}_dims[0])]`,
      ].join('\n');
    case 'ListNode':
      return [
        `        _${n}_len = int(input())`,
        `        _${n}_vals = list(map(int, input().split())) if _${n}_len > 0 else []`,
        `        ${n} = None`,
        `        if _${n}_vals:`,
        `            ${n} = ListNode(_${n}_vals[0])`,
        `            _${n}_cur = ${n}`,
        `            for v in _${n}_vals[1:]:`,
        `                _${n}_cur.next = ListNode(v)`,
        `                _${n}_cur = _${n}_cur.next`,
      ].join('\n');
    case 'TreeNode':
      return [
        `        _${n}_cnt = int(input())`,
        `        _${n}_vals = input().split() if _${n}_cnt > 0 else []`,
        `        ${n} = _build_tree(_${n}_vals)`,
      ].join('\n');
    default:
      return `        # TODO: unsupported type "${p.type}" for "${n}"`;
  }
}

function pyPrint(returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void')     return '        # void — no output';
  if (nt === 'boolean')  return '        print(str(_result).lower())';
  if (nt === 'int[]' || nt === 'long[]' || nt === 'double[]')
    return '        print(_result)';
  if (nt === 'String[]') return '        print(_result)';
  if (nt === 'int[][]')  return '        print(_result)';
  if (nt === 'ListNode')
    return [
      '        _node, _parts = _result, []',
      '        while _node: _parts.append(str(_node.val)); _node = _node.next',
      "        print('->'.join(_parts))",
    ].join('\n');
  return '        print(_result)';
}

function composePythonDriver(meta: IProblemMetadata): string {
  const { functionName, returnType, parameters } = meta;
  const nt = normalizeType(returnType);
  const hasVoid = nt === 'void';
  const callArgs = parameters.map((p) => p.name).join(', ');
  const callLine = hasVoid
    ? `        solution.${functionName}(${callArgs})`
    : `        _result = solution.${functionName}(${callArgs})`;

  const paramReads = parameters.map(pyParamRead).join('\n');
  const printLine = hasVoid ? '' : pyPrint(returnType);

  const wantsTree = needsTree(parameters, returnType);

  const treeHelper = wantsTree ? [
    'from collections import deque',
    'def _build_tree(vals):',
    '    if not vals or vals[0] == "null": return None',
    '    root = TreeNode(int(vals[0]))',
    '    q = deque([root])',
    '    i = 1',
    '    while q and i < len(vals):',
    '        node = q.popleft()',
    '        if i < len(vals) and vals[i] != "null":',
    '            node.left = TreeNode(int(vals[i])); q.append(node.left)',
    '        i += 1',
    '        if i < len(vals) and vals[i] != "null":',
    '            node.right = TreeNode(int(vals[i])); q.append(node.right)',
    '        i += 1',
    '    return root',
    '',
  ].join('\n') : '';

  return [
    treeHelper,
    'import sys',
    'input = sys.stdin.readline',
    '',
    'solution = Solution()',
    'T = int(input())',
    'for _t in range(T):',
    paramReads,
    callLine,
    printLine,
  ].filter((l) => l !== '').join('\n');
}

// ─── JavaScript Driver ────────────────────────────────────────────────────────

function jsParamRead(p: IProblemParameter, linesVar: string, idxVar: string): string {
  const nt = normalizeType(p.type);
  const n = p.name;
  switch (nt) {
    case 'int':
    case 'long':      return `        const ${n} = parseInt(${linesVar}[${idxVar}++]);`;
    case 'double':
    case 'float':     return `        const ${n} = parseFloat(${linesVar}[${idxVar}++]);`;
    case 'boolean':   return `        const ${n} = ${linesVar}[${idxVar}++].trim() === 'true';`;
    case 'String':
    case 'string':    return `        const ${n} = ${linesVar}[${idxVar}++];`;
    case 'char':      return `        const ${n} = ${linesVar}[${idxVar}++].trim()[0];`;
    case 'int[]':
      return [
        `        const _${n}_len = parseInt(${linesVar}[${idxVar}++]);`,
        `        const ${n} = _${n}_len > 0 ? ${linesVar}[${idxVar}++].trim().split(/\\s+/).map(Number) : [];`,
      ].join('\n');
    case 'double[]':
      return [
        `        const _${n}_len = parseInt(${linesVar}[${idxVar}++]);`,
        `        const ${n} = _${n}_len > 0 ? ${linesVar}[${idxVar}++].trim().split(/\\s+/).map(Number) : [];`,
      ].join('\n');
    case 'String[]':
      return [
        `        const _${n}_len = parseInt(${linesVar}[${idxVar}++]);`,
        `        const ${n} = [];`,
        `        for (let i = 0; i < _${n}_len; i++) ${n}.push(${linesVar}[${idxVar}++]);`,
      ].join('\n');
    case 'int[][]':
      return [
        `        const [_${n}_rows, _${n}_cols] = ${linesVar}[${idxVar}++].trim().split(/\\s+/).map(Number);`,
        `        const ${n} = [];`,
        `        for (let i = 0; i < _${n}_rows; i++) ${n}.push(${linesVar}[${idxVar}++].trim().split(/\\s+/).map(Number));`,
      ].join('\n');
    case 'ListNode':
      return [
        `        const _${n}_len = parseInt(${linesVar}[${idxVar}++]);`,
        `        let ${n} = null;`,
        `        if (_${n}_len > 0) {`,
        `            const _${n}_vals = ${linesVar}[${idxVar}++].trim().split(/\\s+/).map(Number);`,
        `            const _${n}_dummy = new ListNode(0);`,
        `            let _${n}_cur = _${n}_dummy;`,
        `            for (const v of _${n}_vals) { _${n}_cur.next = new ListNode(v); _${n}_cur = _${n}_cur.next; }`,
        `            ${n} = _${n}_dummy.next;`,
        `        }`,
      ].join('\n');
    case 'TreeNode':
      return [
        `        const _${n}_cnt = parseInt(${linesVar}[${idxVar}++]);`,
        `        const _${n}_vals = _${n}_cnt > 0 ? ${linesVar}[${idxVar}++].trim().split(/\\s+/) : [];`,
        `        const ${n} = _buildTree(_${n}_vals);`,
      ].join('\n');
    default:
      return `        // TODO: unsupported type "${p.type}" for "${n}"`;
  }
}

function jsPrint(returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void')     return '        // void — no output';
  if (nt === 'int[]' || nt === 'double[]' || nt === 'String[]' || nt === 'int[][]')
    return '        console.log(JSON.stringify(_result));';
  if (nt === 'ListNode')
    return [
      '        const _parts = [];',
      '        let _node = _result;',
      '        while (_node) { _parts.push(_node.val); _node = _node.next; }',
      "        console.log(_parts.join('->'));",
    ].join('\n');
  if (nt === 'boolean')  return '        console.log(_result ? "true" : "false");';
  return '        console.log(_result);';
}

function composeJsDriver(meta: IProblemMetadata): string {
  const { functionName, returnType, parameters } = meta;
  const nt = normalizeType(returnType);
  const hasVoid = nt === 'void';
  const callArgs = parameters.map((p) => p.name).join(', ');
  const callLine = hasVoid
    ? `        const solution = new Solution(); solution.${functionName}(${callArgs});`
    : `        const _result = ${functionName}(${callArgs});`;

  const wantsTree = needsTree(parameters, returnType);

  const treeHelper = wantsTree ? [
    'function _buildTree(vals) {',
    '    if (!vals.length || vals[0] === "null") return null;',
    '    const root = new TreeNode(parseInt(vals[0]));',
    '    const q = [root];',
    '    let i = 1;',
    '    while (q.length && i < vals.length) {',
    '        const node = q.shift();',
    '        if (i < vals.length && vals[i] !== "null") { node.left = new TreeNode(parseInt(vals[i])); q.push(node.left); } i++;',
    '        if (i < vals.length && vals[i] !== "null") { node.right = new TreeNode(parseInt(vals[i])); q.push(node.right); } i++;',
    '    }',
    '    return root;',
    '}',
    '',
  ].join('\n') : '';

  const paramReads = parameters.map((p) => jsParamRead(p, '_lines', '_idx')).join('\n');
  const printLine = hasVoid ? '' : jsPrint(returnType);

  return [
    treeHelper,
    'const _input = require("fs").readFileSync("/dev/stdin", "utf8");',
    'const _lines = _input.split("\\n");',
    'let _idx = 0;',
    'const T = parseInt(_lines[_idx++]);',
    'for (let _t = 0; _t < T; _t++) {',
    paramReads,
    callLine,
    printLine,
    '}',
  ].filter((l) => l !== '').join('\n');
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Generates the full driver (Main class / main function) for the given language.
 * The driver reads T test cases from stdin, calls solution.functionName(), and prints each result.
 */
export function composeDriver(meta: IProblemMetadata, lang: string): string {
  switch (lang) {
    case 'java':       return composeJavaDriver(meta);
    case 'cpp':        return composeCppDriver(meta);
    case 'python':     return composePythonDriver(meta);
    case 'javascript': return composeJsDriver(meta);
    default:           throw new Error(`Unsupported language for driver composition: ${lang}`);
  }
}

export { normalizeType };
