const test = require('tape');
const sortImages = require('../lib/helpers/jsonapi-response/sort-images');
const dir = __dirname.split('/')[__dirname.split('/').length - 1];
const file = dir + __filename.replace(__dirname, '') + ' > ';

const img = (uid, position, extra = {}) => ({
  '@admin': { uid },
  ...(position ? { position: { value: position } } : {}),
  ...extra
});
const part = (images, children = []) => ({
  data: { attributes: { multimedia: images.map(uid => img(uid)), children } }
});
const uids = images => images.map(i => i['@admin'].uid);

test(file + 'Sort by position, then later in the list first; no position goes last', (t) => {
  t.plan(1);

  const images = [img('a', 1), img('b', 2), img('c', 1), img('d', 3), img('e'), img('f'), img('g')];

  t.deepEqual(uids(sortImages(images)), ['c', 'a', 'b', 'd', 'g', 'f', 'e']);
  t.end();
});

test(file + 'Upload date does not change the order (yet)', (t) => {
  t.plan(1);

  // Real entries carry `upload_sort` at the top level. The site has never
  // sorted on it (see sort-images.js), and turning it on is a separate change.
  const images = [
    img('newer', 1, { upload_sort: '2024-01-01 00:00:00' }),
    img('older', 1, { upload_sort: '2010-01-01 00:00:00' })
  ];

  t.deepEqual(uids(sortImages(images)), ['older', 'newer']);
  t.end();
});

test(file + 'Within a position: the record\'s own images, then parts in part order', (t) => {
  t.plan(1);

  // Hawking's blackboard: each part numbers its own images from 1, so the
  // whole has one position-1 image per part, and the chalk won the tie.
  const images = [
    img('chalk-1', 1),
    img('board-1', 1),
    img('eraser-1', 1),
    img('chalk-2', 2),
    img('board-2', 2),
    img('own', 1)
  ];
  const parts = [
    part(['board-1', 'board-2']),
    part(['eraser-1']),
    part(['chalk-1', 'chalk-2'])
  ];

  t.deepEqual(uids(sortImages(images, parts)),
    ['own', 'board-1', 'eraser-1', 'chalk-1', 'board-2', 'chalk-2']);
  t.end();
});

test(file + 'Part order never moves an image across positions', (t) => {
  t.plan(1);

  // e.g. co38693: staff put a part image at position 1, the whole's own at 2.
  const images = [img('own', 2), img('part', 1), img('unpositioned-own')];
  const parts = [part(['part'])];

  t.deepEqual(uids(sortImages(images, parts)), ['part', 'own', 'unpositioned-own']);
  t.end();
});

test(file + 'Nested parts are ranked depth-first', (t) => {
  t.plan(1);

  const images = [img('p2'), img('p1a'), img('p1'), img('p1b')];
  const parts = [
    part(['p1'], [part(['p1a']), part(['p1b'])]),
    part(['p2'])
  ];

  t.deepEqual(uids(sortImages(images, parts)), ['p1', 'p1a', 'p1b', 'p2']);
  t.end();
});

test(file + 'Only reorders the given images; part images not on the record are not added', (t) => {
  t.plan(2);

  const images = [img('b', 1), img('a', 1)];
  const parts = [part(['a', 'only-on-part']), part(['b'])];

  t.deepEqual(uids(sortImages(images, parts)), ['a', 'b']);
  t.deepEqual(sortImages(undefined), [], 'No images gives an empty list');
  t.end();
});
