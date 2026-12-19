// answer = index of the right option. These never leave the server until a quiz is marked.
export const questions = [
  { id: 1, q: 'Which HTML tag should you use for the main heading of a page?', options: ['<head>', '<h1>', '<header>', '<title>'], answer: 1, why: '<h1> marks the top-level heading in the content.' },
  { id: 2, q: 'In CSS, which property turns an element into a flex container?', options: ['float: left', 'position: flex', 'display: flex', 'flex: 1'], answer: 2, why: 'display: flex makes the children flex items.' },
  { id: 3, q: 'What does === check in JavaScript?', options: ['Only the value', 'Only the type', 'Value and type', 'Whether two variables share a name'], answer: 2, why: '=== compares without converting types first.' },
  { id: 4, q: 'A stack gives you back which item first?', options: ['The oldest', 'The newest', 'The smallest', 'A random one'], answer: 1, why: 'Stacks are last in, first out.' },
  { id: 5, q: 'What is the worst-case time of binary search on n sorted items?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 1, why: 'Every step halves the part left to search.' },
  { id: 6, q: 'Which React hook keeps a value that updates the screen when it changes?', options: ['useState', 'useRef', 'useId', 'useMemo'], answer: 0, why: 'Setting state asks React to render again.' },
  { id: 7, q: 'What does Node.js let you do?', options: ['Style pages faster', 'Run JavaScript outside the browser', 'Write HTML without tags', 'Compile CSS'], answer: 1, why: 'Node.js runs JavaScript on servers and computers.' },
  { id: 8, q: 'Which attribute gives an image a text description?', options: ['title', 'src', 'alt', 'label'], answer: 2, why: 'Screen readers read alt text aloud.' },
  { id: 9, q: 'A queue is most like which of these?', options: ['A pile of plates', 'A line at the canteen', 'A family tree', 'A dictionary'], answer: 1, why: 'First in, first out, like people in a line.' },
  { id: 10, q: 'Which CSS unit is relative to the root font size?', options: ['px', 'em', 'rem', 'vh'], answer: 2, why: 'The r in rem stands for root.' },
  { id: 11, q: 'What does [1, 2, 3].map(x => x * 2) return?', options: ['[2, 4, 6]', '12', '[1, 2, 3, 2]', 'undefined'], answer: 0, why: 'map builds a new array from each result.' },
  { id: 12, q: 'What is the minimum contrast ratio for normal text under WCAG AA?', options: ['2 to 1', '3 to 1', '4.5 to 1', '10 to 1'], answer: 2, why: 'AA asks for 4.5 to 1, or 3 to 1 for large text.' }
]
